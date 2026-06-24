import { IsOptional, IsString, IsEnum } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { ReferralStatus } from '@prisma/client'

export class RegisterReferralDto {
  @IsString()
  code: string
}

export class ReferralQueryDto {
  @ApiPropertyOptional({ enum: ReferralStatus })
  @IsOptional()
  @IsEnum(ReferralStatus)
  status?: ReferralStatus

  @ApiPropertyOptional()
  @IsOptional()
  startDate?: string

  @ApiPropertyOptional()
  @IsOptional()
  endDate?: string

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number = 1

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number = 20

  @ApiPropertyOptional({ default: 'desc' })
  @IsOptional()
  sort?: 'asc' | 'desc' = 'desc'
}

export class ReferralSearchDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number = 1

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number = 20
}
