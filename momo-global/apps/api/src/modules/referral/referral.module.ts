import { Module } from '@nestjs/common'
import { PrismaModule } from '../../prisma/prisma.module'
import {
  ReferralLinkService,
  ReferralTrackingService,
  ReferralRewardService,
  ReferralCommissionService,
  ReferralPayoutService,
  ReferralLeaderboardService,
} from './services'
import {
  ReferralLinkController,
  ReferralTrackingController,
  ReferralPayoutController,
  ReferralLeaderboardController,
} from './controllers'

@Module({
  imports: [PrismaModule],
  controllers: [
    ReferralLinkController,
    ReferralTrackingController,
    ReferralPayoutController,
    ReferralLeaderboardController,
  ],
  providers: [
    ReferralLinkService,
    ReferralTrackingService,
    ReferralRewardService,
    ReferralCommissionService,
    ReferralPayoutService,
    ReferralLeaderboardService,
  ],
  exports: [
    ReferralLinkService,
    ReferralTrackingService,
    ReferralRewardService,
    ReferralCommissionService,
    ReferralPayoutService,
    ReferralLeaderboardService,
  ],
})
export class ReferralModule {}
