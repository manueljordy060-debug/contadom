import { IsNumber, IsOptional, IsString, IsIn, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class OpenSessionDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  openingBalance: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CloseSessionDto {
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  closingBalance: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddMovementDto {
  @IsIn(['ENTRADA', 'SALIDA'])
  type: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @IsIn(['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'CHEQUE'])
  method: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  reference?: string;
}
