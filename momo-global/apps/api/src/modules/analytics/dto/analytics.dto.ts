import { IsOptional, IsString, IsNumber, IsEnum, Min, Max } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class TrackEventDto {
  @IsString()
  event: string

  @IsString()
  category: string

  @IsOptional()
  @IsString()
  label?: string

  @IsOptional()
  @IsNumber()
  value?: number

  @IsOptional()
  properties?: Record<string, any>

  @IsOptional()
  @IsString()
  sessionId?: string
}

export class BatchEventDto {
  events: TrackEventDto[]
}

export class MetricQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string

  @ApiPropertyOptional({ default: 'day' })
  @IsOptional()
  @IsString()
  granularity?: 'hour' | 'day' | 'week' | 'month'

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dimension?: string
}

export class RetentionQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string

  @ApiPropertyOptional({ default: [1, 7, 30, 60, 90] })
  @IsOptional()
  periods?: number[]
}

export class ReportQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string

  @ApiPropertyOptional({ default: 'day' })
  @IsOptional()
  @IsString()
  granularity?: 'day' | 'week' | 'month'
}

export class TimeSeriesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metric: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string

  @ApiPropertyOptional({ default: 'day' })
  @IsOptional()
  granularity?: 'hour' | 'day' | 'week' | 'month'

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dimension?: string
}
