import { Controller, Post, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { SeedService } from './seed.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('seed')
export class SeedController {
    constructor(private readonly seedService: SeedService) { }

    @Post('run')
    @HttpCode(HttpStatus.OK)
    async runSeed() {
        return this.seedService.seedAll();
    }

    @Post('reset')
    @HttpCode(HttpStatus.OK)
    async resetAndSeed() {
        return this.seedService.resetAndSeed();
    }
}
