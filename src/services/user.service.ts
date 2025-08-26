import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Portfolio } from '../entities/portfolio.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Portfolio)
    private portfolioRepository: Repository<Portfolio>,
  ) {}

  async getAllUsers(): Promise<User[]> {
    return await this.userRepository.find({
      where: { isActive: true },
      relations: ['portfolios'],
      order: { createdAt: 'DESC' },
    });
  }

  async getUserById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id, isActive: true },
      relations: ['portfolios'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  private async getUserByIdSimple(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id, isActive: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async depositToUser(id: string, amount: number): Promise<User> {
    if (amount <= 0) {
      throw new BadRequestException('Deposit amount must be positive');
    }

    const user = await this.getUserByIdSimple(id);
    const currentBalance = Number(user.balance ?? 0);
    const numericAmount = Number(amount);

    if (isNaN(currentBalance)) {
      throw new BadRequestException('Invalid current balance value');
    }

    if (isNaN(numericAmount)) {
      throw new BadRequestException('Invalid amount value');
    }

    const newBalance = Math.round((currentBalance + numericAmount) * 100) / 100;

    if (isNaN(newBalance)) {
      throw new BadRequestException('Calculation resulted in invalid value');
    }

    user.balance = newBalance.toFixed(2);
    return this.userRepository.save(user);
  }

  async withdrawFromUser(id: string, amount: number): Promise<User> {
    if (amount <= 0) {
      throw new BadRequestException('Withdrawal amount must be positive');
    }

    const user = await this.getUserByIdSimple(id);
    const currentBalance = Number(user.balance ?? 0);
    const numericAmount = Number(amount);

    if (isNaN(numericAmount)) {
      throw new BadRequestException('Invalid amount value');
    }

    if (currentBalance < numericAmount) {
      throw new BadRequestException(
        `Insufficient balance. Available: ${currentBalance}, Requested: ${numericAmount}`,
      );
    }

    user.balance = (
      Math.round((currentBalance - numericAmount) * 100) / 100
    ).toFixed(2);
    return this.userRepository.save(user);
  }

  async transferToPortfolio(
    userId: string,
    portfolioId: string,
    amount: number,
  ): Promise<{ user: User; portfolio: Portfolio }> {
    if (amount <= 0) {
      throw new BadRequestException('Transfer amount must be positive');
    }

    // Get user and validate balance
    const user = await this.getUserByIdSimple(userId);
    const userBalance = Number(user.balance);

    if (userBalance < amount) {
      throw new BadRequestException(
        `Insufficient user balance. Available: ${userBalance}, Requested: ${amount}`,
      );
    }

    // Get portfolio and validate ownership
    const portfolio = await this.portfolioRepository.findOne({
      where: { id: portfolioId, isActive: true },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    if (portfolio.userId !== userId) {
      throw new BadRequestException('Portfolio does not belong to this user');
    }

    // Perform transfer with precision handling
    user.balance = (Math.round((userBalance - amount) * 100) / 100).toFixed(2);
    portfolio.balance = (
      Math.round((Number(portfolio.balance) + amount) * 100) / 100
    ).toFixed(2);

    // Save both entities
    const savedUser = await this.userRepository.save(user);
    const savedPortfolio = await this.portfolioRepository.save(portfolio);

    return { user: savedUser, portfolio: savedPortfolio };
  }

  async transferFromPortfolio(
    userId: string,
    portfolioId: string,
    amount: number,
  ): Promise<{ user: User; portfolio: Portfolio }> {
    if (amount <= 0) {
      throw new BadRequestException('Transfer amount must be positive');
    }

    // Get user
    const user = await this.getUserByIdSimple(userId);

    // Get portfolio and validate ownership
    const portfolio = await this.portfolioRepository.findOne({
      where: { id: portfolioId, isActive: true },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    if (portfolio.userId !== userId) {
      throw new BadRequestException('Portfolio does not belong to this user');
    }

    const portfolioBalance = Number(portfolio.balance);
    if (portfolioBalance < amount) {
      throw new BadRequestException(
        `Insufficient portfolio balance. Available: ${portfolioBalance}, Requested: ${amount}`,
      );
    }

    // Perform transfer with precision handling
    user.balance = (
      Math.round((Number(user.balance) + amount) * 100) / 100
    ).toFixed(2);
    portfolio.balance = (
      Math.round((portfolioBalance - amount) * 100) / 100
    ).toFixed(2);

    // Save both entities
    const savedUser = await this.userRepository.save(user);
    const savedPortfolio = await this.portfolioRepository.save(portfolio);

    return { user: savedUser, portfolio: savedPortfolio };
  }
}
