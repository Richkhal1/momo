import { IsString, IsOptional, IsEnum, IsUUID, IsDateString, IsInt, Min } from 'class-validator'
import { TransactionStatus, TransactionType } from '@prisma/client'
import { Type } from 'class-transformer'

export class ListTransactionsQuery {
  @IsOptional() @IsEnum(TransactionStatus) status?: TransactionStatus
  @IsOptional() @IsEnum(TransactionType) type?: TransactionType
  @IsOptional() @IsUUID() userId?: string
  @IsOptional() @IsString() search?: string
  @IsOptional() @IsDateString() dateFrom?: string
  @IsOptional() @IsDateString() dateTo?: string
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number
}

export class CreateRefundBody {
  @IsUUID() transactionId!: string
  @IsUUID() adminUserId!: string
  @IsString() reason!: string
}
