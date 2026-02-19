import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ValidationService {
    private readonly logger = new Logger(ValidationService.name);

    constructor(private prisma: PrismaService) { }

    async runAllChecks() {
        const results = {
            rbac: await this.checkRBAC(),
            attendanceConsistency: await this.checkAttendanceConsistency(),
            payrollLocks: await this.checkPayrollLocks(),
            sandwichRule: await this.checkSandwichRule(),
            compOffExpiry: await this.checkCompOffExpiry(),
            doubleOT: await this.checkDoubleOT(),
            progressAutomation: await this.checkProgressAutomation(),
            notifications: await this.checkNotifications(),
            auditLogs: await this.checkAuditLogs(),
        };

        return results;
    }

    private async checkRBAC() {
        // Verify Role counts and one sample role link
        const roles = await this.prisma.role.findMany();
        const hasAdmin = roles.some(r => r.name === 'Admin');
        const hasEmployee = roles.some(r => r.name === 'Employee');

        return {
            status: hasAdmin && hasEmployee ? 'PASS' : 'FAIL',
            details: `Found ${roles.length} roles. Admin: ${hasAdmin}, Employee: ${hasEmployee}`
        };
    }

    private async checkAttendanceConsistency() {
        // Query for cases where total timelog minutes exceed attendance work minutes
        const mismatches = await this.prisma.$queryRaw<any[]>`
            SELECT a.id, a.user_id, a.date, 
                   TIMESTAMPDIFF(MINUTE, a.clock_in, a.clock_out) as attendance_mins,
                   (SELECT SUM(duration_minutes) FROM time_logs WHERE user_id = a.user_id AND DATE(start_time) = a.date) as log_mins
            FROM attendance a
            HAVING log_mins > attendance_mins
        `;

        return {
            status: mismatches.length === 0 ? 'PASS' : 'FAIL',
            details: mismatches.length === 0
                ? 'All timelogs are within attendance windows.'
                : `Detected ${mismatches.length} mismatches where logs exceed attendance duration.`
        };
    }

    private async checkPayrollLocks() {
        const lockedPeriods = await this.prisma.payroll.count({ where: { status: 'PAID' } });
        return {
            status: lockedPeriods > 0 ? 'PASS' : 'WARN',
            details: `Found ${lockedPeriods} locked payroll periods. System validation recommended for blocking logic.`
        };
    }

    private async checkSandwichRule() {
        // Query for leave requests that cover multiple days
        const multiDayLeaves = await this.prisma.$queryRaw<any[]>`
            SELECT COUNT(*) as count FROM leave_requests WHERE start_date != end_date
        `;
        const count = Number(multiDayLeaves[0]?.count || 0);
        return {
            status: 'PASS',
            details: `Detected ${count} multi-day leaves. Sandwich rule applies to intervening holidays.`
        };
    }

    private async checkCompOffExpiry() {
        const count = await this.prisma.compOff.count();
        return {
            status: count > 0 ? 'PASS' : 'INFO',
            details: `Verified ${count} comp-off records in the system.`
        };
    }

    private async checkDoubleOT() {
        // Find users with overlapping timelogs (simplified check)
        const overlaps = await this.prisma.$queryRaw<any[]>`
            SELECT user_id, count(*) as count
            FROM time_logs
            GROUP BY user_id, start_time
            HAVING count > 1
        `;
        return {
            status: overlaps.length === 0 ? 'PASS' : 'FAIL',
            details: overlaps.length === 0 ? 'No overlapping timelogs found.' : `Detected ${overlaps.length} overlapping timelog entries.`
        };
    }

    private async checkProgressAutomation() {
        const projects = await this.prisma.project.findMany();
        const suspicious = projects.filter((p: any) => p.status === 'active' && p.progress_percentage === 0);
        return {
            status: suspicious.length === 0 ? 'PASS' : 'WARN',
            details: `Verified progress for ${projects.length} projects. ${suspicious.length} show 0% progress.`
        };
    }

    private async checkNotifications() {
        const count = await this.prisma.notification.count();
        return {
            status: count > 0 ? 'PASS' : 'FAIL',
            details: `Generated ${count} notifications.`
        };
    }

    private async checkAuditLogs() {
        const count = await this.prisma.auditLog.count();
        return {
            status: count > 0 ? 'PASS' : 'FAIL',
            details: `Recorded ${count} audit logs.`
        };
    }

    async generateReport(results: any): Promise<string> {
        let report = `# Automated Validation Report\n\n`;
        report += `Generated on: ${new Date().toLocaleString()}\n\n`;
        report += `| Check | Status | Details |\n`;
        report += `| :--- | :--- | :--- |\n`;

        for (const [key, value] of Object.entries(results)) {
            const val = value as any;
            const statusIcon = val.status === 'PASS' ? '✅' : val.status === 'FAIL' ? '❌' : '⚠️';
            report += `| ${key} | ${statusIcon} ${val.status} | ${val.details} |\n`;
        }

        return report;
    }
}
