import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './products.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  getAll(userId: string) {
    return this.prisma.product.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });
  }

  create(dto: CreateProductDto, userId: string) {
    return this.prisma.product.create({ data: { ...dto, userId } as any });
  }

  async update(id: string, dto: UpdateProductDto, userId: string) {
    await this.findOwned(id, userId);
    return this.prisma.product.update({ where: { id }, data: dto as any });
  }

  async remove(id: string, userId: string) {
    await this.findOwned(id, userId);
    await this.prisma.product.delete({ where: { id } });
    return { message: 'Producto eliminado' };
  }

  private async findOwned(id: string, userId: string) {
    const p = await this.prisma.product.findFirst({ where: { id, userId } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    return p;
  }
}
