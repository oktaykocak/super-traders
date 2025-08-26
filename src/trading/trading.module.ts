import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  User,
  Share,
  Portfolio,
  Transaction,
  Order,
  PortfolioHolding,
  SharePriceHistory,
} from '../entities';

import { ShareService } from '../services/share.service';
import { PortfolioService } from '../services/portfolio.service';
import { SeedService } from '../services/seed.service';
import { CommissionService } from '../services/commission.service';
import { OrderBookService } from '../services/orderbook.service';
import { UserService } from '../services/user.service';
import { SharePriceHistoryService } from '../services/share-price-history.service';
import { ShareController } from '../controllers/share.controller';
import { PortfolioController } from '../controllers/portfolio.controller';
import { UserController } from '../controllers/user.controller';
import { OrderController } from '../controllers/order.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Share,
      Portfolio,
      Transaction,
      Order,
      PortfolioHolding,
      SharePriceHistory,
    ]),
  ],
  controllers: [
    ShareController,
    PortfolioController,
    UserController,
    OrderController,
  ],
  providers: [
    ShareService,
    PortfolioService,
    SeedService,
    CommissionService,
    OrderBookService,
    UserService,
    SharePriceHistoryService,
  ],
  exports: [
    ShareService,
    PortfolioService,
    SeedService,
    CommissionService,
    OrderBookService,
    UserService,
  ],
})
export class TradingModule {}
