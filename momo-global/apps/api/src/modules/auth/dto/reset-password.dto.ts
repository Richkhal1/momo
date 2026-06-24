import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString, IsStrongPassword, MaxLength, MinLength } from 'class-validator'

export class ResetPasswordDto {
  @ApiProperty({ example: '+233501234567' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  identifier: string

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(8)
  otpCode: string

  @ApiProperty({ example: 'NewP@ssword456!' })
  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  })
  newPassword: string
}
