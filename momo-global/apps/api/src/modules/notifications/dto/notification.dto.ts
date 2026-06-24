import { IsUUID, IsString, IsOptional, IsEnum, IsObject, IsDateString, IsArray } from 'class-validator'
import { NotificationChannel } from '@prisma/client'

export class SendNotificationDto {
  @IsUUID()
  userId!: string

  @IsEnum(NotificationChannel)
  channel!: NotificationChannel

  @IsString()
  title!: string

  @IsString()
  body!: string

  @IsOptional()
  @IsString()
  subject?: string

  @IsOptional()
  @IsUUID()
  templateId?: string

  @IsOptional()
  @IsObject()
  templateVariables?: Record<string, unknown>

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>

  @IsOptional()
  @IsDateString()
  scheduledAt?: string

  @IsOptional()
  @IsString()
  tenantId?: string
}

export class CreateTemplateDto {
  @IsString()
  name!: string

  @IsEnum(NotificationChannel)
  channel!: NotificationChannel

  @IsOptional()
  @IsString()
  subject?: string

  @IsString()
  body!: string

  @IsArray()
  @IsString({ each: true })
  variables!: string[]

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>

  @IsOptional()
  @IsString()
  tenantId?: string
}
