import {
  IsString, IsOptional, IsNumber, IsIn, IsDateString, Min,
  IsArray, ValidateNested, ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class InvoiceItemDto {
  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  productId?: string;

  @IsNumber()
  @Min(0.001)
  @Type(() => Number)
  quantity: number;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  unitPrice: number;

  @IsOptional()
  @IsIn([0, 16, 18])
  @Type(() => Number)
  itbisRate?: number;
}

export class CreateInvoiceDto {
  @IsString()
  customerId: string;

  @IsDateString()
  date: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsIn(['B01', 'B02', 'B11', 'B13'])
  ncfType?: string;

  @IsOptional()
  @IsIn(['CONTADO', 'CREDITO'])
  type?: string;

  @IsOptional()
  @IsIn(['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'CHEQUE'])
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemDto)
  items: InvoiceItemDto[];
}

export class AddPaymentDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @IsIn(['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'CHEQUE'])
  method: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
