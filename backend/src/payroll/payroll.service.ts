import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PayrollService {
    constructor(private prisma: PrismaService) { }

    async lockPeriod(periodId: string) {
        const period = await this.prisma.payPeriod.findUnique({
            where: { id: periodId },
        });

        if (!period) {
            throw new NotFoundException('Pay period not found');
        }

        if (period.status === 'closed') {
            throw new BadRequestException('Pay period is already closed');
        }

        return this.prisma.payPeriod.update({
            where: { id: periodId },
            data: { status: 'closed' },
        });
    }

    async calculatePayroll(userId: string, periodId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) throw new NotFoundException('User not found');

        const period = await this.prisma.payPeriod.findUnique({
            where: { id: periodId },
        });

        if (!period) throw new NotFoundException('Pay period not found');

        // Basic calculation logic - could be expanded with OT, leaves etc.
        const baseSalary = 50000; // Placeholder: Should come from user contract/finance record
        const bonuses = 0;
        const deductions = 0;
        const netPay = baseSalary + bonuses - deductions;

        return this.prisma.payroll.create({
            data: {
                user_id: userId,
                period_id: periodId,
                base_salary: baseSalary,
                bonuses: bonuses,
                deductions: deductions,
                net_pay: netPay,
                status: 'draft',
            },
        });
    }

    async isPeriodLocked(date: Date): Promise<boolean> {
        const period = await this.prisma.payPeriod.findFirst({
            where: {
                start_date: { lte: date },
                end_date: { gte: date },
                status: 'closed',
            },
        });
        return !!period;
    }
}
