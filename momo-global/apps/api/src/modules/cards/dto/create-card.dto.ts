import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { CardType } from '@prisma/client'
import {
  IsDecimal,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator'
import { Type } from 'class-transformer'

export class CreateCardDto {
  @ApiProperty({ enum: CardType, default: 'REUSABLE' })
  @IsEnum(CardType)
  @IsOptional()
  cardType?: CardType

  @ApiProperty({ example: 'USD', default: 'USD' })
  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string

  @ApiProperty({ example: 'My Travel Card', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  name?: string

  @ApiProperty({ example: 500, description: 'Per-transaction spending limit', required: false })
  @IsDecimal({ decimal_digits: '2' })
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  spendingLimit?: number

  @ApiProperty({ example: 2000, description: 'Monthly spending limit', required: false })
  @IsDecimal({ decimal_digits: '2' })
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  monthlyLimit?: number

  @ApiProperty({ example: 100, description: 'Initial topup amount (optional)', required: false })
  @IsDecimal({ decimal_digits: '2' })
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  initialTopup?: number

  @ApiProperty({ description: 'Billing address ID', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  billingAddressId?: string
}
