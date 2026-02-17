import { FastifyRequest, FastifyReply } from 'fastify';
import { ProjectService } from '../services/projects.service';

export const ProjectController = {
    async getAll(req: FastifyRequest, reply: FastifyReply) {
        try {
            const userId = (req as any).user.userId;
            const projects = await ProjectService.getAll(userId);
            return reply.send(projects);
        } catch (error) {
            return reply.status(500).send({ error: 'Internal Server Error' });
        }
    },

    async getFull(req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        try {
            const userId = (req as any).user.userId;
            const projectId = req.params.id;
            const project = await ProjectService.getFullDetails(projectId, userId);

            if (!project) {
                return reply.status(404).send({ error: 'Project not found' });
            }

            return reply.send(project);
        } catch (error: any) {
            if (error.message === 'Unauthorized access to project') {
                return reply.status(403).send({ error: 'Forbidden' });
            }
            return reply.status(500).send({ error: 'Internal Server Error' });
        }
    }
};
