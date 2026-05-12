import { IsString, IsOptional, IsNumber, IsIn, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePayableDto {
  @IsDateString()
  date: string;

  @IsDateString()
  dueDate: string;

  @IsString()
  supplierId: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  ncf?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  subtotal: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  subtotalExento?: number;

  @IsOptional()
  @IsIn([0, 16, 18])
  @Type(() => Number)
  itbisRate?: number;
}

export class UpdatePayableDto extends CreatePayableDto {}

export class MarkPaidDto {
  @IsDateString()
  paymentDate: string;

  @IsIn(['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'CHEQUE'])
  paymentMethod: string;
}
