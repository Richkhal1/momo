import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class ConfirmDepositDto {
  @ApiProperty({ description: 'Unique transaction reference' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reference: string

  @ApiProperty({ enum: ['SUCCESS', 'FAILED'], description: 'Final status from provider' })
  @IsString()
  @IsIn(['SUCCESS', 'FAILED'])
  status: 'SUCCESS' | 'FAILED'

  @ApiProperty({ description: 'Provider reference/transaction ID', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  providerRef?: string

  @ApiProperty({ description: 'Additional provider callback data', required: false })
  @IsOptional()
  callbackData?: Record<string, any>
}
