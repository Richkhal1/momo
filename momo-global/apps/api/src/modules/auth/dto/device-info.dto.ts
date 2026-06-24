import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class DeviceInfoDto {
  @ApiProperty({ example: 'device-abc-123' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  deviceId?: string

  @ApiProperty({ example: 'mobile', enum: ['mobile', 'tablet', 'desktop', 'unknown'] })
  @IsString()
  @IsOptional()
  deviceType?: string

  @ApiProperty({ example: 'iPhone 15 Pro' })
  @IsString()
  @IsOptional()
  deviceName?: string

  @ApiProperty({ example: 'iOS' })
  @IsString()
  @IsOptional()
  os?: string

  @ApiProperty({ example: '17.4' })
  @IsString()
  @IsOptional()
  osVersion?: string

  @ApiProperty({ example: '1.2.0' })
  @IsString()
  @IsOptional()
  appVersion?: string

  @ApiProperty({ example: 'Exponent-Push-Token' })
  @IsString()
  @IsOptional()
  pushToken?: string
}
