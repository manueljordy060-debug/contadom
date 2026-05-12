import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export const NCF_TYPES: Record<string, string> = {
  B01: 'Válido para Crédito Fiscal',
  B02: 'Consumidor Final',
  B11: 'Proveedor Informal',
  B13: 'Gastos Menores',
};

@Injectable()
export class NcfService {
  constructor(private prisma: PrismaService) {}

  formatNcf(ncfType: string, number: number): string {
    return `${ncfType}-${String(number).padStart(8, '0')}`;
  }

  async preview(ncfType: string, userId: string) {
    const seq = await this.prisma.ncfSequence.findUnique({
      where: { ncfType_userId: { ncfType, userId } },
    });
    const next = (seq?.lastNumber ?? 0) + 1;
    return { ncf: this.formatNcf(ncfType, next), type: ncfType, label: NCF_TYPES[ncfType] };
  }

  async generate(ncfType: string, userId: string): Promise<string> {
    const seq = await this.prisma.ncfSequence.upsert({
      where: { ncfType_userId: { ncfType, userId } },
      create: { ncfType, userId, lastNumber: 1 },
      update: { lastNumber: { increment: 1 } },
    });
    return this.formatNcf(ncfType, seq.lastNumber);
  }

  async getSequences(userId: string) {
    const sequences = await this.prisma.ncfSequence.findMany({ where: { userId } });
    return Object.entries(NCF_TYPES).map(([type, label]) => {
      const seq = sequences.find((s) => s.ncfType === type);
      return {
        type,
        label,
        lastNumber: seq?.lastNumber ?? 0,
        nextNcf: this.formatNcf(type, (seq?.lastNumber ?? 0) + 1),
      };
    });
  }
}
