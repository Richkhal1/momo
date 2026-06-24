import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger'
import { ReferralPayoutService } from '../services'
import { RequestPayoutDto, PayoutQueryDto } from '../dto'
import { JwtAuthGuard } from '../../auth/guards'
import { CurrentUser, Throttle } from '../../../common/decorators'
import { JwtPayload } from '../../auth/interfaces'

@ApiTags('Referral Payouts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('referral-payouts')
export class ReferralPayoutController {
  constructor(private readonly payoutService: ReferralPayoutService) {}

  @Post()
  @Throttle(3, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a payout of pending commissions' })
  async requestPayout(@CurrentUser() user: JwtPayload, @Body() dto: RequestPayoutDto) {
    return this.payoutService.requestPayout(user.sub, dto)
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get payout history for current user' })
  async getPayouts(@CurrentUser() user: JwtPayload, @Query() query: PayoutQueryDto) {
    return this.payoutService.getPayouts(user.sub, query)
  }

  @Get('summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get payout summary for current user' })
  async getSummary(@CurrentUser() user: JwtPayload) {
    return this.payoutService.getPayoutSummary(user.sub)
  }
}
