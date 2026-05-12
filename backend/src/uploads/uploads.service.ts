import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import * as XLSX from 'xlsx';
import { PrismaService } from '../prisma/prisma.service';

const VALID_RATES = [0, 16, 18] as const;
type ItbisRate = typeof VALID_RATES[number];

interface ExcelRow {
  Fecha: string | number | Date;
  Cliente: string;
  Monto: number;
  Tasa?: number;
}

@Injectable()
export class UploadsService {
  constructor(private prisma: PrismaService) {}

  async processExcel(file: Express.Multer.File, userId: string) {
    if (!file) throw new BadRequestException('No se recibió ningún archivo');

    const workbook = XLSX.read(file.buffer, { type: 'buffer', cellDates: true });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows: ExcelRow[] = XLSX.utils.sheet_to_json(sheet);

    if (rows.length === 0) {
      throw new BadRequestException('El archivo está vacío');
    }

    this.validateColumns(rows[0]);

    const transactions = rows.map((row, i) => {
      const amount = parseFloat(String(row.Monto));
      if (isNaN(amount) || amount < 0) {
        throw new BadRequestException(`Fila ${i + 2}: Monto inválido`);
      }

      const rawRate = row.Tasa !== undefined ? Number(row.Tasa) : 18;
      if (!VALID_RATES.includes(rawRate as ItbisRate)) {
        throw new BadRequestException(
          `Fila ${i + 2}: Tasa inválida (${rawRate}). Valores permitidos: 0, 16, 18`,
        );
      }
      const itbisRate = rawRate as ItbisRate;

      const date = this.parseDate(row.Fecha, i + 2);
      const itbis = parseFloat((amount * (itbisRate / 100)).toFixed(2));
      const total = parseFloat((amount + itbis).toFixed(2));

      return {
        date,
        client: String(row.Cliente).trim(),
        amount,
        itbisRate,
        itbis,
        total,
      };
    });

    const subtotal = transactions.reduce((s, t) => s + t.amount, 0);
    const totalItbis = transactions.reduce((s, t) => s + t.itbis, 0);
    const total = transactions.reduce((s, t) => s + t.total, 0);

    const upload = await this.prisma.upload.create({
      data: {
        filename: `${Date.now()}-${file.originalname}`,
        originalName: file.originalname,
        recordCount: transactions.length,
        subtotal,
        totalItbis,
        total,
        userId,
        transactions: {
          create: transactions,
        },
      },
      include: { transactions: true },
    });

    return upload;
  }

  async getUploads(userId: string) {
    return this.prisma.upload.findMany({
      where: { userId },
      orderBy: { uploadedAt: 'desc' },
      include: { _count: { select: { transactions: true } } },
    });
  }

  async getUploadById(id: string, userId: string) {
    const upload = await this.prisma.upload.findFirst({
      where: { id, userId },
      include: { transactions: { orderBy: { date: 'asc' } } },
    });
    if (!upload) throw new NotFoundException('Carga no encontrada');
    return upload;
  }

  async deleteUpload(id: string, userId: string) {
    const upload = await this.prisma.upload.findFirst({ where: { id, userId } });
    if (!upload) throw new NotFoundException('Carga no encontrada');
    await this.prisma.upload.delete({ where: { id } });
    return { message: 'Eliminado correctamente' };
  }

  private validateColumns(row: any) {
    const required = ['Fecha', 'Cliente', 'Monto'];
    const missing = required.filter((col) => !(col in row));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Columnas faltantes: ${missing.join(', ')}. El archivo debe tener: Fecha, Cliente, Monto (y opcionalmente Tasa)`,
      );
    }
  }

  private parseDate(value: any, rowNum: number): Date {
    if (value instanceof Date) return value;
    if (typeof value === 'number') {
      return new Date(Math.round((value - 25569) * 86400 * 1000));
    }
    const d = new Date(value);
    if (isNaN(d.getTime())) {
      throw new BadRequestException(`Fila ${rowNum}: Fecha inválida`);
    }
    return d;
  }
}
