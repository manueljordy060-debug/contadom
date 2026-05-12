import { IsString, IsNumber, IsOptional, IsDateString, Min, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class OpenPettyCashDto {
  @IsString()
  name: string;

  @IsString()
  responsible: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  openingBalance: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ClosePettyCashDto {
  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddExpenseDto {
  @IsDateString()
  date: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsString()
  voucher?: string;
}
