import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional, IsString, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class CardTransactionsDto {
  @ApiPropertyOptional({ example: 1 })
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1

  @ApiPropertyOptional({ example: 20 })
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20

  @ApiPropertyOptional({ enum: ['PURCHASE', 'REFUND', 'FEE', 'TOPUP', 'WITHDRAWAL', 'REVERSAL'] })
  @IsString()
  @IsOptional()
  type?: string

  @ApiPropertyOptional({ description: 'Start date (ISO 8601)' })
  @IsString()
  @IsOptional()
  startDate?: string

  @ApiPropertyOptional({ description: 'End date (ISO 8601)' })
  @IsString()
  @IsOptional()
  endDate?: string

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsString()
  @IsIn(['asc', 'desc'])
  @IsOptional()
  sort?: 'asc' | 'desc' = 'desc'
}
