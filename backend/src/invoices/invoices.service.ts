import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { NcfService } from '../ncf/ncf.service';
import { CashService } from '../cash/cash.service';
import { CreateInvoiceDto, AddPaymentDto } from './invoices.dto';

@Injectable()
export class InvoicesService {
  constructor(
    private prisma: PrismaService,
    private ncfService: NcfService,
    private cashService: CashService,
  ) {}

  getAll(userId: string, type?: string, status?: string) {
    const where: any = { userId };
    if (type) where.type = type;
    if (status) where.status = status;
    return this.prisma.invoice.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        customer: { select: { id: true, name: true, rnc: true } },
        _count: { select: { items: true, payments: true } },
      },
    });
  }

  async getOne(id: string, userId: string) {
    const inv = await this.prisma.invoice.findFirst({
      where: { id, userId },
      include: {
        customer: true,
        items: { include: { product: { select: { id: true, name: true } } } },
        payments: { orderBy: { date: 'asc' } },
      },
    });
    if (!inv) throw new NotFoundException('Factura no encontrada');
    return inv;
  }

  async create(dto: CreateInvoiceDto, userId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, userId },
    });
    if (!customer) throw new BadRequestException('Cliente no válido');

    const itemsCalc = dto.items.map((item) => {
      const rate = item.itbisRate ?? 18;
      const subtotal = parseFloat((item.quantity * item.unitPrice).toFixed(2));
      const itbis = parseFloat((subtotal * (rate / 100)).toFixed(2));
      const total = parseFloat((subtotal + itbis).toFixed(2));
      return { ...item, itbisRate: rate, subtotal, itbis, total };
    });

    const subtotal = itemsCalc.reduce((s, i) => s + i.subtotal, 0);
    const itbis = itemsCalc.reduce((s, i) => s + i.itbis, 0);
    const total = itemsCalc.reduce((s, i) => s + i.total, 0);

    const invoiceNumber = await this.nextInvoiceNumber(userId);
    const ncf = dto.ncfType ? await this.ncfService.generate(dto.ncfType, userId) : null;

    const invoiceType = (dto.type ?? 'CONTADO') as string;

    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceNumber,
        date: new Date(dto.date),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        ncf,
        ncfType: dto.ncfType ?? null,
        type: invoiceType as any,
        status: 'PENDIENTE',
        subtotal,
        itbis,
        total,
        notes: dto.notes,
        customerId: dto.customerId,
        userId,
        items: {
          create: itemsCalc.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            itbisRate: item.itbisRate,
            itbis: item.itbis,
            subtotal: item.subtotal,
            total: item.total,
            productId: item.productId ?? null,
          })),
        },
      },
      include: { customer: true, items: true },
    });

    if (invoiceType === 'CONTADO') {
      await this.cashService.addAutoMovement(userId, {
        type: 'ENTRADA',
        amount: total,
        method: dto.paymentMethod ?? 'EFECTIVO',
        description: `Venta al contado — ${invoiceNumber}`,
        reference: invoiceNumber,
        origin: 'VENTA_CONTADO',
      });
    }

    return invoice;
  }

  async addPayment(id: string, dto: AddPaymentDto, userId: string) {
    const inv = await this.getOne(id, userId);

    const totalPaid = inv.payments.reduce((s, p) => s + parseFloat(String(p.amount)), 0);
    const newTotal = totalPaid + dto.amount;
    if (newTotal > parseFloat(String(inv.total)) + 0.01) {
      throw new BadRequestException('El pago excede el total de la factura');
    }

    const newStatus = newTotal >= parseFloat(String(inv.total)) - 0.01 ? 'PAGADA' : 'PENDIENTE';

    await this.prisma.invoicePayment.create({
      data: {
        date: new Date(dto.date),
        amount: dto.amount,
        method: dto.method as any,
        notes: dto.notes,
        invoiceId: id,
      },
    });

    await this.cashService.addAutoMovement(userId, {
      type: 'ENTRADA',
      amount: dto.amount,
      method: dto.method,
      description: `Cobro factura crédito — ${inv.invoiceNumber}`,
      reference: inv.invoiceNumber,
      origin: 'COBRO_CREDITO',
    });

    return this.prisma.invoice.update({
      where: { id },
      data: { status: newStatus as any },
      include: { customer: true, items: true, payments: true },
    });
  }

  async cancel(id: string, userId: string) {
    await this.getOne(id, userId);
    return this.prisma.invoice.update({
      where: { id },
      data: { status: 'CANCELADA' },
    });
  }

  async export607Excel(userId: string, periodo?: string): Promise<Buffer> {
    const items = await this.getForPeriod(userId, periodo);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Formato 607');

    sheet.columns = [
      { header: 'RNC/Cédula Cliente', key: 'rnc', width: 20 },
      { header: 'Tipo ID', key: 'tipoId', width: 10 },
      { header: 'NCF', key: 'ncf', width: 18 },
      { header: 'NCF Modificado', key: 'ncfMod', width: 16 },
      { header: 'Tipo Ingreso', key: 'tipoIngreso', width: 14 },
      { header: 'Fecha Comprobante', key: 'fechaComp', width: 18 },
      { header: 'Fecha Cobro', key: 'fechaCobro', width: 14 },
      { header: 'Monto Facturado', key: 'monto', width: 18 },
      { header: 'ITBIS Facturado', key: 'itbis', width: 18 },
      { header: 'Efectivo', key: 'efectivo', width: 14 },
      { header: 'Cheque/Transferencia', key: 'cheque', width: 20 },
      { header: 'Tarjeta', key: 'tarjeta', width: 14 },
      { header: 'Crédito', key: 'credito', width: 14 },
    ];

    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF166534' } };
      cell.alignment = { horizontal: 'center' };
    });

    items.forEach((inv) => {
      const pagosPorMetodo = this.pagosPorMetodo(inv.payments);
      const fechaCobro = inv.payments.length > 0
        ? this.fmtDate(inv.payments[inv.payments.length - 1].date)
        : '';

      sheet.addRow({
        rnc: inv.customer.rnc ?? '',
        tipoId: this.tipoId(inv.customer.rncType),
        ncf: inv.ncf ?? '',
        ncfMod: '',
        tipoIngreso: '01',
        fechaComp: this.fmtDate(inv.date),
        fechaCobro,
        monto: parseFloat(String(inv.subtotal)),
        itbis: parseFloat(String(inv.itbis)),
        efectivo: pagosPorMetodo.EFECTIVO,
        cheque: pagosPorMetodo.CHEQUE + pagosPorMetodo.TRANSFERENCIA,
        tarjeta: pagosPorMetodo.TARJETA,
        credito: inv.type === 'CREDITO' ? parseFloat(String(inv.total)) - Object.values(pagosPorMetodo).reduce((a: number, b: number) => a + b, 0) : 0,
      });
    });

    ['monto', 'itbis', 'efectivo', 'cheque', 'tarjeta', 'credito'].forEach((col) => {
      sheet.getColumn(col).numFmt = '#,##0.00';
    });

    const totalRow = sheet.addRow({
      rnc: 'TOTALES',
      monto: items.reduce((s, i) => s + parseFloat(String(i.subtotal)), 0),
      itbis: items.reduce((s, i) => s + parseFloat(String(i.itbis)), 0),
    });
    totalRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFdcfce7' } };
    });

    const buf = await workbook.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async export607Txt(userId: string, periodo?: string): Promise<string> {
    const items = await this.getForPeriod(userId, periodo);
    const lines = items.map((inv) => {
      const pagosPorMetodo = this.pagosPorMetodo(inv.payments);
      const fechaCobro = inv.payments.length > 0
        ? this.fmtDateYMD(inv.payments[inv.payments.length - 1].date)
        : '';

      const cols = [
        inv.customer.rnc ?? '',
        this.tipoId(inv.customer.rncType),
        inv.ncf ?? '',
        '',
        '01',
        this.fmtDateYMD(inv.date),
        fechaCobro,
        parseFloat(String(inv.subtotal)).toFixed(2),
        parseFloat(String(inv.itbis)).toFixed(2),
        pagosPorMetodo.EFECTIVO.toFixed(2),
        (pagosPorMetodo.CHEQUE + pagosPorMetodo.TRANSFERENCIA).toFixed(2),
        pagosPorMetodo.TARJETA.toFixed(2),
        (inv.type === 'CREDITO' ? parseFloat(String(inv.total)) - Object.values(pagosPorMetodo).reduce((a: number, b: number) => a + b, 0) : 0).toFixed(2),
      ];
      return cols.join('|');
    });
    return lines.join('\r\n');
  }

  private async nextInvoiceNumber(userId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.invoice.count({
      where: { userId, invoiceNumber: { startsWith: `FAC-${year}-` } },
    });
    return `FAC-${year}-${String(count + 1).padStart(5, '0')}`;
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
    return this.prisma.invoice.findMany({
      where,
      orderBy: { date: 'asc' },
      include: {
        customer: true,
        payments: { orderBy: { date: 'asc' } },
      },
    });
  }

  private pagosPorMetodo(payments: any[]): Record<string, number> {
    return payments.reduce(
      (acc: Record<string, number>, p) => {
        acc[p.method] = (acc[p.method] ?? 0) + parseFloat(String(p.amount));
        return acc;
      },
      { EFECTIVO: 0, TRANSFERENCIA: 0, TARJETA: 0, CHEQUE: 0 },
    );
  }

  private tipoId(rncType?: string | null): string {
    if (rncType === 'CEDULA') return '2';
    if (rncType === 'PASAPORTE') return '3';
    return '1';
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
}
