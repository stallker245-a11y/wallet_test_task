import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsPositive, IsOptional, IsString } from 'class-validator';

export class AmountDto {
  @ApiProperty({ example: 100.50, description: 'Сумма операции' })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({ example: 'Пополнение счета', required: false, description: 'Описание операции' })
  @IsOptional()
  @IsString()
  reason?: string;
}

