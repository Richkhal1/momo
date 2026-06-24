import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class ConfirmWithdrawalDto {
  @ApiProperty({ description: 'Transaction reference' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reference: string

  @ApiProperty({ enum: ['SUCCESS', 'FAILED'], description: 'Final status' })
  @IsString()
  @IsIn(['SUCCESS', 'FAILED'])
  status: 'SUCCESS' | 'FAILED'

  @ApiProperty({ description: 'Provider reference', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  providerRef?: string

  @ApiProperty({ description: 'Failure reason', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  failureReason?: string
}
