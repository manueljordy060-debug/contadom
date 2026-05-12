import { Controller, Get, Post, Param, Body, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CashService } from './cash.service';
import { OpenSessionDto, CloseSessionDto, AddMovementDto } from './cash.dto';

@UseGuards(JwtAuthGuard)
@Controller('cash')
export class CashController {
  constructor(private svc: CashService) {}

  @Get('session/active')
  getActive(@Request() req) { return this.svc.getActiveSession(req.user.id); }

  @Get('sessions')
  getSessions(@Request() req) { return this.svc.getSessions(req.user.id); }

  @Post('session')
  open(@Body() dto: OpenSessionDto, @Request() req) {
    return this.svc.openSession(dto, req.user.id);
  }

  @Post('session/:id/close')
  close(@Param('id') id: string, @Body() dto: CloseSessionDto, @Request() req) {
    return this.svc.closeSession(id, dto, req.user.id);
  }

  @Get('session/:id/movements')
  getMovements(@Param('id') id: string, @Request() req) {
    return this.svc.getMovements(id, req.user.id);
  }

  @Post('session/:id/movements')
  addMovement(@Param('id') id: string, @Body() dto: AddMovementDto, @Request() req) {
    return this.svc.addMovement(id, dto, req.user.id);
  }
}
