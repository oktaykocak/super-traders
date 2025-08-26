import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  User,
  UserTier,
  Share,
  Portfolio,
  PortfolioHolding,
  Transaction,
  TransactionType,
} from '../entities';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Share)
    private shareRepository: Repository<Share>,
    @InjectRepository(Portfolio)
    private portfolioRepository: Repository<Portfolio>,
    @InjectRepository(PortfolioHolding)
    private portfolioHoldingRepository: Repository<PortfolioHolding>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
  ) {}

  async seedDatabase(forceReset: boolean = false): Promise<void> {
    this.logger.log('Starting database seeding...');

    // Check if data already exists
    const userCount = await this.userRepository.count();
    if (userCount > 0 && !forceReset) {
      this.logger.log('Database already seeded, skipping...');
      return;
    }

    // Clear existing data if force reset
    if (forceReset) {
      await this.clearDatabase();
      this.logger.log('Database cleared for fresh seeding');
    }

    // Create shares first
    const shares = await this.createShares();
    this.logger.log(`Created ${shares.length} shares`);

    // Create users
    const users = await this.createUsers();
    this.logger.log(`Created ${users.length} users`);

    // Create portfolios for each user
    const portfolios = await this.createPortfolios(users);
    this.logger.log(`Created ${portfolios.length} portfolios`);

    // Create sample transactions
    await this.createSampleTransactions(portfolios, shares);
    this.logger.log('Created sample transactions');

    // Create portfolio holdings from transactions
    await this.createPortfolioHoldings(portfolios);
    this.logger.log('Created portfolio holdings');

    this.logger.log('Database seeding completed successfully!');
  }

  private async clearDatabase(): Promise<void> {
    this.logger.log('Clearing database...');

    // Use TRUNCATE to clear all data and reset sequences
    try {
      await this.transactionRepository.query(
        'TRUNCATE TABLE transactions CASCADE',
      );
      this.logger.log('Cleared transactions');
    } catch (error) {
      this.logger.warn(
        'Failed to clear transactions:',
        (error as Error).message,
      );
    }

    // Clear orders if exists
    try {
      await this.transactionRepository.query('TRUNCATE TABLE orders CASCADE');
      this.logger.log('Cleared orders');
    } catch (error) {
      this.logger.warn('Failed to clear orders:', (error as Error).message);
    }

    // Clear portfolio_holdings if exists
    try {
      await this.transactionRepository.query(
        'TRUNCATE TABLE portfolio_holdings CASCADE',
      );
      this.logger.log('Cleared portfolio holdings');
    } catch (error) {
      this.logger.warn(
        'Failed to clear portfolio holdings:',
        (error as Error).message,
      );
    }

    try {
      await this.portfolioRepository.query('TRUNCATE TABLE portfolios CASCADE');
      this.logger.log('Cleared portfolios');
    } catch (error) {
      this.logger.warn('Failed to clear portfolios:', (error as Error).message);
    }

    try {
      await this.shareRepository.query('TRUNCATE TABLE shares CASCADE');
      this.logger.log('Cleared shares');
    } catch (error) {
      this.logger.warn('Failed to clear shares:', (error as Error).message);
    }

    try {
      await this.userRepository.query('TRUNCATE TABLE users CASCADE');
      this.logger.log('Cleared users');
    } catch (error) {
      this.logger.warn('Failed to clear users:', (error as Error).message);
    }
  }

  private async createShares(): Promise<Share[]> {
    const shareData = [
      {
        symbol: 'APL',
        name: 'Apple Inc.',
        currentPrice: '175.25',
        description: 'Technology company',
      },
      {
        symbol: 'GOG',
        name: 'Google LLC',
        currentPrice: '142.80',
        description: 'Search and cloud services',
      },
      {
        symbol: 'MSF',
        name: 'Microsoft Corp.',
        currentPrice: '378.90',
        description: 'Software and cloud computing',
      },
      {
        symbol: 'TSL',
        name: 'Tesla Inc.',
        currentPrice: '248.50',
        description: 'Electric vehicles and energy',
      },
      {
        symbol: 'AMZ',
        name: 'Amazon.com Inc.',
        currentPrice: '156.75',
        description: 'E-commerce and cloud services',
      },
      {
        symbol: 'NVD',
        name: 'NVIDIA Corp.',
        currentPrice: '875.30',
        description: 'Graphics and AI processors',
      },
      {
        symbol: 'MTA',
        name: 'Meta Platforms',
        currentPrice: '485.20',
        description: 'Social media and VR',
      },
      {
        symbol: 'NTF',
        name: 'Netflix Inc.',
        currentPrice: '425.60',
        description: 'Streaming entertainment',
      },
    ];

    const shares = this.shareRepository.create(shareData);
    return this.shareRepository.save(shares);
  }

  private async createUsers(): Promise<User[]> {
    const userData = [
      {
        email: 'john.doe@example.com',
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
        tier: UserTier.BASIC,
        totalAssetValue: '0.00',
      },
      {
        email: 'jane.smith@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        username: 'janesmith',
        tier: UserTier.BASIC,
        totalAssetValue: '0.00',
      },
      {
        email: 'bob.johnson@example.com',
        firstName: 'Bob',
        lastName: 'Johnson',
        username: 'bobjohnson',
        tier: UserTier.BASIC,
        totalAssetValue: '0.00',
      },
      {
        email: 'alice.brown@example.com',
        firstName: 'Alice',
        lastName: 'Brown',
        username: 'alicebrown',
        tier: UserTier.BASIC,
        totalAssetValue: '0.00',
      },
      {
        email: 'charlie.wilson@example.com',
        firstName: 'Charlie',
        lastName: 'Wilson',
        username: 'charliewilson',
        tier: UserTier.BASIC,
        totalAssetValue: '0.00',
      },
    ];

    const users = this.userRepository.create(userData);
    return this.userRepository.save(users);
  }

  private async createPortfolios(users: User[]): Promise<Portfolio[]> {
    const portfolios: Portfolio[] = [];

    for (const user of users) {
      // Random balance between 0 and 10,000
      const randomBalance = Math.floor(Math.random() * 10000);
      const portfolio = this.portfolioRepository.create({
        name: `${user.firstName}'s Portfolio`,
        balance: randomBalance.toFixed(2),
        userId: user.id,
      });
      portfolios.push(portfolio);
    }

    return this.portfolioRepository.save(portfolios);
  }

  private async createSampleTransactions(
    portfolios: Portfolio[],
    shares: Share[],
  ): Promise<void> {
    const transactions: Transaction[] = [];

    // Create sample transactions for each portfolio
    for (let i = 0; i < portfolios.length; i++) {
      const portfolio = portfolios[i];
      const selectedShares = shares.slice(0, 3 + (i % 3)); // Each user trades different shares

      for (const share of selectedShares) {
        // Create a BUY transaction
        const buyQuantity = 10 + i * 5; // Different quantities for variety
        const buyPrice =
          Number(share.currentPrice) * (0.95 + Math.random() * 0.1); // Slight price variation
        const buyTotalAmount = Math.round(buyQuantity * buyPrice * 100) / 100;
        const buyCommissionAmount =
          Math.round(buyTotalAmount * 0.01 * 100) / 100;
        const buyNetAmount =
          Math.round((buyTotalAmount + buyCommissionAmount) * 100) / 100;

        const buyTransaction = this.transactionRepository.create({
          type: TransactionType.BUY,
          quantity: buyQuantity,
          price: (Math.round(buyPrice * 100) / 100).toFixed(2),
          totalAmount: buyTotalAmount.toFixed(2),
          commissionRate: 0.01, // %1 for BASIC users
          commissionAmount: buyCommissionAmount.toFixed(2),
          netAmount: buyNetAmount.toFixed(2),
          portfolioId: portfolio.id,
          shareId: share.id,
        });
        transactions.push(buyTransaction);

        // Create a SELL transaction for some shares (not all)
        if (i % 2 === 0 && buyQuantity > 5) {
          const sellQuantity = Math.floor(buyQuantity / 2);
          const sellPrice =
            Number(share.currentPrice) * (1.05 + Math.random() * 0.1); // Slight profit
          const sellTotalAmount =
            Math.round(sellQuantity * sellPrice * 100) / 100;
          const sellCommissionAmount =
            Math.round(sellTotalAmount * 0.01 * 100) / 100;
          const sellNetAmount =
            Math.round((sellTotalAmount - sellCommissionAmount) * 100) / 100;

          const sellTransaction = this.transactionRepository.create({
            type: TransactionType.SELL,
            quantity: sellQuantity,
            price: (Math.round(sellPrice * 100) / 100).toFixed(2),
            totalAmount: sellTotalAmount.toFixed(2),
            commissionRate: 0.01, // %1 for BASIC users
            commissionAmount: sellCommissionAmount.toFixed(2),
            netAmount: sellNetAmount.toFixed(2),
            portfolioId: portfolio.id,
            shareId: share.id,
          });
          transactions.push(sellTransaction);
        }
      }
    }

    await this.transactionRepository.save(transactions);

    // Calculate totalAssetValue for each user based on portfolio holdings
    await this.calculateAndUpdateTotalAssetValues(portfolios, shares);
  }

  private async createPortfolioHoldings(
    portfolios: Portfolio[],
  ): Promise<void> {
    const holdings: PortfolioHolding[] = [];

    for (const portfolio of portfolios) {
      // Get all transactions for this portfolio
      const transactions = await this.transactionRepository.find({
        where: { portfolioId: portfolio.id },
      });

      // Group transactions by share
      const shareTransactions = new Map<string, Transaction[]>();
      for (const transaction of transactions) {
        const shareId = transaction.shareId;
        if (!shareTransactions.has(shareId)) {
          shareTransactions.set(shareId, []);
        }
        shareTransactions.get(shareId)!.push(transaction);
      }

      // Create portfolio holdings for each share
      for (const [shareId, txns] of shareTransactions) {
        let totalBought = 0;
        let totalSold = 0;
        let totalBoughtAmount = 0;

        for (const txn of txns) {
          if (txn.type === TransactionType.BUY) {
            totalBought += txn.quantity;
            totalBoughtAmount += parseFloat(txn.totalAmount);
          } else {
            totalSold += txn.quantity;
          }
        }

        const quantity = totalBought - totalSold;
        if (quantity > 0) {
          const averageCost = totalBoughtAmount / totalBought;
          const totalCost = quantity * averageCost;

          const holding = this.portfolioHoldingRepository.create({
            portfolioId: portfolio.id,
            shareId: shareId,
            quantity: quantity,
            totalBought: totalBought,
            totalSold: totalSold,
            averageCost: parseFloat(averageCost.toFixed(2)),
            totalCost: parseFloat(totalCost.toFixed(2)),
            reservedQuantity: 0,
          });
          holdings.push(holding);
        }
      }
    }

    if (holdings.length > 0) {
      await this.portfolioHoldingRepository.save(holdings);
    }
  }

  private async calculateAndUpdateTotalAssetValues(
    portfolios: Portfolio[],
    shares: Share[],
  ): Promise<void> {
    for (const portfolio of portfolios) {
      // Get all transactions for this portfolio
      const transactions = await this.transactionRepository.find({
        where: { portfolioId: portfolio.id },
      });

      // Calculate holdings (net shares owned)
      const holdings = new Map<string, number>();
      for (const transaction of transactions) {
        const currentHolding = holdings.get(transaction.shareId) || 0;
        if (transaction.type === TransactionType.BUY) {
          holdings.set(
            transaction.shareId,
            currentHolding + transaction.quantity,
          );
        } else {
          holdings.set(
            transaction.shareId,
            currentHolding - transaction.quantity,
          );
        }
      }

      // Calculate total asset value
      let totalAssetValue = Number(portfolio.balance); // Start with cash balance
      for (const [shareId, quantity] of holdings) {
        const share = shares.find((s) => s.id === shareId);
        if (share && quantity > 0) {
          totalAssetValue += quantity * Number(share.currentPrice);
        }
      }

      // Update user's totalAssetValue
      await this.userRepository.update(portfolio.userId, {
        totalAssetValue: totalAssetValue.toFixed(2),
      });
    }
  }
}
