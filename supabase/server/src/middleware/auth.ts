import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
    const token = req.cookies.token;

    if (!token) {
        return reply.status(401).send({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        (req as any).user = decoded;
    } catch (err) {
        return reply.status(401).send({ error: 'Invalid token' });
    }
}
