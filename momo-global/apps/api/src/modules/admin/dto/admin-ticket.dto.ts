import { IsString, IsOptional, IsEnum, IsUUID, IsInt, Min, IsArray, IsObject } from 'class-validator'
import { TicketStatus, TicketPriority } from '@prisma/client'
import { Type } from 'class-transformer'

export class ListTicketsQuery {
  @IsOptional() @IsEnum(TicketStatus) status?: TicketStatus
  @IsOptional() @IsEnum(TicketPriority) priority?: TicketPriority
  @IsOptional() @IsUUID() assignedTo?: string
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number
}

export class UpdateTicketStatusBody {
  @IsEnum(TicketStatus) status!: TicketStatus
}

export class ReplyTicketBody {
  @IsUUID() senderId!: string
  @IsString() message!: string
  @IsOptional() @IsArray() @IsObject({ each: true }) attachments?: any[]
}
