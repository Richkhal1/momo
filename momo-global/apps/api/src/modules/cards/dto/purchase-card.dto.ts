import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsDecimal, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class PurchaseCardDto {
  @ApiProperty({ example: 25.00, description: 'Amount in card currency to spend' })
  @IsDecimal({ decimal_digits: '2' })
  @Min(1)
  @Type(() => Number)
  amount: number

  @ApiProperty({ example: 'Amazon', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  merchant?: string

  @ApiProperty({ example: 'Online Retail', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  merchantCategory?: string

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  merchantId?: string

  @ApiProperty({ description: 'Idempotency key', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string

  @ApiProperty({ description: 'Purchase description', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string
}
