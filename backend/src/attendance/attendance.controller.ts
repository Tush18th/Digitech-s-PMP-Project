import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {
    @Post('check-in')
    async checkIn(@Request() req) {
        return { id: 'new-record-id', date: new Date(), status: 'present' };
    }

    @Post('check-out')
    async checkOut(@Request() req, @Body() body: any) {
        return { success: true };
    }

    @Post('break/start')
    async startBreak(@Request() req, @Body() body: any) {
        return { id: 'new-break-id', start_time: new Date() };
    }

    @Post('break/end')
    async endBreak(@Request() req) {
        return { success: true };
    }

    @Get('today')
    async getToday(@Request() req) {
        return null; // Return null to indicate no record yet
    }
}

