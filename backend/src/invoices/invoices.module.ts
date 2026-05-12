import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { NcfModule } from '../ncf/ncf.module';
import { CashModule } from '../cash/cash.module';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';

@Module({
  imports: [PrismaModule, NcfModule, CashModule],
  controllers: [InvoicesController],
  providers: [InvoicesService],
})
export class InvoicesModule {}
