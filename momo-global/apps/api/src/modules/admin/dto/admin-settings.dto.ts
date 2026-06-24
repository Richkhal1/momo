import { IsString, IsOptional, IsObject } from 'class-validator'

export class SetSettingBody {
  value!: any
  @IsOptional() @IsString() group?: string
  @IsOptional() @IsString() description?: string
  @IsOptional() @IsString() updatedBy?: string
}
