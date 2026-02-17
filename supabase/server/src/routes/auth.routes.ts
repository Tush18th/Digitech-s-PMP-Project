import { FastifyInstance } from 'fastify';
import { AuthController } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';

export async function authRoutes(server: FastifyInstance) {
    server.post('/register', AuthController.register);
    server.post('/login', AuthController.login);
    server.post('/logout', AuthController.logout);
    server.get('/me', { preHandler: [requireAuth] }, AuthController.me);
}
