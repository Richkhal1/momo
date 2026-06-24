import { ApiProperty } from '@nestjs/swagger'
import { IsIn, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator'

export class VerifyOtpDto {
  @ApiProperty({ example: '+233501234567' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  recipient: string

  @ApiProperty({ example: 'PHONE_VERIFICATION' })
  @IsString()
  @IsIn(['PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL'])
  purpose: string

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(8)
  code: string
}
