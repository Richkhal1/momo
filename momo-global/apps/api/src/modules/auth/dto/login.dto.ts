import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString } from 'class-validator'
import { DeviceInfoDto } from './device-info.dto'

export class LoginDto {
  @ApiProperty({ example: '+233501234567', description: 'Phone or email' })
  @IsString()
  @IsNotEmpty()
  identifier: string

  @ApiProperty({ example: 'P@ssword123!' })
  @IsString()
  @IsNotEmpty()
  password: string

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  twoFactorCode?: string

  @ApiProperty({ required: false })
  @IsOptional()
  device?: DeviceInfoDto
}
