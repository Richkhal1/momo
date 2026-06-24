import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class ReverseTransactionDto {
  @ApiProperty({ description: 'Reason for reversal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string

  @ApiProperty({ description: 'Additional metadata', required: false })
  @IsOptional()
  metadata?: Record<string, any>
}
