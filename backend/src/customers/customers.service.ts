import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto, UpdateCustomerDto } from './customers.dto';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  getAll(userId: string) {
    return this.prisma.customer.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { invoices: true } } },
    });
  }

  create(dto: CreateCustomerDto, userId: string) {
    return this.prisma.customer.create({ data: { ...dto, userId } });
  }

  async update(id: string, dto: UpdateCustomerDto, userId: string) {
    await this.findOwned(id, userId);
    return this.prisma.customer.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId: string) {
    await this.findOwned(id, userId);
    await this.prisma.customer.delete({ where: { id } });
    return { message: 'Cliente eliminado' };
  }

  private async findOwned(id: string, userId: string) {
    const c = await this.prisma.customer.findFirst({ where: { id, userId } });
    if (!c) throw new NotFoundException('Cliente no encontrado');
    return c;
  }
}
