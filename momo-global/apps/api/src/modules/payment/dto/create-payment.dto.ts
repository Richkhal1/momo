import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsDecimal,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator'
import { Type } from 'class-transformer'

export class CreatePaymentDto {
  @ApiProperty({ example: 'MTN_MOMO', enum: ['MTN_MOMO', 'TELECEL_CASH', 'AIRTELTIGO_MONEY'], description: 'Payment provider' })
  @IsString()
  @IsNotEmpty()
  @IsIn(['MTN_MOMO', 'TELECEL_CASH', 'AIRTELTIGO_MONEY'])
  provider: string

  @ApiProperty({ example: 50.00, description: 'Payment amount in GHS' })
  @IsDecimal({ decimal_digits: '2' })
  @Min(0.01)
  @Type(() => Number)
  amount: number

  @ApiProperty({ example: 'GHS', description: 'Currency code' })
  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string

  @ApiProperty({ example: '+233501234567', description: 'Payer mobile money number' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  phone: string

  @ApiProperty({ example: 'MTN', description: 'Mobile network (auto-detected if not provided)', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  network?: string

  @ApiProperty({ description: 'Transaction description', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string

  @ApiProperty({ description: 'Callback URL for payment notification', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  callbackUrl?: string

  @ApiProperty({ description: 'Idempotency key (auto-generated if not provided)', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string

  @ApiProperty({ description: 'Additional provider-specific metadata', required: false })
  @IsOptional()
  metadata?: Record<string, unknown>
}
