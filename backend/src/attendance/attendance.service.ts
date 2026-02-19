import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AttendanceService {
    constructor(private prisma: PrismaService) { }

    async checkIn(userId: string) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const existing = await this.prisma.attendance.findUnique({
            where: { user_id_date: { user_id: userId, date: today } },
        });

        if (existing && existing.clock_in) {
            throw new BadRequestException('Already checked in today');
        }

        return this.prisma.attendance.upsert({
            where: { user_id_date: { user_id: userId, date: today } },
            update: { clock_in: new Date(), status: 'present' },
            create: {
                user_id: userId,
                date: today,
                clock_in: new Date(),
                status: 'present',
            },
        });
    }

    async checkOut(userId: string) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const record = await this.prisma.attendance.findUnique({
            where: { user_id_date: { user_id: userId, date: today } },
        });

        if (!record || !record.clock_in) {
            throw new BadRequestException('Not checked in today');
        }

        if (record.clock_out) {
            throw new BadRequestException('Already checked out today');
        }

        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.attendance.update({
                where: { id: record.id },
                data: { clock_out: new Date() },
            });

            // After checkout, reconcile and calculate OT
            await this.reconcileAttendance(record.id, tx);
            await this.calculateOvertime(userId, today, tx);

            return updated;
        });
    }

    async reconcileAttendance(attendanceId: string, tx?: any) {
        const client = tx || this.prisma;
        const attendance = await client.attendance.findUnique({
            where: { id: attendanceId },
            include: { user: true },
        });

        if (!attendance) return;

        // Sum time logs for this day
        const timeLogs = await client.timeLog.findMany({
            where: {
                user_id: attendance.user_id,
                start_time: {
                    gte: attendance.date,
                    lt: new Date(attendance.date.getTime() + 24 * 60 * 60 * 1000),
                },
            },
        });

        const totalMinutes = timeLogs.reduce((sum, log) => {
            return sum + (log.duration_minutes || 0);
        }, 0);

        // Business Logic: Status based on work duration
        let status = 'present';
        if (totalMinutes < 240) { // Less than 4 hours
            status = 'half_day';
        }
        if (totalMinutes === 0) {
            status = 'absent';
        }

        await client.attendance.update({
            where: { id: attendanceId },
            data: { status },
        });
    }

    async calculateOvertime(userId: string, date: Date, tx?: any) {
        const client = tx || this.prisma;
        const attendance = await client.attendance.findUnique({
            where: { user_id_date: { user_id: userId, date } },
        });

        if (!attendance || !attendance.clock_in || !attendance.clock_out) return;

        const durationHrs = (attendance.clock_out.getTime() - attendance.clock_in.getTime()) / (1000 * 60 * 60);
        const standardHours = 9; // Should ideally come from Shift config

        if (durationHrs > standardHours) {
            const otHours = durationHrs - standardHours;
            await client.overtime.upsert({
                where: {
                    // Assuming we want one OT record per user per day. 
                    // Schema needs an index or unique constraint for this ideally.
                    // For now, based on schema which lacks unique, we use findFirst/create
                },
                create: {
                    user_id: userId,
                    date: date,
                    hours: otHours,
                    status: 'pending',
                    reason: 'Auto-calculated from attendance',
                },
                update: {
                    hours: otHours,
                },
            } as any); // Type cast until we verify constraints
        }
    }
}
