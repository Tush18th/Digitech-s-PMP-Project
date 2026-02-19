import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, User } from '@prisma/client';

@Injectable()
export class UsersService {
    constructor(private prisma: PrismaService) { }

    async findOneByEmail(email: string): Promise<(User & { role: { name: string } }) | null> {
        return this.prisma.user.findUnique({
            where: { email },
            include: { role: true },
        });
    }

    async findOneById(id: string): Promise<(User & { role: { name: string } }) | null> {
        return this.prisma.user.findUnique({
            where: { id },
            include: { role: true },
        });
    }

    async create(data: Prisma.UserCreateInput): Promise<User> {
        return this.prisma.user.create({
            data,
        });
    }
}
