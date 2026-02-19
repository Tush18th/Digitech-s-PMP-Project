import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProjectsService {
    constructor(private prisma: PrismaService) { }

    async updateMilestoneProgress(milestoneId: string) {
        const milestone = await this.prisma.milestone.findUnique({
            where: { id: milestoneId },
            include: { tasks: true },
        });

        if (!milestone) return;

        const totalTasks = milestone.tasks.length;
        if (totalTasks === 0) {
            await this.prisma.milestone.update({
                where: { id: milestoneId },
                data: { progress_percentage: 0 },
            });
            return;
        }

        const completedTasks = milestone.tasks.filter(t => t.status === 'done').length;
        const progress = (completedTasks / totalTasks) * 100;

        await this.prisma.milestone.update({
            where: { id: milestoneId },
            data: {
                progress_percentage: progress,
                status: progress === 100 ? 'completed' : progress > 0 ? 'in_progress' : 'pending'
            },
        });

        // Cascade to project
        await this.updateProjectProgress(milestone.project_id);
    }

    async updateProjectProgress(projectId: string) {
        const project = await this.prisma.project.findUnique({
            where: { id: projectId },
            include: { milestones: true },
        });

        if (!project) return;

        const totalMilestones = project.milestones.length;
        if (totalMilestones === 0) {
            // If no milestones, maybe base on all project tasks?
            const tasks = await this.prisma.task.findMany({ where: { project_id: projectId } });
            const totalTasks = tasks.length;
            if (totalTasks === 0) {
                await this.prisma.project.update({
                    where: { id: projectId },
                    data: { progress_percentage: 0 },
                });
                return;
            }
            const completedTasks = tasks.filter(t => t.status === 'done').length;
            const progress = (completedTasks / totalTasks) * 100;
            await this.prisma.project.update({
                where: { id: projectId },
                data: { progress_percentage: progress },
            });
            return;
        }

        const avgProgress = project.milestones.reduce((sum, m) => sum + m.progress_percentage, 0) / totalMilestones;

        await this.prisma.project.update({
            where: { id: projectId },
            data: {
                progress_percentage: avgProgress,
                status: avgProgress === 100 ? 'completed' : avgProgress > 0 ? 'active' : 'planning'
            },
        });
    }
}
