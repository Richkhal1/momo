import { IsString, IsOptional, IsBoolean, IsEnum, IsUUID, IsInt, Min, IsObject } from 'class-validator'
import { FraudSeverity, FraudAction, FraudCheckType } from '@prisma/client'
import { Type } from 'class-transformer'

export class ListFlagsQuery {
  @IsOptional() @IsEnum(FraudSeverity) severity?: FraudSeverity
  @IsOptional() @IsBoolean() resolved?: boolean
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number
}

export class ResolveFlagBody {
  @IsString() resolution!: string
  @IsUUID() resolvedBy!: string
}

export class CreateRuleBody {
  @IsString() name!: string
  @IsOptional() @IsString() description?: string
  @IsEnum(FraudCheckType) checkType!: FraudCheckType
  @IsObject() parameters!: any
  @IsEnum(FraudAction) action!: FraudAction
  @IsOptional() @IsInt() @Min(0) priority?: number
  @IsOptional() @IsBoolean() silentMode?: boolean
  @IsOptional() @IsInt() @Min(0) cooldownSeconds?: number
}
