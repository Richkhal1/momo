import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional, IsString, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class GetTransactionsDto {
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

  @ApiPropertyOptional({ enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'CARD_TOPUP', 'SUBSCRIPTION_PAYMENT', 'REFERRAL_REWARD', 'REFUND', 'FEE', 'REVERSAL'] })
  @IsString()
  @IsOptional()
  type?: string

  @ApiPropertyOptional({ enum: ['PENDING', 'SUCCESS', 'FAILED', 'REVERSED', 'EXPIRED'] })
  @IsString()
  @IsOptional()
  status?: string

  @ApiPropertyOptional({ description: 'Start date (ISO 8601)' })
  @IsString()
  @IsOptional()
  startDate?: string

  @ApiPropertyOptional({ description: 'End date (ISO 8601)' })
  @IsString()
  @IsOptional()
  endDate?: string

  @ApiPropertyOptional({ description: 'Sort direction', default: 'desc' })
  @IsString()
  @IsIn(['asc', 'desc'])
  @IsOptional()
  sort?: 'asc' | 'desc' = 'desc'
}
