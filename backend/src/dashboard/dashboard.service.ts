import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary(userId: string) {
    const [uploads, aggResult, recentTx] = await Promise.all([
      this.prisma.upload.count({ where: { userId } }),
      this.prisma.transaction.aggregate({
        where: { upload: { userId } },
        _sum: { amount: true, itbis: true, total: true },
        _count: true,
      }),
      this.prisma.transaction.findMany({
        where: { upload: { userId } },
        orderBy: { date: 'desc' },
        take: 10,
        include: { upload: { select: { originalName: true } } },
      }),
    ]);

    return {
      totalUploads: uploads,
      totalTransactions: aggResult._count,
      totalSubtotal: aggResult._sum.amount ?? 0,
      totalItbis: aggResult._sum.itbis ?? 0,
      totalVentas: aggResult._sum.total ?? 0,
      recentTransactions: recentTx,
    };
  }
}
