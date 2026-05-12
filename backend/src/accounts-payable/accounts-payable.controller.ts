import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Request, UseGuards, Query, Res,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccountsPayableService } from './accounts-payable.service';
import { CreatePayableDto, UpdatePayableDto, MarkPaidDto } from './accounts-payable.dto';

@UseGuards(JwtAuthGuard)
@Controller('accounts-payable')
export class AccountsPayableController {
  constructor(private svc: AccountsPayableService) {}

  @Get()
  getAll(@Request() req) { return this.svc.getAll(req.user.id); }

  @Post()
  create(@Body() dto: CreatePayableDto, @Request() req) {
    return this.svc.create(dto, req.user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePayableDto, @Request() req) {
    return this.svc.update(id, dto, req.user.id);
  }

  @Patch(':id/pay')
  markPaid(@Param('id') id: string, @Body() dto: MarkPaidDto, @Request() req) {
    return this.svc.markPaid(id, dto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.svc.remove(id, req.user.id);
  }

  @Get('report/606/excel')
  async excel606(@Request() req, @Query('periodo') periodo: string, @Res() res: Response) {
    const buf = await this.svc.export606Excel(req.user.id, periodo);
    const name = periodo ? `606-${periodo}.xlsx` : '606.xlsx';
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`,
    });
    res.send(buf);
  }

  @Get('report/606/txt')
  async txt606(@Request() req, @Query('periodo') periodo: string, @Res() res: Response) {
    const content = await this.svc.export606Txt(req.user.id, periodo);
    const name = periodo ? `606-${periodo}.txt` : '606.txt';
    res.set({
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
    });
    res.send(content);
  }
}
