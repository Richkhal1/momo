import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import { ReferralTrackingService } from '../services'
import { ReferralQueryDto } from '../dto'
import { JwtAuthGuard } from '../../auth/guards'
import { CurrentUser, Public } from '../../../common/decorators'
import { JwtPayload } from '../../auth/interfaces'

@ApiTags('Referral Tracking')
@Controller('referrals')
export class ReferralTrackingController {
  constructor(private readonly trackingService: ReferralTrackingService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get direct referrals for current user' })
  async getReferrals(@CurrentUser() user: JwtPayload, @Query() query: ReferralQueryDto) {
    return this.trackingService.getReferrals(user.sub, query)
  }

  @Get('all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all referrals (direct + level-2) for current user' })
  async getAllReferrals(@CurrentUser() user: JwtPayload, @Query() query: ReferralQueryDto) {
    return this.trackingService.getAllReferrals(user.sub, query)
  }

  @Get('tree')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get referral tree (multi-level hierarchy)' })
  async getReferralTree(@CurrentUser() user: JwtPayload) {
    return this.trackingService.getReferralTree(user.sub)
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get referral statistics for current user' })
  async getStats(@CurrentUser() user: JwtPayload) {
    return this.trackingService.getReferralStats(user.sub)
  }
}
