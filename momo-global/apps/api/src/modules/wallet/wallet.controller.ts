import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { WalletService } from './wallet.service'
import {
  CreateDepositDto,
  ConfirmDepositDto,
  CreateWithdrawalDto,
  ConfirmWithdrawalDto,
  TransferDto,
  GetTransactionsDto,
  ReverseTransactionDto,
} from './dto'
import { JwtAuthGuard } from '../auth/guards'
import { CurrentUser, Throttle } from '../../common/decorators'
import { JwtPayload } from '../auth/interfaces'
import { ThrottlerGuard } from '../../common/guards/throttler.guard'

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new wallet (idempotent)' })
  @ApiResponse({ status: 201, description: 'Wallet created or existing wallet returned' })
  async createWallet(@CurrentUser() user: JwtPayload) {
    return this.walletService.createWallet(user.sub)
  }

  @Get('balance')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get wallet balance and limits' })
  @ApiResponse({ status: 200, description: 'Wallet balance details' })
  async getBalance(@CurrentUser() user: JwtPayload) {
    return this.walletService.getBalance(user.sub)
  }

  @Post('deposits')
  @UseGuards(ThrottlerGuard)
  @Throttle(5, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a deposit via mobile money' })
  @ApiResponse({ status: 201, description: 'Deposit request created' })
  @ApiResponse({ status: 409, description: 'Duplicate idempotency key' })
  async requestDeposit(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateDepositDto,
  ) {
    return this.walletService.requestDeposit(user.sub, dto)
  }

  @Post('deposits/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm deposit from payment provider callback' })
  @ApiResponse({ status: 200, description: 'Deposit confirmed' })
  async confirmDeposit(@Body() dto: ConfirmDepositDto) {
    return this.walletService.confirmDeposit(dto)
  }

  @Post('withdrawals')
  @UseGuards(ThrottlerGuard)
  @Throttle(3, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a withdrawal to MoMo or bank' })
  @ApiResponse({ status: 201, description: 'Withdrawal request created (hold placed)' })
  @ApiResponse({ status: 400, description: 'Insufficient balance or limit exceeded' })
  async requestWithdrawal(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateWithdrawalDto,
  ) {
    return this.walletService.requestWithdrawal(user.sub, dto)
  }

  @Post('withdrawals/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm withdrawal from provider callback' })
  @ApiResponse({ status: 200, description: 'Withdrawal confirmed (hold released)' })
  async confirmWithdrawal(@Body() dto: ConfirmWithdrawalDto) {
    return this.walletService.confirmWithdrawal(dto)
  }

  @Post('transfers')
  @Throttle(5, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Transfer funds to another wallet' })
  @ApiResponse({ status: 201, description: 'Transfer completed' })
  @ApiResponse({ status: 400, description: 'Insufficient balance or self-transfer' })
  async transfer(
    @CurrentUser() user: JwtPayload,
    @Body() dto: TransferDto,
  ) {
    return this.walletService.transfer(user.sub, dto)
  }

  @Get('transactions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated transaction history' })
  @ApiResponse({ status: 200, description: 'Paginated transactions' })
  async getTransactions(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetTransactionsDto,
  ) {
    return this.walletService.getTransactions(user.sub, query)
  }

  @Get('transactions/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get single transaction with ledger entries' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiResponse({ status: 200, description: 'Transaction details' })
  async getTransaction(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.walletService.getTransactionById(user.sub, id)
  }

  @Post('transactions/:id/reverse')
  @Throttle(3, 60000)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reverse a completed transaction' })
  @ApiParam({ name: 'id', description: 'Transaction ID to reverse' })
  @ApiResponse({ status: 200, description: 'Transaction reversed' })
  @ApiResponse({ status: 400, description: 'Cannot reverse pending/already reversed' })
  async reverseTransaction(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: ReverseTransactionDto,
  ) {
    return this.walletService.reverseTransaction(user.sub, id, dto)
  }

  @Get('statement')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get wallet statement (ledger entries)' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiResponse({ status: 200, description: 'Wallet statement' })
  async getStatement(
    @CurrentUser() user: JwtPayload,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.walletService.getWalletStatement(user.sub, startDate, endDate)
  }

  @Put('limits')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update daily/monthly transaction limits' })
  @ApiResponse({ status: 200, description: 'Limits updated' })
  async updateLimits(
    @CurrentUser() user: JwtPayload,
    @Body() dto: { dailyLimit: number; monthlyLimit: number },
  ) {
    return this.walletService.updateLimits(user.sub, dto.dailyLimit, dto.monthlyLimit)
  }
}
