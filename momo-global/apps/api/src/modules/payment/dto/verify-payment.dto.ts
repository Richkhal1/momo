import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString, MaxLength } from 'class-validator'

export class VerifyPaymentDto {
  @ApiProperty({ description: 'Provider reference / transaction ID' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  providerRef: string

  @ApiProperty({ description: 'Provider name' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  provider: string
}
