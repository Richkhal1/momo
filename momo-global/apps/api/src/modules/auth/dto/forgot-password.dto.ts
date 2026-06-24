import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class ForgotPasswordDto {
  @ApiProperty({ example: '+233501234567', description: 'Phone or email' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  identifier: string
}
