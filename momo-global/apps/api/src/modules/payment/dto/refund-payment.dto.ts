import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsDecimal, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class RefundPaymentDto {
  @ApiProperty({ description: 'Original transaction ID or reference' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  transactionId: string

  @ApiProperty({ description: 'Provider name' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  provider: string

  @ApiProperty({ description: 'Partial refund amount (full refund if omitted)', required: false })
  @IsDecimal({ decimal_digits: '2' })
  @Min(0.01)
  @IsOptional()
  @Type(() => Number)
  amount?: number

  @ApiProperty({ description: 'Refund reason', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string
}
