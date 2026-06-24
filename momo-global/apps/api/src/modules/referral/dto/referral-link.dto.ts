import { IsOptional, IsString, IsBoolean, MaxLength } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class CreateReferralLinkDto {
  @ApiPropertyOptional({ description: 'Optional label for the link' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  label?: string
}

export class UpdateReferralLinkDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  label?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class ReferralLinkQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number = 1

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number = 20
}

export class TrackClickDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ip?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userAgent?: string
}
