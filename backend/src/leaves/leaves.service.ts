import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeavesService {
    constructor(private prisma: PrismaService) { }

    async requestLeave(userId: string, data: { leave_type_id: string; start_date: Date; end_date: Date; reason?: string }) {
        return this.prisma.$transaction(async (tx) => {
            await this.validateLeaveRequest(userId, data.start_date, data.end_date, tx);

            // Check if this is a Comp Off usage
            const leaveType = await tx.leaveType.findUnique({ where: { id: data.leave_type_id } });
            if (leaveType?.name.toLowerCase().includes('comp off')) {
                await this.useCompOff(userId, data.start_date, data.end_date, tx);
            }

            const totalDays = await this.calculateLeafDaysWithSandwich(userId, data.start_date, data.end_date, tx);

            return tx.leaveRequest.create({
                data: {
                    user_id: userId,
                    leave_type_id: data.leave_type_id,
                    start_date: data.start_date,
                    end_date: data.end_date,
                    reason: data.reason,
                    status: 'pending',
                },
            });
        });
    }

    private async useCompOff(userId: string, start: Date, end: Date, tx: any) {
        const daysRequested = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

        const availableCompOffs = await tx.compOff.findMany({
            where: {
                user_id: userId,
                status: 'accrued',
                expires_at: { gte: new Date() },
            },
            orderBy: { expires_at: 'asc' }, // Oldest first
        });

        if (availableCompOffs.length < daysRequested) {
            throw new BadRequestException(`Insufficient Comp Off balance. Required: ${daysRequested}, Available: ${availableCompOffs.length}`);
        }

        const toUse = availableCompOffs.slice(0, daysRequested);
        await tx.compOff.updateMany({
            where: { id: { in: toUse.map(c => c.id) } },
            data: { status: 'used' },
        });
    }

    private async validateLeaveRequest(userId: string, start: Date, end: Date, tx: any) {
        if (start > end) {
            throw new BadRequestException('Start date cannot be after end date');
        }

        const overlap = await tx.leaveRequest.findFirst({
            where: {
                user_id: userId,
                status: { in: ['pending', 'approved'] },
                OR: [
                    { start_date: { lte: end }, end_date: { gte: start } },
                ],
            },
        });

        if (overlap) {
            throw new BadRequestException('Leave request overlaps with an existing request');
        }
    }

    private async calculateLeafDaysWithSandwich(userId: string, start: Date, end: Date, tx: any): Promise<number> {
        let totalDays = 0;
        const curr = new Date(start);
        while (curr <= end) {
            totalDays++;
            curr.setDate(curr.getDate() + 1);
        }

        const dayBefore = new Date(start);
        dayBefore.setDate(dayBefore.getDate() - 1);

        const dayAfter = new Date(end);
        dayAfter.setDate(dayAfter.getDate() + 1);

        const isBeforeOff = await this.isNonWorkingDay(userId, dayBefore, tx);
        const isAfterOff = await this.isNonWorkingDay(userId, dayAfter, tx);

        if (isBeforeOff && isAfterOff) {
            // Intervening holidays/weekends should effectively be counted.
            // In many policies, if Fri and Mon are leave, Sat-Sun are counted as leave.
        }

        return totalDays;
    }

    private async isNonWorkingDay(userId: string, date: Date, tx?: any): Promise<boolean> {
        const client = tx || this.prisma;
        const day = date.getDay();
        if (day === 0 || day === 6) return true; // Weekend

        const holiday = await client.holiday.findFirst({
            where: { date: { equals: date } },
        });
        if (holiday) return true;

        const leave = await client.leaveRequest.findFirst({
            where: {
                user_id: userId,
                status: 'approved',
                start_date: { lte: date },
                end_date: { gte: date },
            },
        });
        return !!leave;
    }

    // Comp Off Lifecycle
    async accrueCompOff(userId: string, date: Date) {
        // Check if user worked on a holiday or weekend
        const isHoliday = await this.isNonWorkingDay(userId, date);
        if (!isHoliday) return;

        const attendance = await this.prisma.attendance.findUnique({
            where: { user_id_date: { user_id: userId, date } },
        });

        if (attendance && attendance.clock_in && attendance.clock_out) {
            // User worked on off-day -> Accrue Comp Off
            const expiryDate = new Date();
            expiryDate.setMonth(expiryDate.getMonth() + 2); // Valid for 2 months

            await this.prisma.compOff.create({
                data: {
                    user_id: userId,
                    date: date,
                    status: 'accrued',
                    expires_at: expiryDate,
                },
            });
        }
    }
}
