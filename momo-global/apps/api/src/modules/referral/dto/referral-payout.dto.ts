import { IsOptional, IsString, IsEnum, IsNumber, Min } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { PayoutStatus } from '@prisma/client'

export class RequestPayoutDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number
}

export class PayoutQueryDto {
  @ApiPropertyOptional({ enum: PayoutStatus })
  @IsOptional()
  @IsEnum(PayoutStatus)
  status?: PayoutStatus

  @ApiPropertyOptional()
  @IsOptional()
  startDate?: string

  @ApiPropertyOptional()
  @IsOptional()
  endDate?: string

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number = 1

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number = 20
}

export class ApprovePayoutDto {
  @IsOptional()
  @IsString()
  notes?: string
}

export class RejectPayoutDto {
  @IsString()
  notes: string
}
