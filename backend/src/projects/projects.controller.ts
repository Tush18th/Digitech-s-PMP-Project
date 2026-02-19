import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
    @Get()
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR, Role.CLIENT, Role.EMPLOYEE)
    async findAll(@Request() req) {
        return [];
    }

    @Get(':id')
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR, Role.CLIENT, Role.EMPLOYEE)
    async findOne(@Param('id') id: string) {
        return {
            id,
            name: 'Project ' + id,
            description: 'Project description',
            status: 'active',
            created_at: new Date(),
            updated_at: new Date(),
        };
    }

    @Get(':id/tasks')
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR, Role.CLIENT, Role.EMPLOYEE)
    async findTasks(@Param('id') id: string) {
        return [];
    }

    @Get(':id/members')
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR, Role.CLIENT, Role.EMPLOYEE)
    async findMembers(@Param('id') id: string) {
        return [];
    }

    @Post()
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR)
    async create(@Body() body: any) {
        return { id: 'new-project-id', ...body };
    }

    @Put(':id')
    @Roles(Role.ADMIN, Role.MANAGER, Role.HR)
    async update(@Param('id') id: string, @Body() body: any) {
        return { id, ...body, success: true };
    }

    @Delete(':id')
    @Roles(Role.ADMIN, Role.MANAGER)
    async remove(@Param('id') id: string) {
        return { id, success: true };
    }
}
