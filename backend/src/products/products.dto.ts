import { IsString, IsOptional, IsNumber, IsIn, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(['PRODUCT', 'SERVICE'])
  type?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;

  @IsOptional()
  @IsIn([0, 16, 18])
  @Type(() => Number)
  itbisRate?: number;
}

export class UpdateProductDto extends CreateProductDto {}
