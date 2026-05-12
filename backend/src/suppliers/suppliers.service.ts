import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSupplierDto, UpdateSupplierDto } from './suppliers.dto';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  getAll(userId: string) {
    return this.prisma.supplier.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { payables: true } } },
    });
  }

  async create(dto: CreateSupplierDto, userId: string) {
    return this.prisma.supplier.create({ data: { ...dto, userId } });
  }

  async update(id: string, dto: UpdateSupplierDto, userId: string) {
    await this.findOwned(id, userId);
    return this.prisma.supplier.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId: string) {
    await this.findOwned(id, userId);
    await this.prisma.supplier.delete({ where: { id } });
    return { message: 'Proveedor eliminado' };
  }

  private async findOwned(id: string, userId: string) {
    const s = await this.prisma.supplier.findFirst({ where: { id, userId } });
    if (!s) throw new NotFoundException('Proveedor no encontrado');
    return s;
  }
}
