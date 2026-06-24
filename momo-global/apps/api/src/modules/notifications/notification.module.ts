import { Global, Module, OnModuleInit } from '@nestjs/common'
import { BullModule } from '@nestjs/bullmq'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { NotificationService } from './notification.service'
import { NotificationTemplateService } from './notification-template.service'
import { NotificationRetryService } from './notification-retry.service'
import { NotificationScheduleService } from './notification-schedule.service'
import { NotificationProcessor } from './notification-processor.service'
import { EmailChannelService } from './channels/email/email-channel.service'
import { SmsChannelService } from './channels/sms/sms-channel.service'
import { WhatsappChannelService } from './channels/whatsapp/whatsapp-channel.service'
import { PushChannelService } from './channels/push/push-channel.service'
import emailConfig from './channels/email/email.config'

@Global()
@Module({
  imports: [
    ConfigModule.forFeature(emailConfig),
    BullModule.registerQueueAsync({
      name: 'notifications',
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('REDIS_HOST', 'localhost'),
          port: configService.get<number>('REDIS_PORT', 6379),
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 60_000 },
          removeOnComplete: 1000,
          removeOnFail: 5000,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    NotificationService,
    NotificationTemplateService,
    NotificationRetryService,
    NotificationScheduleService,
    NotificationProcessor,
    EmailChannelService,
    SmsChannelService,
    WhatsappChannelService,
    PushChannelService,
  ],
  exports: [NotificationService, NotificationTemplateService, NotificationRetryService],
})
export class NotificationModule implements OnModuleInit {
  constructor(
    private notificationService: NotificationService,
    private emailChannel: EmailChannelService,
    private smsChannel: SmsChannelService,
    private whatsappChannel: WhatsappChannelService,
    private pushChannel: PushChannelService,
  ) {}

  onModuleInit(): void {
    this.notificationService.registerAdapter(this.emailChannel)
    this.notificationService.registerAdapter(this.smsChannel)
    this.notificationService.registerAdapter(this.whatsappChannel)
    this.notificationService.registerAdapter(this.pushChannel)
  }
}
