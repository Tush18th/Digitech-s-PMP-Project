import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService {
    constructor(private prisma: PrismaService) { }

    async resetAndSeed() {
        await this.clearData();
        return this.seedAll();
    }

    async seedAll() {
        const existingUsers = await this.prisma.user.count();
        if (existingUsers > 0) {
            return { message: 'Database already seeded. Use reset if needed.', count: existingUsers };
        }

        try {
            return await this.prisma.$transaction(async (tx) => {
                // 1. Roles
                const adminRole = await tx.role.create({ data: { name: 'Admin', description: 'System Administrator' } });
                const userRole = await tx.role.create({ data: { name: 'Employee', description: 'Standard Employee' } });

                // 2. Users (25)
                const passwordHash = await bcrypt.hash('Password123!', 10);
                const users: any[] = [];
                for (let i = 1; i <= 25; i++) {
                    const user = await tx.user.create({
                        data: {
                            email: `user${i}@digitech.com`,
                            password_hash: passwordHash,
                            full_name: `Employee ${i}`,
                            role_id: i === 1 ? adminRole.id : userRole.id,
                            status: 'active',
                        },
                    });
                    users.push(user);
                }

                // 3. Clients & Projects
                const client = await tx.client.create({ data: { name: 'MegaCorp', industry: 'Tech' } });
                const projects: any[] = [];
                for (let p = 1; p <= 5; p++) {
                    const project = await tx.project.create({
                        data: {
                            name: `Project ${String.fromCharCode(64 + p)}`,
                            description: `High impact demo project ${p}`,
                            client_id: client.id,
                            manager_id: users[0].id,
                            status: 'active',
                            start_date: new Date(new Date().setDate(new Date().getDate() - 120)),
                        },
                    });
                    projects.push(project);

                    // Milestones
                    for (let m = 1; m <= 3; m++) {
                        const milestone = await tx.milestone.create({
                            data: {
                                project_id: project.id,
                                title: `Phase ${m}`,
                                status: m < 3 ? 'completed' : 'in_progress',
                                progress_percentage: m < 3 ? 100 : 45,
                            },
                        });

                        // Tasks
                        for (let t = 1; t <= 5; t++) {
                            const userIdx = (p * m * t) % 25;
                            await tx.task.create({
                                data: {
                                    project_id: project.id,
                                    milestone_id: milestone.id,
                                    title: `Task ${p}.${m}.${t}`,
                                    status: m < 3 ? 'done' : (t < 3 ? 'done' : 'in_progress'),
                                    assigned_to: users[userIdx].id,
                                },
                            });
                        }
                    }
                }

                // 4. Time logs, Attendance, Leaves (4 months loop)
                const startDate = new Date();
                startDate.setDate(startDate.getDate() - 120);
                const today = new Date();

                // Seed one leave type for the loop
                const annualLeave = await tx.leaveType.create({ data: { name: 'Annual Leave', default_days: 15 } });

                for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
                    const isWeekend = d.getDay() === 0 || d.getDay() === 6;

                    for (const user of users) {
                        // Leave logic (5% chance per day)
                        if (Math.random() < 0.05 && !isWeekend) {
                            await tx.leaveRequest.create({
                                data: {
                                    user_id: user.id,
                                    leave_type_id: annualLeave.id,
                                    start_date: new Date(d),
                                    end_date: new Date(d),
                                    status: 'approved',
                                    reason: 'Demo leave',
                                }
                            });
                            continue;
                        }

                        if (!isWeekend) {
                            const clockIn = new Date(d);
                            clockIn.setHours(9, Math.floor(Math.random() * 30), 0);
                            const clockOut = new Date(d);
                            clockOut.setHours(18, Math.floor(Math.random() * 30), 0);

                            const attendance = await tx.attendance.create({
                                data: {
                                    user_id: user.id,
                                    date: new Date(d),
                                    clock_in: clockIn,
                                    clock_out: clockOut,
                                    status: 'present',
                                }
                            });

                            // Time Logs for tasks assigned to this user
                            const userTasks = await tx.task.findMany({ where: { assigned_to: user.id }, take: 2 });
                            for (const task of userTasks) {
                                await tx.timeLog.create({
                                    data: {
                                        user_id: user.id,
                                        task_id: task.id,
                                        start_time: clockIn,
                                        duration_minutes: 240,
                                        notes: 'Demo work log',
                                    }
                                });
                            }
                        }
                    }
                }

                // 5. Audit Logs & Notifications
                await tx.auditLog.createMany({
                    data: users.slice(0, 5).map(u => ({
                        user_id: u.id,
                        action: 'LOGIN',
                        entity_name: 'User',
                        entity_id: u.id,
                    }))
                });

                await tx.notification.createMany({
                    data: users.map(u => ({
                        user_id: u.id,
                        title: 'Welcome!',
                        message: 'Demo data seeded.',
                        type: 'info',
                    }))
                });

                return { success: true, userCount: users.length, projectCount: projects.length };
            }, { timeout: 120000 });
        } catch (error) {
            console.error('Seeding failed:', error);
            throw new InternalServerErrorException('Seeding failed: ' + error.message);
        }
    }

    private async clearData() {
        const tables = [
            'AuditLog', 'Notification', 'Payroll', 'Overtime', 'CompOff',
            'LeaveRequest', 'Attendance', 'TimeLog', 'Task', 'Milestone',
            'Project', 'SOWVersion', 'SOW', 'Client', 'TeamMember', 'Team', 'User', 'Role', 'LeaveType'
        ];

        for (const table of tables) {
            try {
                // Table names in Prisma are often PascalCase in executeRaw if not specified otherwise
                // But typically it's better to use the actual DB table name if known. 
                // Based on standard prisma conventions and the previous schema:
                await this.prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${table}\``);
            } catch (e) {
                try {
                    // Try snake_case if PascalCase fails
                    const snakeTable = table.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`).replace(/^_/, '');
                    await this.prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${snakeTable}\``);
                } catch (e2) { }
            }
        }
    }
}
