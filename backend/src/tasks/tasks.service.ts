import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class TasksService {
    constructor(
        private prisma: PrismaService,
        private projectsService: ProjectsService
    ) { }

    async updateTaskStatus(taskId: string, status: string) {
        const task = await this.prisma.task.findUnique({
            where: { id: taskId },
        });

        if (!task) throw new NotFoundException('Task not found');

        const updated = await this.prisma.task.update({
            where: { id: taskId },
            data: { status },
        });

        if (task.milestone_id) {
            await this.projectsService.updateMilestoneProgress(task.milestone_id);
        } else {
            await this.projectsService.updateProjectProgress(task.project_id);
        }

        return updated;
    }
}
