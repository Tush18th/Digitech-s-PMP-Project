import { Controller, Get, Post, Put, Delete } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('teams')
export class TeamsController {
    @Get()
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR)
    findAll() {
        return 'This action returns all teams';
    }

    @Post()
    @Roles(Role.ADMIN, Role.HR)
    create() {
        return 'This action adds a new team';
    }

    @Put(':id')
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR)
    update() {
        return 'This action updates a team';
    }

    @Delete(':id')
    @Roles(Role.ADMIN)
    remove() {
        return 'This action removes a team';
    }
}

