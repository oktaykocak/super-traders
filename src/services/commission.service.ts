import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserTier } from '../entities/user.entity';
import { Portfolio } from '../entities/portfolio.entity';
import { Transaction, TransactionType } from '../entities/transaction.entity';
import { Share } from '../entities/share.entity';

export interface PortfolioHolding {
  shareId: string;
  symbol: string;
  name: string;
  currentPrice: string;
  quantity: number;
  totalBought: number;
  totalSold: number;
}

@Injectable()
export class CommissionService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Portfolio)
    private portfolioRepository: Repository<Portfolio>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Share)
    private shareRepository: Repository<Share>,
  ) {}

  getCommissionRate(
    userTier: UserTier,
    transactionType: TransactionType,
  ): number {
    const rates = {
      [UserTier.VIP]: { BUY: 0.0, SELL: 0.0 }, // %0
      [UserTier.PREMIUM]: { BUY: 0.005, SELL: 0.005 }, // %0.5
      [UserTier.BASIC]: { BUY: 0.01, SELL: 0.01 }, // %1
    };

    return rates[userTier][transactionType];
  }

  calculateCommission(amount: number, rate: number): number {
    return Math.round(amount * rate * 100) / 100;
  }

  async updateUserTier(userId: string): Promise<UserTier> {
    const totalAssetValue = await this.calculateTotalAssetValue(userId);

    let newTier: UserTier;
    if (totalAssetValue >= 1000000) {
      newTier = UserTier.VIP;
    } else if (totalAssetValue >= 100000) {
      newTier = UserTier.PREMIUM;
    } else {
      newTier = UserTier.BASIC;
    }

    await this.userRepository.update(userId, {
      tier: newTier,
      totalAssetValue: totalAssetValue.toFixed(2),
      lastTierUpdate: new Date(),
    });

    return newTier;
  }

  async calculateTotalAssetValue(userId: string): Promise<number> {
    const portfolios = await this.portfolioRepository.find({
      where: { userId, isActive: true },
      relations: ['transactions', 'transactions.share'],
    });

    let totalValue = 0;

    for (const portfolio of portfolios) {
      // Nakit bakiye
      totalValue += Number(portfolio.balance);

      // Hisse değerleri
      const holdings = await this.calculatePortfolioHoldings(portfolio);
      for (const holding of holdings) {
        const holdingQuantity = Number(holding.quantity ?? 0);
        const holdingPrice = Number(holding.currentPrice ?? '0');
        totalValue += holdingQuantity * holdingPrice;
      }
    }

    return totalValue;
  }

  async calculatePortfolioHoldings(
    portfolio: Portfolio,
  ): Promise<PortfolioHolding[]> {
    const transactions = await this.transactionRepository.find({
      where: { portfolioId: portfolio.id },
      relations: ['share'],
    });

    const holdings = new Map<string, PortfolioHolding>();

    for (const transaction of transactions) {
      const shareId = transaction.shareId;
      const share = transaction.share;

      if (!holdings.has(shareId)) {
        holdings.set(shareId, {
          shareId,
          symbol: share.symbol,
          name: share.name,
          currentPrice: share.currentPrice,
          quantity: 0,
          totalBought: 0,
          totalSold: 0,
        });
      }

      const holding = holdings.get(shareId)!;

      if (transaction.type === TransactionType.BUY) {
        holding.totalBought += transaction.quantity;
        holding.quantity += transaction.quantity;
      } else if (transaction.type === TransactionType.SELL) {
        holding.totalSold += transaction.quantity;
        holding.quantity -= transaction.quantity;
      }
    }

    // Filter out holdings with zero quantity
    return Array.from(holdings.values()).filter(
      (holding) => holding.quantity > 0,
    );
  }

  async getUserTier(userId: string): Promise<UserTier> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if tier needs update (older than 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    if (!user.lastTierUpdate || user.lastTierUpdate < oneHourAgo) {
      return this.updateUserTier(userId);
    }

    return user.tier;
  }
}
