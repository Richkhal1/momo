import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Headers,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiBody,
  ApiExcludeEndpoint,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { PaymentService } from './payment.service'
import {
  CreatePaymentDto,
  VerifyPaymentDto,
  RefundPaymentDto,
  CheckPaymentStatusDto,
} from './dto'
import { JwtAuthGuard } from '../auth/guards'
import { CurrentUser, Public, Throttle } from '../../common/decorators'
import { JwtPayload } from '../auth/interfaces'

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('initiate')
  @UseGuards(JwtAuthGuard)
  @Throttle(5, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate a mobile money payment' })
  @ApiResponse({ status: 201, description: 'Payment initiated' })
  @ApiResponse({ status: 404, description: 'Provider not found' })
  async initiatePayment(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentService.initiatePayment({
      provider: dto.provider,
      amount: Number(dto.amount),
      phone: dto.phone,
      network: dto.network,
      description: dto.description,
      callbackUrl: dto.callbackUrl,
      idempotencyKey: dto.idempotencyKey,
      metadata: dto.metadata,
    })
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify a payment with the provider' })
  async verifyPayment(@Body() dto: VerifyPaymentDto) {
    return this.paymentService.verifyPayment(dto.provider, dto.providerRef)
  }

  @Post('refund')
  @UseGuards(JwtAuthGuard)
  @Throttle(3, 60000)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refund a completed payment' })
  async refundPayment(@Body() dto: RefundPaymentDto) {
    return this.paymentService.refundPayment(dto.provider, dto.transactionId, dto.amount)
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check payment status by reference' })
  @ApiQuery({ name: 'reference', description: 'Internal transaction reference' })
  async checkStatus(@Query() query: CheckPaymentStatusDto) {
    return this.paymentService.checkStatus(query.reference)
  }

  @Post('webhook/:provider')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiExcludeEndpoint()
  @ApiOperation({ summary: 'Provider webhook callback' })
  @ApiParam({ name: 'provider', enum: ['MTN_MOMO', 'TELECEL_CASH', 'AIRTELTIGO_MONEY'] })
  @ApiHeader({ name: 'x-signature', required: false })
  async handleWebhook(
    @Param('provider') provider: string,
    @Body() payload: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.paymentService.handleWebhook(provider.toUpperCase(), payload, headers)
  }

  @Get('providers')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all supported payment providers' })
  async getProviders() {
    return this.paymentService.getProviderList()
  }
}
