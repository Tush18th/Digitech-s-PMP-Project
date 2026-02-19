import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
    @Post()
    async notify(@Request() req, @Body() body: any) {
        return { success: true };
    }

    @Post('admin')
    async notifyAdmin(@Request() req, @Body() body: any) {
        return { success: true };
    }
}
