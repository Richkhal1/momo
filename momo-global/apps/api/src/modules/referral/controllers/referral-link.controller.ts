import {
  Body,
  Controller,
  Delete,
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
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import { ReferralLinkService } from '../services'
import { CreateReferralLinkDto, UpdateReferralLinkDto, ReferralLinkQueryDto, TrackClickDto } from '../dto'
import { JwtAuthGuard } from '../../auth/guards'
import { CurrentUser, Public, Throttle } from '../../../common/decorators'
import { JwtPayload } from '../../auth/interfaces'

@ApiTags('Referral Links')
@Controller('referral-links')
export class ReferralLinkController {
  constructor(private readonly linkService: ReferralLinkService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new referral link' })
  async create(@CurrentUser() user: JwtPayload, @Body() dto: CreateReferralLinkDto) {
    return this.linkService.create(user.sub, dto)
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all referral links for the user' })
  async getLinks(@CurrentUser() user: JwtPayload, @Query() query: ReferralLinkQueryDto) {
    return this.linkService.getLinks(user.sub, query)
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a single referral link' })
  @ApiParam({ name: 'id' })
  async getLink(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.linkService.getLink(id, user.sub)
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a referral link' })
  @ApiParam({ name: 'id' })
  async updateLink(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateReferralLinkDto,
  ) {
    return this.linkService.update(id, user.sub, dto)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a referral link' })
  @ApiParam({ name: 'id' })
  async deleteLink(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.linkService.delete(id, user.sub)
  }

  @Post('track/:code')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Track a referral link click (public)' })
  @ApiParam({ name: 'code' })
  async trackClick(@Param('code') code: string, @Req() req: Request) {
    return this.linkService.trackClick(code, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    })
  }

  @Get(':id/clicks')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get click analytics for a referral link' })
  @ApiParam({ name: 'id' })
  async getClicks(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.linkService.getClicks(id, user.sub)
  }
}
