import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const ProjectService = {
    async getAll(userId: string) {
        return prisma.project.findMany({
            where: {
                members: {
                    some: { userId }
                }
            },
            include: {
                _count: { select: { tasks: true } }
            }
        });
    },

    async getFullDetails(projectId: string, userId: string) {
        // Check if user is a member of the project
        const member = await prisma.projectMember.findFirst({
            where: {
                projectId,
                userId
            }
        });

        if (!member) {
            throw new Error('Unauthorized access to project');
        }

        return prisma.project.findUnique({
            where: { id: projectId },
            include: {
                tasks: {
                    orderBy: { createdAt: 'desc' },
                    include: { assignedTo: { select: { fullName: true, avatarUrl: true } } }
                },
                members: {
                    include: { user: { select: { fullName: true, email: true } } }
                }
            }
        });
    }
};
