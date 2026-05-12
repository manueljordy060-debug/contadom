import { Controller, Get, Query, Request, UseGuards, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NcfService, NCF_TYPES } from './ncf.service';

@UseGuards(JwtAuthGuard)
@Controller('ncf')
export class NcfController {
  constructor(private svc: NcfService) {}

  @Get('preview')
  async preview(@Query('type') type: string, @Request() req) {
    if (!NCF_TYPES[type]) throw new BadRequestException('Tipo NCF inválido');
    return this.svc.preview(type, req.user.id);
  }

  @Get('sequences')
  getSequences(@Request() req) {
    return this.svc.getSequences(req.user.id);
  }
}
