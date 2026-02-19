import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AttendanceService } from '../attendance/attendance.service';
import { PayrollService } from '../payroll/payroll.service';

@Injectable()
export class TimelogsService {
    constructor(
        private prisma: PrismaService,
        private attendanceService: AttendanceService,
        private payrollService: PayrollService
    ) { }

    async createTimeLog(userId: string, data: { task_id: string; start_time: Date; end_time?: Date; notes?: string }) {
        return this.prisma.$transaction(async (tx) => {
            // 1. Check if payroll is locked
            if (await this.payrollService.isPeriodLocked(data.start_time)) {
                throw new BadRequestException('Cannot log time in a locked payroll period');
            }

            // 2. Validate against attendance
            await this.validateAgainstAttendance(userId, data.start_time, data.end_time, tx);

            // 3. Create log
            const duration = data.end_time
                ? Math.floor((data.end_time.getTime() - data.start_time.getTime()) / (1000 * 60))
                : null;

            const log = await tx.timeLog.create({
                data: {
                    user_id: userId,
                    task_id: data.task_id,
                    start_time: data.start_time,
                    end_time: data.end_time,
                    duration_minutes: duration,
                    notes: data.notes,
                },
            });

            // 4. Trigger reconciliation
            const date = new Date(data.start_time);
            date.setHours(0, 0, 0, 0);
            const att = await tx.attendance.findUnique({
                where: { user_id_date: { user_id: userId, date } }
            });
            if (att) {
                await this.attendanceService.reconcileAttendance(att.id, tx);
            }

            return log;
        });
    }

    private async validateAgainstAttendance(userId: string, start: Date, end?: Date, tx?: any) {
        const client = tx || this.prisma;
        const date = new Date(start);
        date.setHours(0, 0, 0, 0);

        const attendance = await client.attendance.findUnique({
            where: { user_id_date: { user_id: userId, date } },
        });

        if (!attendance || !attendance.clock_in) {
            throw new BadRequestException('No attendance record found for this day. Please check in first.');
        }

        if (start < attendance.clock_in) {
            throw new BadRequestException('Time log start time is before check-in time');
        }

        if (end && attendance.clock_out && end > attendance.clock_out) {
            throw new BadRequestException('Time log end time is after check-out time');
        }

        if (!end && attendance.clock_out) {
            throw new BadRequestException('Cannot start a timer after checking out');
        }
    }

    async updateTimeLog(logId: string, data: { end_time?: Date; notes?: string }) {
        return this.prisma.$transaction(async (tx) => {
            const log = await tx.timeLog.findUnique({ where: { id: logId } });
            if (!log) throw new NotFoundException('Time log not found');

            if (await this.payrollService.isPeriodLocked(log.start_time)) {
                throw new BadRequestException('Cannot update time in a locked payroll period');
            }

            if (data.end_time) {
                await this.validateAgainstAttendance(log.user_id, log.start_time, data.end_time, tx);
            }

            const duration = data.end_time
                ? Math.floor((data.end_time.getTime() - log.start_time.getTime()) / (1000 * 60))
                : log.duration_minutes;

            const updated = await tx.timeLog.update({
                where: { id: logId },
                data: {
                    end_time: data.end_time,
                    duration_minutes: duration,
                    notes: data.notes,
                },
            });

            const date = new Date(log.start_time);
            date.setHours(0, 0, 0, 0);
            const att = await tx.attendance.findUnique({
                where: { user_id_date: { user_id: log.user_id, date } }
            });
            if (att) {
                await this.attendanceService.reconcileAttendance(att.id, tx);
            }

            return updated;
        });
    }
}
