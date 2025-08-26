import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Portfolio, User } from '../entities';
import { PortfolioDto } from '../dto/trading.dto';
import { CommissionService } from './commission.service';

@Injectable()
export class PortfolioService {
  constructor(
    @InjectRepository(Portfolio)
    private portfolioRepository: Repository<Portfolio>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private commissionService: CommissionService,
  ) {}

  async getAllPortfolios(): Promise<Portfolio[]> {
    return this.portfolioRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async createPortfolio(portfolioDto: PortfolioDto): Promise<Portfolio> {
    // Validate user exists
    const user = await this.userRepository.findOne({
      where: { id: portfolioDto.userId, isActive: true },
    });

    if (!user) {
      throw new NotFoundException('User not found or inactive');
    }

    // Check if portfolio with same name exists for this user
    const existingPortfolio = await this.portfolioRepository.findOne({
      where: {
        name: portfolioDto.name,
        userId: portfolioDto.userId,
        isActive: true,
      },
    });

    if (existingPortfolio) {
      throw new ConflictException(
        `Portfolio with name ${portfolioDto.name} already exists for this user`,
      );
    }

    const portfolio = this.portfolioRepository.create(portfolioDto);
    return this.portfolioRepository.save(portfolio);
  }

  async getPortfolioById(id: string): Promise<Portfolio & { holdings: any[] }> {
    const portfolio = await this.portfolioRepository.findOne({
      where: { id, isActive: true },
      relations: ['user'],
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    // Calculate holdings using CommissionService
    const holdings =
      await this.commissionService.calculatePortfolioHoldings(portfolio);

    return { ...portfolio, holdings: holdings as any[] };
  }

  async getPortfoliosByUserId(userId: string): Promise<Portfolio[]> {
    return this.portfolioRepository.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async updatePortfolioBalance(
    id: string,
    newBalance: number,
  ): Promise<Portfolio> {
    const portfolio = await this.getPortfolioById(id);

    portfolio.balance = (Math.round(newBalance * 100) / 100).toFixed(2); // Ensure 2 decimal places

    return this.portfolioRepository.save(portfolio);
  }

  async deactivatePortfolio(id: string): Promise<void> {
    const portfolio = await this.getPortfolioById(id);

    portfolio.isActive = false;
    await this.portfolioRepository.save(portfolio);
  }
}
