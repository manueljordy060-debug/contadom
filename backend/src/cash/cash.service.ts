import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenSessionDto, CloseSessionDto, AddMovementDto } from './cash.dto';

@Injectable()
export class CashService {
  constructor(private prisma: PrismaService) {}

  async getActiveSession(userId: string) {
    return this.prisma.cashSession.findFirst({
      where: { userId, status: 'ABIERTA' },
      include: { movements: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async getSessions(userId: string) {
    return this.prisma.cashSession.findMany({
      where: { userId, status: 'CERRADA' },
      orderBy: { date: 'desc' },
      include: { _count: { select: { movements: true } } },
    });
  }

  async openSession(dto: OpenSessionDto, userId: string) {
    const active = await this.prisma.cashSession.findFirst({
      where: { userId, status: 'ABIERTA' },
    });
    if (active) throw new BadRequestException('Ya existe una sesión de caja abierta');

    return this.prisma.cashSession.create({
      data: {
        date: new Date(dto.date),
        openingBalance: dto.openingBalance,
        notes: dto.notes,
        userId,
      },
      include: { movements: true },
    });
  }

  async closeSession(id: string, dto: CloseSessionDto, userId: string) {
    const session = await this.prisma.cashSession.findFirst({
      where: { id, userId, status: 'ABIERTA' },
    });
    if (!session) throw new NotFoundException('Sesión no encontrada o ya cerrada');

    return this.prisma.cashSession.update({
      where: { id },
      data: {
        closingBalance: dto.closingBalance,
        status: 'CERRADA',
        notes: dto.notes ?? session.notes,
      },
    });
  }

  async getMovements(sessionId: string, userId: string) {
    const session = await this.prisma.cashSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) throw new NotFoundException('Sesión no encontrada');

    return this.prisma.cashMovement.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addMovement(sessionId: string, dto: AddMovementDto, userId: string) {
    const session = await this.prisma.cashSession.findFirst({
      where: { id: sessionId, userId, status: 'ABIERTA' },
    });
    if (!session) throw new NotFoundException('Sesión activa no encontrada');

    return this.prisma.cashMovement.create({
      data: {
        type: dto.type as any,
        amount: dto.amount,
        method: dto.method as any,
        description: dto.description,
        reference: dto.reference,
        origin: 'MANUAL',
        sessionId,
      },
    });
  }

  async addAutoMovement(
    userId: string,
    data: {
      type: 'ENTRADA' | 'SALIDA';
      amount: number;
      method: string;
      description: string;
      reference?: string;
      origin: 'VENTA_CONTADO' | 'COBRO_CREDITO';
    },
  ): Promise<void> {
    const session = await this.prisma.cashSession.findFirst({
      where: { userId, status: 'ABIERTA' },
    });
    if (!session) return;

    await this.prisma.cashMovement.create({
      data: {
        type: data.type as any,
        amount: data.amount,
        method: data.method as any,
        description: data.description,
        reference: data.reference,
        origin: data.origin as any,
        sessionId: session.id,
      },
    });
  }
}
