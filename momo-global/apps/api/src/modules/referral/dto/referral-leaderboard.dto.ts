import { IsOptional, IsString, IsEnum } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class LeaderboardQueryDto {
  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number = 20

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  offset?: number = 0

  @ApiPropertyOptional({ description: 'Filter by tier name' })
  @IsOptional()
  @IsString()
  tier?: string

  @ApiPropertyOptional({ enum: ['all-time', 'this-month', 'this-week', 'this-year'] })
  @IsOptional()
  period?: 'all-time' | 'this-month' | 'this-week' | 'this-year' = 'all-time'
}
