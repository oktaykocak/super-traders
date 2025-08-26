import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PortfolioService } from '../services/portfolio.service';
import { PortfolioDto } from '../dto/trading.dto';
import { Portfolio } from '../entities';

@Controller('api/portfolios')
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get()
  async getAllPortfolios(): Promise<Portfolio[]> {
    return this.portfolioService.getAllPortfolios();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createPortfolio(
    @Body(ValidationPipe) portfolioDto: PortfolioDto,
  ): Promise<Portfolio> {
    return this.portfolioService.createPortfolio(portfolioDto);
  }

  @Get(':id')
  async getPortfolioById(
    @Param('id') id: string,
  ): Promise<Portfolio & { holdings: any[] }> {
    return this.portfolioService.getPortfolioById(id);
  }

  @Get('user/:userId')
  async getPortfoliosByUserId(
    @Param('userId') userId: string,
  ): Promise<Portfolio[]> {
    return this.portfolioService.getPortfoliosByUserId(userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivatePortfolio(@Param('id') id: string): Promise<void> {
    return this.portfolioService.deactivatePortfolio(id);
  }
}
