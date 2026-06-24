import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsDecimal, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class CreateWithdrawalDto {
  @ApiProperty({ example: 50.00, description: 'Withdrawal amount in GHS' })
  @IsDecimal({ decimal_digits: '2' })
  @Min(1)
  @Type(() => Number)
  amount: number

  @ApiProperty({ enum: ['MOMO', 'BANK'], description: 'Withdrawal destination type' })
  @IsString()
  @IsIn(['MOMO', 'BANK'])
  destinationType: 'MOMO' | 'BANK'

  @ApiProperty({ description: 'Bank account ID or MoMo account ID', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  accountId?: string

  @ApiProperty({ example: '+233501234567', description: 'MoMo number', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  momoMsisdn?: string

  @ApiProperty({ example: 'MTN', description: 'Mobile network', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  network?: string

  @ApiProperty({ description: 'Withdrawal description/reason', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string

  @ApiProperty({ description: 'Idempotency key', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string
}
