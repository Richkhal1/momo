import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsDecimal,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator'
import { Type } from 'class-transformer'

export class CreateDepositDto {
  @ApiProperty({ example: 100.00, description: 'Deposit amount in GHS' })
  @IsDecimal({ decimal_digits: '2' })
  @Min(1)
  @Type(() => Number)
  amount: number

  @ApiProperty({ example: 'MTN_MOMO', description: 'Payment provider' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  provider: string

  @ApiProperty({ example: '+233501234567', description: 'MoMo phone number', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  momoMsisdn?: string

  @ApiProperty({ example: 'MTN', description: 'Mobile network', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  network?: string

  @ApiProperty({ description: 'Callback URL for payment notification', required: false })
  @IsUrl()
  @IsOptional()
  @MaxLength(500)
  callbackUrl?: string

  @ApiProperty({ description: 'Optional reference for idempotency', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string

  @ApiProperty({ description: 'Deposit description', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string

  @ApiProperty({ description: 'Auto-confirm the deposit (skip provider callback)', required: false, default: false })
  @IsOptional()
  autoConfirm?: boolean
}
