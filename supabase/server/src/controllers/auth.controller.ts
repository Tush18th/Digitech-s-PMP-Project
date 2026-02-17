import { FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    fullName: z.string().optional(),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string(),
});

export const AuthController = {
    async register(req: FastifyRequest, reply: FastifyReply) {
        try {
            const { email, password, fullName } = registerSchema.parse(req.body);

            const existingUser = await prisma.user.findUnique({ where: { email } });
            if (existingUser) {
                return reply.status(400).send({ error: 'User already exists' });
            }

            const passwordHash = await bcrypt.hash(password, 10);
            const user = await prisma.user.create({
                data: {
                    email,
                    passwordHash,
                    fullName,
                },
            });

            return reply.status(201).send({ message: 'User created successfully', userId: user.id });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return reply.status(400).send({ error: error.errors });
            }
            return reply.status(500).send({ error: 'Internal Server Error' });
        }
    },

    async login(req: FastifyRequest, reply: FastifyReply) {
        try {
            const { email, password } = loginSchema.parse(req.body);

            const user = await prisma.user.findUnique({ where: { email } });
            if (!user) {
                return reply.status(401).send({ error: 'Invalid credentials' });
            }

            const isValid = await bcrypt.compare(password, user.passwordHash);
            if (!isValid) {
                return reply.status(401).send({ error: 'Invalid credentials' });
            }

            const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

            reply.setCookie('token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/',
                maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
            });

            return reply.send({ message: 'Login successful', user: { id: user.id, email: user.email, fullName: user.fullName } });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return reply.status(400).send({ error: error.errors });
            }
            return reply.status(500).send({ error: 'Internal Server Error' });
        }
    },

    async logout(req: FastifyRequest, reply: FastifyReply) {
        reply.clearCookie('token', { path: '/' });
        return reply.send({ message: 'Logged out successfully' });
    },

    async me(req: FastifyRequest, reply: FastifyReply) {
        const userId = (req as any).user.userId;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, fullName: true, role: true, avatarUrl: true },
        });
        return reply.send({ user });
    }
};
