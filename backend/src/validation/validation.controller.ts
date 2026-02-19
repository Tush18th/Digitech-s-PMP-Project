import { Controller, Post, UseGuards } from '@nestjs/common';
import { ValidationService } from './validation.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('validation')
export class ValidationController {
    constructor(private readonly validationService: ValidationService) { }

    @Post('run')
    @UseGuards(JwtAuthGuard)
    async runValidation() {
        return this.validationService.runAllChecks();
    }
}
