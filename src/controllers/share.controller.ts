import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ShareService } from '../services/share.service';
import { ShareDto } from '../dto/trading.dto';
import { Share } from '../entities';

@Controller('api/shares')
export class ShareController {
  constructor(private readonly shareService: ShareService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createShare(@Body(ValidationPipe) shareDto: ShareDto): Promise<Share> {
    return this.shareService.createShare(shareDto);
  }

  @Get()
  async getAllShares(): Promise<Share[]> {
    return this.shareService.getAllShares();
  }

  @Get(':symbol')
  async getShareBySymbol(
    @Param('symbol') symbol: string,
  ): Promise<Share & { priceHistory: any[] }> {
    return this.shareService.getShareBySymbol(symbol);
  }

  @Put(':symbol/price')
  async updateSharePrice(
    @Param('symbol') symbol: string,
    @Body('price') price: number,
  ): Promise<Share> {
    return this.shareService.updateSharePrice(symbol, price);
  }

  @Delete(':symbol')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivateShare(@Param('symbol') symbol: string): Promise<void> {
    return this.shareService.deactivateShare(symbol);
  }
}
