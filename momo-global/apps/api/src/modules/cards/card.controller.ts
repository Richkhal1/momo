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
  Req,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { Request } from 'express'
import { CardService } from './card.service'
import { CreateCardDto, FundCardDto, CardTransactionsDto, PurchaseCardDto } from './dto'
import { JwtAuthGuard } from '../auth/guards'
import { CurrentUser, Throttle } from '../../common/decorators'
import { JwtPayload } from '../auth/interfaces'

@ApiTags('Virtual Cards')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cards')
export class CardController {
  constructor(private readonly cardService: CardService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new virtual card' })
  @ApiResponse({ status: 201, description: 'Card created' })
  async createCard(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateCardDto,
    @Req() req: Request,
  ) {
    return this.cardService.createCard(
      user.sub,
      dto,
      req.ip,
      req.headers['user-agent'],
    )
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all virtual cards for user' })
  async getCards(@CurrentUser() user: JwtPayload) {
    return this.cardService.getCards(user.sub)
  }

  @Get('balance/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get card balance' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async getCardBalance(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.cardService.getCardBalance(user.sub, id)
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get single card details' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async getCard(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.cardService.getCard(user.sub, id)
  }

  @Post(':id/reveal-pan')
  @Throttle(3, 60000)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reveal full PAN (OTP required, audited)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async revealPan(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.cardService.revealPan(user.sub, id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post(':id/reveal-cvv')
  @Throttle(3, 60000)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reveal CVV (OTP required, audited)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async revealCvv(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.cardService.revealCvv(user.sub, id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post(':id/freeze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Freeze a card' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async freezeCard(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.cardService.freezeCard(user.sub, id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post(':id/unfreeze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unfreeze a frozen card' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async unfreezeCard(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.cardService.unfreezeCard(user.sub, id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post(':id/terminate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Permanently close/terminate a card' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async terminateCard(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.cardService.terminateCard(user.sub, id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post(':id/topup')
  @Throttle(5, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Top up a card (deducts from wallet)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async topUpCard(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: FundCardDto,
    @Req() req: Request,
  ) {
    return this.cardService.topUpCard(user.sub, id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Post(':id/purchase')
  @Throttle(10, 60000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Make a purchase (debit from card balance)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async purchaseCard(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: PurchaseCardDto,
    @Req() req: Request,
  ) {
    return this.cardService.purchaseCard(user.sub, id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Get(':id/transactions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get card spending history' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  async getCardTransactions(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Query() query: CardTransactionsDto,
  ) {
    return this.cardService.getCardTransactions(user.sub, id, query)
  }
}
