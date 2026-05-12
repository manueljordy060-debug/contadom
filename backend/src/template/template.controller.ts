import { Controller, Get, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('template')
export class TemplateController {
  @Get('excel')
  async downloadTemplate(@Res() res: Response) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Ventas');

    sheet.columns = [
      { header: 'Fecha', key: 'Fecha', width: 14 },
      { header: 'Cliente', key: 'Cliente', width: 28 },
      { header: 'Monto', key: 'Monto', width: 14 },
      { header: 'Tasa', key: 'Tasa', width: 10 },
    ];

    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      cell.alignment = { horizontal: 'center' };
    });

    // Nota informativa en fila 2
    sheet.mergeCells('A2:D2');
    const noteCell = sheet.getCell('A2');
    noteCell.value = 'Tasa: 18 = general (18%), 16 = reducida (café/azúcar/yogurt), 0 = exento (carnes/leche/medicamentos). Si omite Tasa, se asume 18.';
    noteCell.font = { italic: true, size: 9, color: { argb: 'FF6B7280' } };
    noteCell.alignment = { horizontal: 'left' };

    // Example rows
    const examples = [
      { Fecha: '01/01/2025', Cliente: 'Ferretería Quisqueya', Monto: 12500, Tasa: 18 },
      { Fecha: '02/01/2025', Cliente: 'Cafetería El Caribe', Monto: 8000, Tasa: 16 },
      { Fecha: '03/01/2025', Cliente: 'Farmacia La Salud', Monto: 5000, Tasa: 0 },
    ];
    examples.forEach((r) => sheet.addRow(r));
    sheet.getColumn('Tasa').alignment = { horizontal: 'center' };

    const buffer = await workbook.xlsx.writeBuffer();

    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="plantilla-ventas.xlsx"',
    });
    res.send(Buffer.from(buffer));
  }
}
