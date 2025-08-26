import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SharePriceHistory } from '../entities/share-price-history.entity';
import { Share } from '../entities/share.entity';

@Injectable()
export class SharePriceHistoryService {
  constructor(
    @InjectRepository(SharePriceHistory)
    private sharePriceHistoryRepository: Repository<SharePriceHistory>,
    @InjectRepository(Share)
    private shareRepository: Repository<Share>,
  ) {}

  async recordPrice(
    shareId: string,
    price: number,
    source: string = 'TRANSACTION',
  ): Promise<SharePriceHistory> {
    const priceHistory = this.sharePriceHistoryRepository.create({
      shareId,
      price: parseFloat(price.toString()).toFixed(2),
      source,
    });

    const savedHistory =
      await this.sharePriceHistoryRepository.save(priceHistory);

    // Update share's current price
    await this.shareRepository.update(shareId, {
      currentPrice: parseFloat(price.toString()).toFixed(2),
    });

    return savedHistory;
  }

  async getLatestPrice(shareId: string): Promise<SharePriceHistory | null> {
    return this.sharePriceHistoryRepository.findOne({
      where: { shareId },
      order: { createdAt: 'DESC' },
    });
  }

  async getPriceHistory(
    shareId: string,
    limit: number = 100,
  ): Promise<SharePriceHistory[]> {
    return this.sharePriceHistoryRepository.find({
      where: { shareId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getCurrentPrice(shareId: string): Promise<number> {
    const share = await this.shareRepository.findOne({
      where: { id: shareId },
    });

    if (!share) {
      throw new Error('Share not found');
    }

    return Number(share.currentPrice);
  }

  async updateCurrentPrices(): Promise<void> {
    // Get latest prices for all shares from price history
    const shares = await this.shareRepository.find();

    for (const share of shares) {
      const latestPrice = await this.getLatestPrice(share.id);
      if (latestPrice) {
        await this.shareRepository.update(share.id, {
          currentPrice: latestPrice.price,
        });
      }
    }
  }
}
