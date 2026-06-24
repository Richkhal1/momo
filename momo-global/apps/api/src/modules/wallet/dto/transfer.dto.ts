import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsDecimal, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class TransferDto {
  @ApiProperty({ description: 'Recipient wallet ID' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  recipientWalletId: string

  @ApiProperty({ example: 25.00, description: 'Transfer amount' })
  @IsDecimal({ decimal_digits: '2' })
  @Min(1)
  @Type(() => Number)
  amount: number

  @ApiProperty({ description: 'Transfer note/description', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string
}
