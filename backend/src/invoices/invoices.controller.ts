import {
  Controller, Get, Post, Patch, Param, Body,
  Request, UseGuards, Query, Res,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto, AddPaymentDto } from './invoices.dto';

@UseGuards(JwtAuthGuard)
@Controller('invoices')
export class InvoicesController {
  constructor(private svc: InvoicesService) {}

  @Get()
  getAll(@Request() req, @Query('type') type?: string, @Query('status') status?: string) {
    return this.svc.getAll(req.user.id, type, status);
  }

  @Get('report/607/excel')
  async excel607(@Request() req, @Query('periodo') periodo: string, @Res() res: Response) {
    const buf = await this.svc.export607Excel(req.user.id, periodo);
    const name = periodo ? `607-${periodo}.xlsx` : '607.xlsx';
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`,
    });
    res.send(buf);
  }

  @Get('report/607/txt')
  async txt607(@Request() req, @Query('periodo') periodo: string, @Res() res: Response) {
    const content = await this.svc.export607Txt(req.user.id, periodo);
    const name = periodo ? `607-${periodo}.txt` : '607.txt';
    res.set({
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
    });
    res.send(content);
  }

  @Get(':id')
  getOne(@Param('id') id: string, @Request() req) {
    return this.svc.getOne(id, req.user.id);
  }

  @Post()
  create(@Body() dto: CreateInvoiceDto, @Request() req) {
    return this.svc.create(dto, req.user.id);
  }

  @Post(':id/payments')
  addPayment(@Param('id') id: string, @Body() dto: AddPaymentDto, @Request() req) {
    return this.svc.addPayment(id, dto, req.user.id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string, @Request() req) {
    return this.svc.cancel(id, req.user.id);
  }
}
