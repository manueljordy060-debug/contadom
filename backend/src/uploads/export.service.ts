import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import * as PDFKit from 'pdfkit';
import { Writable } from 'stream';

@Injectable()
export class ExportService {
  async toExcel(upload: any): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Reporte ITBIS');

    sheet.columns = [
      { header: 'Fecha', key: 'date', width: 14 },
      { header: 'Cliente', key: 'client', width: 28 },
      { header: 'Subtotal (RD$)', key: 'amount', width: 18 },
      { header: 'Tasa ITBIS', key: 'itbisRate', width: 12 },
      { header: 'ITBIS (RD$)', key: 'itbis', width: 18 },
      { header: 'Total (RD$)', key: 'total', width: 16 },
    ];

    // Header style
    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      cell.alignment = { horizontal: 'center' };
    });

    upload.transactions.forEach((t: any) => {
      sheet.addRow({
        date: new Date(t.date).toLocaleDateString('es-DO'),
        client: t.client,
        amount: parseFloat(t.amount),
        itbisRate: t.itbisRate === 0 ? 'Exento' : `${t.itbisRate}%`,
        itbis: parseFloat(t.itbis),
        total: parseFloat(t.total),
      });
    });

    // Totals row
    const lastRow = sheet.lastRow.number + 1;
    sheet.addRow({});
    const totalRow = sheet.addRow({
      date: 'TOTALES',
      client: '',
      amount: parseFloat(upload.subtotal),
      itbisRate: '',
      itbis: parseFloat(upload.totalItbis),
      total: parseFloat(upload.total),
    });
    totalRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFdbeafe' } };
    });

    // Number format
    ['amount', 'itbis', 'total'].forEach((col) => {
      sheet.getColumn(col).numFmt = '#,##0.00';
    });
    sheet.getColumn('itbisRate').alignment = { horizontal: 'center' };

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  toPdf(upload: any, res: Writable) {
    const doc = new PDFKit({ margin: 40, size: 'A4' });
    doc.pipe(res);

    // Header
    doc.fontSize(20).fillColor('#1e40af').text('ContaDom', { align: 'center' });
    doc.fontSize(12).fillColor('#374151').text('Reporte de ITBIS', { align: 'center' });
    doc.moveDown();

    doc
      .fontSize(10)
      .fillColor('#6b7280')
      .text(`Archivo: ${upload.originalName}`)
      .text(`Fecha de carga: ${new Date(upload.uploadedAt).toLocaleDateString('es-DO')}`)
      .text(`Total de registros: ${upload.recordCount}`);
    doc.moveDown();

    // Summary box
    doc.rect(40, doc.y, 515, 70).fillAndStroke('#eff6ff', '#93c5fd');
    const summaryY = doc.y + 10;
    doc
      .fillColor('#1e40af')
      .fontSize(10)
      .text(`Subtotal:   RD$ ${parseFloat(upload.subtotal).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`, 60, summaryY)
      .text(`ITBIS 18%:  RD$ ${parseFloat(upload.totalItbis).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`, 60, summaryY + 18)
      .fillColor('#166534')
      .fontSize(12)
      .text(`TOTAL:      RD$ ${parseFloat(upload.total).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`, 60, summaryY + 36);

    doc.moveDown(5);

    // Table header
    const tableTop = doc.y;
    const cols = [40, 110, 265, 345, 415, 490];
    const headers = ['Fecha', 'Cliente', 'Subtotal', 'Tasa', 'ITBIS', 'Total'];
    doc.fontSize(9).fillColor('#ffffff');
    doc.rect(40, tableTop, 515, 18).fill('#1e40af');
    headers.forEach((h, i) => doc.text(h, cols[i], tableTop + 4, { width: 80 }));

    let y = tableTop + 20;
    upload.transactions.forEach((t: any, idx: number) => {
      if (y > 750) {
        doc.addPage();
        y = 40;
      }
      if (idx % 2 === 0) doc.rect(40, y, 515, 16).fill('#f8fafc');
      doc.fillColor('#374151').fontSize(8);
      const rateLabel = t.itbisRate === 0 ? 'Exento' : `${t.itbisRate}%`;
      const row = [
        new Date(t.date).toLocaleDateString('es-DO'),
        t.client.length > 18 ? t.client.substring(0, 18) + '...' : t.client,
        `${parseFloat(t.amount).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`,
        rateLabel,
        `${parseFloat(t.itbis).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`,
        `${parseFloat(t.total).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`,
      ];
      row.forEach((v, i) => doc.text(v, cols[i], y + 3, { width: 80 }));
      y += 17;
    });

    doc.end();
  }
}
