import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UploadsService } from './uploads.service';
import { ExportService } from './export.service';

@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(
    private uploadsService: UploadsService,
    private exportService: ExportService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  upload(@UploadedFile() file: Express.Multer.File, @Request() req) {
    return this.uploadsService.processExcel(file, req.user.id);
  }

  @Get()
  getAll(@Request() req) {
    return this.uploadsService.getUploads(req.user.id);
  }

  @Get(':id')
  getOne(@Param('id') id: string, @Request() req) {
    return this.uploadsService.getUploadById(id, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.uploadsService.deleteUpload(id, req.user.id);
  }

  @Get(':id/export/excel')
  async exportExcel(@Param('id') id: string, @Request() req, @Res() res: Response) {
    const upload = await this.uploadsService.getUploadById(id, req.user.id);
    const buffer = await this.exportService.toExcel(upload);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="reporte-${id}.xlsx"`,
    });
    res.send(buffer);
  }

  @Get(':id/export/pdf')
  async exportPdf(@Param('id') id: string, @Request() req, @Res() res: Response) {
    const upload = await this.uploadsService.getUploadById(id, req.user.id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-${id}.pdf"`,
    });
    this.exportService.toPdf(upload, res);
  }
}
