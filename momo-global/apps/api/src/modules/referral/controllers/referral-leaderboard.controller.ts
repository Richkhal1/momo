import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import { ReferralLeaderboardService } from '../services'
import { LeaderboardQueryDto } from '../dto'
import { JwtAuthGuard } from '../../auth/guards'
import { CurrentUser, Public } from '../../../common/decorators'
import { JwtPayload } from '../../auth/interfaces'

@ApiTags('Referral Leaderboard')
@Controller('referral-leaderboard')
export class ReferralLeaderboardController {
  constructor(private readonly leaderboardService: ReferralLeaderboardService) {}

  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get referral leaderboard (public)' })
  async getLeaderboard(@Query() query: LeaderboardQueryDto) {
    return this.leaderboardService.getLeaderboard(query)
  }

  @Get('top')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get top referrers (public, max 10)' })
  async getTopReferrers() {
    return this.leaderboardService.getTopReferrers(10)
  }

  @Get('my-rank')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get current user rank on leaderboard' })
  async getMyRank(@CurrentUser() user: JwtPayload) {
    return this.leaderboardService.getMyRank(user.sub)
  }

  @Get('tiers')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all affiliate tiers (public)' })
  async getTiers() {
    return this.leaderboardService.getTiers()
  }
}
