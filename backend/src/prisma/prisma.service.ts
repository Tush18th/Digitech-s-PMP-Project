import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(PrismaService.name);

    async onModuleInit() {
        await this.$connect();
        this.logger.log('Prisma connected to MySQL');
    }

    async onModuleDestroy() {
        await this.$disconnect();
    }

    // Soft Delete Extension
    readonly extendedClient = this.$extends({
        query: {
            $allModels: {
                async delete({ model, args, query }) {
                    return (this as any)[model].update({
                        where: args.where,
                        data: { deleted_at: new Date() },
                    });
                },
                async deleteMany({ model, args, query }) {
                    return (this as any)[model].updateMany({
                        where: args.where,
                        data: { deleted_at: new Date() },
                    });
                },
                async findFirst({ model, args, query }) {
                    args.where = { deleted_at: null, ...args.where };
                    return query(args);
                },
                async findMany({ model, args, query }) {
                    args.where = { deleted_at: null, ...args.where };
                    return query(args);
                },
                async count({ model, args, query }) {
                    args.where = { deleted_at: null, ...args.where };
                    return query(args);
                },
            },
        },
    });
}
