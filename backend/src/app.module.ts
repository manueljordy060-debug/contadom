import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UploadsModule } from './uploads/uploads.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { TemplateModule } from './template/template.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { CustomersModule } from './customers/customers.module';
import { ProductsModule } from './products/products.module';
import { AccountsPayableModule } from './accounts-payable/accounts-payable.module';
import { InvoicesModule } from './invoices/invoices.module';
import { NcfModule } from './ncf/ncf.module';
import { CashModule } from './cash/cash.module';
import { PettyCashModule } from './petty-cash/petty-cash.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UploadsModule,
    DashboardModule,
    TemplateModule,
    SuppliersModule,
    CustomersModule,
    ProductsModule,
    AccountsPayableModule,
    InvoicesModule,
    NcfModule,
    CashModule,
    PettyCashModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ whitelist: true, transform: true }),
    },
  ],
})
export class AppModule {}
