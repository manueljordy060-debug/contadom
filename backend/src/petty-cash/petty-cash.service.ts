import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenPettyCashDto, ClosePettyCashDto, AddExpenseDto } from './petty-cash.dto';

@Injectable()
export class PettyCashService {
  constructor(private prisma: PrismaService) {}

  async getActiveFund(userId: string) {
    return this.prisma.pettyCashFund.findFirst({
      where: { userId, status: 'ABIERTA' },
      include: { expenses: { orderBy: { date: 'asc' } } },
    });
  }

  async getFunds(userId: string) {
    return this.prisma.pettyCashFund.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { expenses: true } } },
    });
  }

  async openFund(dto: OpenPettyCashDto, userId: string) {
    const active = await this.prisma.pettyCashFund.findFirst({
      where: { userId, status: 'ABIERTA' },
    });
    if (active) throw new BadRequestException('Ya existe una caja chica abierta');

    return this.prisma.pettyCashFund.create({
      data: {
        name: dto.name,
        responsible: dto.responsible,
        openingBalance: dto.openingBalance,
        currentBalance: dto.openingBalance,
        notes: dto.notes,
        userId,
      },
      include: { expenses: true },
    });
  }

  async closeFund(id: string, dto: ClosePettyCashDto, userId: string) {
    const fund = await this.prisma.pettyCashFund.findFirst({
      where: { id, userId, status: 'ABIERTA' },
    });
    if (!fund) throw new NotFoundException('Caja chica no encontrada o ya cerrada');

    return this.prisma.pettyCashFund.update({
      where: { id },
      data: {
        status: 'CERRADA',
        closedAt: new Date(),
        notes: dto.notes ?? fund.notes,
      },
    });
  }

  async addExpense(fundId: string, dto: AddExpenseDto, userId: string) {
    const fund = await this.prisma.pettyCashFund.findFirst({
      where: { id: fundId, userId, status: 'ABIERTA' },
    });
    if (!fund) throw new NotFoundException('Caja chica activa no encontrada');

    const newBalance = parseFloat(fund.currentBalance.toString()) - dto.amount;
    if (newBalance < 0) throw new BadRequestException('Saldo insuficiente en caja chica');

    const [expense] = await this.prisma.$transaction([
      this.prisma.pettyCashExpense.create({
        data: {
          date: new Date(dto.date),
          description: dto.description,
          category: dto.category,
          amount: dto.amount,
          voucher: dto.voucher,
          fundId,
        },
      }),
      this.prisma.pettyCashFund.update({
        where: { id: fundId },
        data: { currentBalance: newBalance },
      }),
    ]);

    return expense;
  }

  async deleteExpense(fundId: string, expenseId: string, userId: string) {
    const fund = await this.prisma.pettyCashFund.findFirst({
      where: { id: fundId, userId, status: 'ABIERTA' },
    });
    if (!fund) throw new NotFoundException('Caja chica activa no encontrada');

    const expense = await this.prisma.pettyCashExpense.findFirst({
      where: { id: expenseId, fundId },
    });
    if (!expense) throw new NotFoundException('Gasto no encontrado');

    await this.prisma.$transaction([
      this.prisma.pettyCashExpense.delete({ where: { id: expenseId } }),
      this.prisma.pettyCashFund.update({
        where: { id: fundId },
        data: { currentBalance: parseFloat(fund.currentBalance.toString()) + parseFloat(expense.amount.toString()) },
      }),
    ]);
  }
}
