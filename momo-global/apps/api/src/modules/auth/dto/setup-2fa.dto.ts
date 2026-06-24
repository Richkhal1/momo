import { ApiProperty } from '@nestjs/swagger'
import { IsBoolean, IsOptional } from 'class-validator'

export class SetupTwoFactorDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  enable?: boolean
}
