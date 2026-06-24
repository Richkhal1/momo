import { Module } from '@nestjs/common'
import { AdminGuard } from './guards/admin.guard'
import { AdminDashboardService } from './services/admin-dashboard.service'
import { AdminUserService } from './services/admin-user.service'
import { AdminTransactionService } from './services/admin-transaction.service'
import { AdminCardService } from './services/admin-card.service'
import { AdminRefundService } from './services/admin-refund.service'
import { AdminTicketService } from './services/admin-ticket.service'
import { AdminFraudService } from './services/admin-fraud.service'
import { AdminSettingsService } from './services/admin-settings.service'
import { AdminRbacService } from './services/admin-rbac.service'
import { AdminDashboardController } from './controllers/admin-dashboard.controller'
import { AdminUserController } from './controllers/admin-user.controller'
import { AdminTransactionController } from './controllers/admin-transaction.controller'
import { AdminCardController } from './controllers/admin-card.controller'
import { AdminRefundController } from './controllers/admin-refund.controller'
import { AdminTicketController } from './controllers/admin-ticket.controller'
import { AdminFraudController } from './controllers/admin-fraud.controller'
import { AdminSettingsController } from './controllers/admin-settings.controller'
import { AdminRbacController } from './controllers/admin-rbac.controller'

@Module({
  controllers: [
    AdminDashboardController,
    AdminUserController,
    AdminTransactionController,
    AdminCardController,
    AdminRefundController,
    AdminTicketController,
    AdminFraudController,
    AdminSettingsController,
    AdminRbacController,
  ],
  providers: [
    AdminGuard,
    AdminDashboardService,
    AdminUserService,
    AdminTransactionService,
    AdminCardService,
    AdminRefundService,
    AdminTicketService,
    AdminFraudService,
    AdminSettingsService,
    AdminRbacService,
  ],
  exports: [
    AdminDashboardService,
    AdminUserService,
    AdminTransactionService,
    AdminCardService,
    AdminRefundService,
    AdminTicketService,
    AdminFraudService,
    AdminSettingsService,
    AdminRbacService,
  ],
})
export class AdminModule {}
