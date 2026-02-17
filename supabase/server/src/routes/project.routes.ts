import { FastifyInstance } from 'fastify';
import { ProjectController } from '../controllers/project.controller';
import { requireAuth } from '../middleware/auth';

export async function projectRoutes(server: FastifyInstance) {
    server.get('/', { preHandler: [requireAuth] }, ProjectController.getAll);
    server.get('/:id/full', { preHandler: [requireAuth] }, ProjectController.getFull);
}
