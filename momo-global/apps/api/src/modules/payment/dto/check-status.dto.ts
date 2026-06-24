import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class CheckPaymentStatusDto {
  @ApiProperty({ description: 'Transaction reference (our internal reference)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reference: string

  @ApiProperty({ description: 'Provider name', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  provider?: string
}
