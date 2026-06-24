import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString, MinLength, MaxLength, IsIn } from 'class-validator'

export class OtpLoginDto {
  @ApiProperty({ example: '+233501234567' })
  @IsString()
  @IsNotEmpty()
  phone: string

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(8)
  code: string

  @ApiPropertyOptional({ example: 'LOGIN', enum: ['LOGIN', 'PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL'] })
  @IsString()
  @IsOptional()
  @IsIn(['LOGIN', 'PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL'])
  purpose?: string
}
