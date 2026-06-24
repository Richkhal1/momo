import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsDecimal, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class FundCardDto {
  @ApiProperty({ example: 100.00, description: 'Amount in GHS to top up' })
  @IsDecimal({ decimal_digits: '2' })
  @Min(1)
  @Type(() => Number)
  amount: number

  @ApiProperty({ description: 'Idempotency key', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string

  @ApiProperty({ description: 'Optional note', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string
}
