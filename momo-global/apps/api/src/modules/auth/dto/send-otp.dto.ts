import { ApiProperty } from '@nestjs/swagger'
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'

export class SendOtpDto {
  @ApiProperty({ example: '+233501234567', description: 'Phone number or email' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  recipient: string

  @ApiProperty({
    example: 'PHONE_VERIFICATION',
    enum: ['PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL'],
  })
  @IsString()
  @IsIn(['PHONE_VERIFICATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN', 'TRANSACTION_CONFIRM', 'PAN_REVEAL', 'CVV_REVEAL'])
  purpose: string

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  channel?: string
}
