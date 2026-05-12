import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePayableDto, UpdatePayableDto, MarkPaidDto } from './accounts-payable.dto';

@Injectable()
export class AccountsPayableService {
  constructor(private prisma: PrismaService) {}

  getAll(userId: string) {
    return this.prisma.accountPayable.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      include: { supplier: { select: { id: true, name: true, rnc: true, rncType: true } } },
    });
  }

  async create(dto: CreatePayableDto, userId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: dto.supplierId, userId },
    });
    if (!supplier) throw new BadRequestException('Proveedor no válido');

    const rate = dto.itbisRate ?? 18;
    const subtotalExento = dto.subtotalExento ?? 0;
    const itbis = parseFloat((dto.subtotal * (rate / 100)).toFixed(2));
    const total = parseFloat((dto.subtotal + subtotalExento + itbis).toFixed(2));

    return this.prisma.accountPayable.create({
      data: {
        date: new Date(dto.date),
        dueDate: new Date(dto.dueDate),
        description: dto.description,
        ncf: dto.ncf,
        subtotal: dto.subtotal,
        subtotalExento,
        itbisRate: rate,
        itbis,
        total,
        supplierId: dto.supplierId,
        userId,
      },
      include: { supplier: true },
    });
  }

  async update(id: string, dto: UpdatePayableDto, userId: string) {
    await this.findOwned(id, userId);
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: dto.supplierId, userId },
    });
    if (!supplier) throw new BadRequestException('Proveedor no válido');

    const rate = dto.itbisRate ?? 18;
    const subtotalExento = dto.subtotalExento ?? 0;
    const itbis = parseFloat((dto.subtotal * (rate / 100)).toFixed(2));
    const total = parseFloat((dto.subtotal + subtotalExento + itbis).toFixed(2));

    return this.prisma.accountPayable.update({
      where: { id },
      data: {
        date: new Date(dto.date),
        dueDate: new Date(dto.dueDate),
        description: dto.description,
        ncf: dto.ncf,
        subtotal: dto.subtotal,
        subtotalExento,
        itbisRate: rate,
        itbis,
        total,
        supplierId: dto.supplierId,
      },
      include: { supplier: true },
    });
  }

  async markPaid(id: string, dto: MarkPaidDto, userId: string) {
    await this.findOwned(id, userId);
    return this.prisma.accountPayable.update({
      where: { id },
      data: {
        status: 'PAGADA',
        paymentDate: new Date(dto.paymentDate),
        paymentMethod: dto.paymentMethod,
      },
      include: { supplier: true },
    });
  }

  async remove(id: string, userId: string) {
    await this.findOwned(id, userId);
    await this.prisma.accountPayable.delete({ where: { id } });
    return { message: 'Cuenta eliminada' };
  }

  async export606Excel(userId: string, periodo?: string): Promise<Buffer> {
    const items = await this.getForPeriod(userId, periodo);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Formato 606');

    sheet.columns = [
      { header: 'RNC/Cédula Proveedor', key: 'rnc', width: 20 },
      { header: 'Tipo ID', key: 'tipoId', width: 10 },
      { header: 'NCF', key: 'ncf', width: 18 },
      { header: 'NCF Modificado', key: 'ncfMod', width: 18 },
      { header: 'Fecha Comprobante', key: 'fechaComp', width: 18 },
      { header: 'Fecha Pago', key: 'fechaPago', width: 14 },
      { header: 'Monto Servicios', key: 'montoSvc', width: 18 },
      { header: 'Monto Bienes', key: 'montoBienes', width: 18 },
      { header: 'Total Monto Facturado', key: 'totalMonto', width: 22 },
      { header: 'ITBIS Facturado', key: 'itbis', width: 18 },
      { header: 'Retenciones ITBIS', key: 'retenciones', width: 18 },
      { header: 'Forma de Pago', key: 'formaPago', width: 14 },
    ];

    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      cell.alignment = { horizontal: 'center' };
    });

    items.forEach((item) => {
      sheet.addRow({
        rnc: item.supplier.rnc ?? '',
        tipoId: this.tipoId(item.supplier.rncType),
        ncf: item.ncf ?? '',
        ncfMod: '',
        fechaComp: this.fmtDate(item.date),
        fechaPago: item.paymentDate ? this.fmtDate(item.paymentDate) : '',
        montoSvc: parseFloat(String(item.subtotal)),
        montoBienes: 0,
        totalMonto: parseFloat(String(item.total)),
        itbis: parseFloat(String(item.itbis)),
        retenciones: 0,
        formaPago: this.formaPago606(item.paymentMethod),
      });
    });

    ['montoSvc', 'montoBienes', 'totalMonto', 'itbis', 'retenciones'].forEach((col) => {
      sheet.getColumn(col).numFmt = '#,##0.00';
    });

    const lastRow = sheet.lastRow?.number ?? 1;
    const totalRow = sheet.addRow({
      rnc: 'TOTALES',
      montoSvc: items.reduce((s, i) => s + parseFloat(String(i.subtotal)), 0),
      totalMonto: items.reduce((s, i) => s + parseFloat(String(i.total)), 0),
      itbis: items.reduce((s, i) => s + parseFloat(String(i.itbis)), 0),
    });
    totalRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFdbeafe' } };
    });

    const buf = await workbook.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async export606Txt(userId: string, periodo?: string): Promise<string> {
    const items = await this.getForPeriod(userId, periodo);
    const lines = items.map((item) => {
      const cols = [
        item.supplier.rnc ?? '',
        this.tipoId(item.supplier.rncType),
        item.ncf ?? '',
        '',
        this.fmtDateYMD(item.date),
        item.paymentDate ? this.fmtDateYMD(item.paymentDate) : '',
        parseFloat(String(item.subtotal)).toFixed(2),
        '0.00',
        parseFloat(String(item.total)).toFixed(2),
        parseFloat(String(item.itbis)).toFixed(2),
        '0.00',
        this.formaPago606(item.paymentMethod),
      ];
      return cols.join('|');
    });
    return lines.join('\r\n');
  }

  private async getForPeriod(userId: string, periodo?: string) {
    const where: any = { userId };
    if (periodo) {
      const [year, month] = periodo.split('-').map(Number);
      where.date = {
        gte: new Date(year, month - 1, 1),
        lt: new Date(year, month, 1),
      };
    }
    return this.prisma.accountPayable.findMany({
      where,
      orderBy: { date: 'asc' },
      include: { supplier: true },
    });
  }

  private tipoId(rncType?: string | null): string {
    if (rncType === 'CEDULA') return '2';
    if (rncType === 'PASAPORTE') return '3';
    return '1';
  }

  private formaPago606(method?: string | null): string {
    if (method === 'EFECTIVO') return '1';
    if (method === 'CHEQUE' || method === 'TRANSFERENCIA') return '2';
    if (method === 'TARJETA') return '3';
    return '4';
  }

  private fmtDate(d: Date): string {
    return new Date(d).toLocaleDateString('es-DO');
  }

  private fmtDateYMD(d: Date): string {
    const dt = new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  }

  private async findOwned(id: string, userId: string) {
    const p = await this.prisma.accountPayable.findFirst({ where: { id, userId } });
    if (!p) throw new NotFoundException('Cuenta no encontrada');
    return p;
  }
}
