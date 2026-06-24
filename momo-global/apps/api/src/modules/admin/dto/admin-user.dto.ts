import { IsString, IsOptional, IsBoolean, IsEnum, IsUUID, IsInt, Min } from 'class-validator'
import { KycTier } from '@prisma/client'
import { Type } from 'class-transformer'

export class ListUsersQuery {
  @IsOptional() @IsString() search?: string
  @IsOptional() @IsEnum(KycTier) kycTier?: KycTier
  @IsOptional() @IsBoolean() isActive?: boolean
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number
}

export class UpdateUserBody {
  @IsOptional() @IsString() firstName?: string
  @IsOptional() @IsString() lastName?: string
  @IsOptional() @IsBoolean() isActive?: boolean
  @IsOptional() @IsEnum(KycTier) kycTier?: KycTier
  @IsOptional() @IsBoolean() isTwoFactorEnabled?: boolean
}

export class VerifyKycBody {
  @IsEnum(KycTier) tier!: KycTier
}
