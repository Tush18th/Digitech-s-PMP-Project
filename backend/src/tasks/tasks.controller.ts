import { Controller, Get, Post, Put, Delete } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('tasks')
export class TasksController {
    @Get()
    findAll() {
        return 'This action returns all tasks for this user/project';
    }

    @Post()
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR, Role.EMPLOYEE)
    create() {
        return 'This action adds a new task';
    }

    @Put(':id')
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR, Role.EMPLOYEE)
    update() {
        return 'This action updates a task';
    }

    @Delete(':id')
    @Roles(Role.ADMIN, Role.MANAGER)
    remove() {
        return 'This action removes a task';
    }
}

