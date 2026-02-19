import { Module } from '@nestjs/common';
import { TimelogsService } from './timelogs.service';
import { TimelogsController } from './timelogs.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AttendanceModule } from '../attendance/attendance.module';
import { PayrollModule } from '../payroll/payroll.module';

@Module({
  imports: [PrismaModule, AttendanceModule, PayrollModule],
  providers: [TimelogsService],
  controllers: [TimelogsController],
})
export class TimelogsModule { }
