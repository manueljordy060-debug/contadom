import { Controller, Get, Post, Delete, Param, Body, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PettyCashService } from './petty-cash.service';
import { OpenPettyCashDto, ClosePettyCashDto, AddExpenseDto } from './petty-cash.dto';

@UseGuards(JwtAuthGuard)
@Controller('petty-cash')
export class PettyCashController {
  constructor(private svc: PettyCashService) {}

  @Get('fund/active')
  getActive(@Request() req) { return this.svc.getActiveFund(req.user.id); }

  @Get('funds')
  getFunds(@Request() req) { return this.svc.getFunds(req.user.id); }

  @Post('fund')
  open(@Body() dto: OpenPettyCashDto, @Request() req) {
    return this.svc.openFund(dto, req.user.id);
  }

  @Post('fund/:id/close')
  close(@Param('id') id: string, @Body() dto: ClosePettyCashDto, @Request() req) {
    return this.svc.closeFund(id, dto, req.user.id);
  }

  @Post('fund/:id/expenses')
  addExpense(@Param('id') id: string, @Body() dto: AddExpenseDto, @Request() req) {
    return this.svc.addExpense(id, dto, req.user.id);
  }

  @Delete('fund/:fundId/expenses/:expenseId')
  deleteExpense(@Param('fundId') fundId: string, @Param('expenseId') expenseId: string, @Request() req) {
    return this.svc.deleteExpense(fundId, expenseId, req.user.id);
  }
}
