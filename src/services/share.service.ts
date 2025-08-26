import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Share } from '../entities';
import { ShareDto } from '../dto/trading.dto';
import { SharePriceHistoryService } from './share-price-history.service';

@Injectable()
export class ShareService {
  constructor(
    @InjectRepository(Share)
    private shareRepository: Repository<Share>,
    private sharePriceHistoryService: SharePriceHistoryService,
  ) {}

  async createShare(shareDto: ShareDto): Promise<Share> {
    // Check if share with symbol already exists
    const existingShare = await this.shareRepository.findOne({
      where: { symbol: shareDto.symbol },
    });

    if (existingShare) {
      throw new ConflictException(
        `Share with symbol ${shareDto.symbol} already exists`,
      );
    }

    const share = this.shareRepository.create({
      ...shareDto,
      currentPrice: shareDto.currentPrice, // Already string from DTO
    });

    return this.shareRepository.save(share);
  }

  async getAllShares(): Promise<Share[]> {
    return this.shareRepository.find({
      where: { isActive: true },
      order: { symbol: 'ASC' },
    });
  }

  async getShareBySymbol(
    symbol: string,
  ): Promise<Share & { priceHistory: any[] }> {
    const share = await this.shareRepository.findOne({
      where: { symbol: symbol.toUpperCase(), isActive: true },
    });

    if (!share) {
      throw new NotFoundException(`Share with symbol ${symbol} not found`);
    }

    // Get price history for this share
    const priceHistory = await this.sharePriceHistoryService.getPriceHistory(
      share.id,
      50,
    );

    return { ...share, priceHistory };
  }

  async updateSharePrice(symbol: string, newPrice: number): Promise<Share> {
    const share = await this.getShareBySymbol(symbol);

    share.currentPrice = (Math.round(newPrice * 100) / 100).toFixed(2); // Ensure 2 decimal places

    return this.shareRepository.save(share);
  }

  async deactivateShare(symbol: string): Promise<void> {
    const share = await this.getShareBySymbol(symbol);

    share.isActive = false;
    await this.shareRepository.save(share);
  }
}
