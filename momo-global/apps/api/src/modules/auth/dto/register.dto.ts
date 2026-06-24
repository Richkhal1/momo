import { ApiProperty } from '@nestjs/swagger'
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsStrongPassword,
  MaxLength,
  MinLength,
} from 'class-validator'

export class RegisterDto {
  @ApiProperty({ example: 'John', description: 'First name' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  firstName: string

  @ApiProperty({ example: 'Doe', description: 'Last name' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  lastName: string

  @ApiProperty({ example: 'john.doe@example.com', description: 'Email address', required: false })
  @IsEmail()
  @IsOptional()
  email?: string

  @ApiProperty({ example: '+233501234567', description: 'Phone number with country code' })
  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string

  @ApiProperty({ example: 'P@ssword123!', description: 'Strong password' })
  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  })
  password: string

  @ApiProperty({ example: 'web', description: 'Registration source', required: false })
  @IsString()
  @IsOptional()
  source?: string

  @ApiProperty({ description: 'Referral code if referred', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  referralCode?: string
}
