import { Controller, Get, Post, Put, Delete, UseGuards } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('shifts')
export class ShiftsController {
    @Get()
    findAll() {
        return 'This action returns all shifts';
    }

    @Post()
    @Roles(Role.HR, Role.ADMIN)
    create() {
        return 'This action adds a new shift';
    }

    @Put(':id')
    @Roles(Role.HR, Role.ADMIN)
    update() {
        return 'This action updates a shift';
    }

    @Delete(':id')
    @Roles(Role.HR, Role.ADMIN)
    remove() {
        return 'This action removes a shift';
    }
}

