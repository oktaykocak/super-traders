/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transactional } from 'typeorm-transactional';
import {
  Order,
  OrderType,
  OrderStatus,
  Transaction,
  TransactionType,
  Portfolio,
  Share,
  PortfolioHolding,
} from '../entities';
import { CommissionService } from './commission.service';
import { SharePriceHistoryService } from './share-price-history.service';
import { OrderWithDetails } from '../interfaces/order.interface';

interface MatchResult {
  transactions: Transaction[];
  updatedOrders: Order[];
}

@Injectable()
export class OrderBookService {
  private readonly logger = new Logger(OrderBookService.name);

  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Portfolio)
    private portfolioRepository: Repository<Portfolio>,
    @InjectRepository(Share)
    private shareRepository: Repository<Share>,
    @InjectRepository(PortfolioHolding)
    private portfolioHoldingRepository: Repository<PortfolioHolding>,
    private commissionService: CommissionService,
    private sharePriceHistoryService: SharePriceHistoryService,
    private dataSource: DataSource,
  ) {}

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Transactional()
  async placeOrder(
    portfolioId: string,
    shareId: string,
    type: OrderType,
    quantity: number,
    price: number,
  ): Promise<{ order: Order; matchResult: MatchResult }> {
    // Validate portfolio and share
    const portfolio = await this.portfolioRepository.findOne({
      where: { id: portfolioId, isActive: true },
    });
    if (!portfolio) {
      throw new Error('Portfolio not found or inactive');
    }

    const share = await this.shareRepository.findOne({
      where: { id: shareId, isActive: true },
    });
    if (!share) {
      throw new Error('Share not found or inactive');
    }

    // Validate order requirements based on type
    if (type === OrderType.BUY) {
      // For BUY orders, check if portfolio has sufficient balance
      const totalCost = quantity * price;

      // Get user tier and calculate commission
      const userTier = await this.commissionService.getUserTier(
        portfolio.userId,
      );
      const commissionRate = this.commissionService.getCommissionRate(
        userTier,
        TransactionType.BUY,
      );
      const commissionAmount = this.commissionService.calculateCommission(
        totalCost,
        commissionRate,
      );
      const netAmount = totalCost + commissionAmount;

      const portfolioBalance = Number(portfolio.balance);
      if (portfolioBalance < netAmount) {
        throw new Error(
          `Insufficient balance. Required: ${netAmount.toFixed(2)}, Available: ${portfolioBalance.toFixed(2)}`,
        );
      }
    } else if (type === OrderType.SELL) {
      // For SELL orders, check if portfolio has sufficient shares using PortfolioHolding
      const holding = await this.portfolioHoldingRepository.findOne({
        where: { portfolioId, shareId },
      });

      if (!holding || !holding.canSell(quantity)) {
        const availableQuantity = holding ? holding.availableQuantity : 0;
        throw new BadRequestException(
          `Insufficient available shares. Required: ${quantity}, Available: ${availableQuantity} (${holding?.reservedQuantity || 0} reserved)`,
        );
      }

      // Reserve shares for this pending order
      holding.reserveShares(quantity);
      await this.portfolioHoldingRepository.save(holding);
    }

    // Create new order
    const newOrder = this.orderRepository.create({
      type,
      quantity,
      price,
      portfolioId,
      shareId,
      status: OrderStatus.PENDING,
      filledQuantity: 0,
    });

    const savedOrder = await this.orderRepository.save(newOrder);
    this.logger.log(
      `New ${type} order placed: ${quantity} shares at ${price} for ${share.symbol}`,
    );

    // Try to match with existing orders
    const matchResult = await this.matchOrder(savedOrder, share);

    return { order: savedOrder, matchResult };
  }

  private async matchOrder(
    newOrder: Order,
    share: Share,
  ): Promise<MatchResult> {
    const transactions: Transaction[] = [];
    const updatedOrders: Order[] = [];

    // Get opposite orders from order book
    const oppositeType =
      newOrder.type === OrderType.BUY ? OrderType.SELL : OrderType.BUY;
    const oppositeOrders = await this.getMatchingOrders(
      share.id,
      oppositeType,
      newOrder.price,
    );

    let remainingQuantity = newOrder.quantity;

    for (const oppositeOrder of oppositeOrders) {
      if (remainingQuantity <= 0) break;

      const matchQuantity = Math.min(
        remainingQuantity,
        oppositeOrder.remainingQuantity,
      );

      // Determine execution price based on matching rules
      const executionPrice = oppositeOrder.price; // Price of the order that was waiting

      this.logger.log(
        `Matching ${matchQuantity} shares at ${executionPrice} between orders ${newOrder.id} and ${oppositeOrder.id}`,
      );

      // Create transaction for both sides
      const buyOrder =
        newOrder.type === OrderType.BUY ? newOrder : oppositeOrder;
      const sellOrder =
        newOrder.type === OrderType.SELL ? newOrder : oppositeOrder;

      const transaction = await this.createTransaction(
        buyOrder,
        sellOrder,
        matchQuantity,
        executionPrice,
        share,
      );

      transactions.push(transaction);

      // Update order quantities
      newOrder.filledQuantity += matchQuantity;
      oppositeOrder.filledQuantity += matchQuantity;

      // Update order statuses
      if (newOrder.filledQuantity >= newOrder.quantity) {
        newOrder.status = OrderStatus.FILLED;
      } else if (newOrder.filledQuantity > 0) {
        newOrder.status = OrderStatus.PARTIAL;
      }

      if (oppositeOrder.filledQuantity >= oppositeOrder.quantity) {
        oppositeOrder.status = OrderStatus.FILLED;
      } else if (oppositeOrder.filledQuantity > 0) {
        oppositeOrder.status = OrderStatus.PARTIAL;
      }

      updatedOrders.push(oppositeOrder);
      remainingQuantity -= matchQuantity;
    }

    // Update new order status
    if (newOrder.filledQuantity >= newOrder.quantity) {
      newOrder.status = OrderStatus.FILLED;
    } else if (newOrder.filledQuantity > 0) {
      newOrder.status = OrderStatus.PARTIAL;
    }

    updatedOrders.push(newOrder);

    // Save all updated orders
    await this.orderRepository.save(updatedOrders);

    return { transactions, updatedOrders };
  }

  private async getMatchingOrders(
    shareId: string,
    orderType: OrderType,
    limitPrice: number,
  ): Promise<Order[]> {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .where('order.shareId = :shareId', { shareId })
      .andWhere('order.type = :orderType', { orderType })
      .andWhere('order.status IN (:...statuses)', {
        statuses: [OrderStatus.PENDING, OrderStatus.PARTIAL],
      })
      .andWhere('order.filledQuantity < order.quantity');

    // Price matching logic
    if (orderType === OrderType.BUY) {
      // For incoming SELL order, match with BUY orders at >= limitPrice
      queryBuilder.andWhere('order.price >= :limitPrice', { limitPrice });
      queryBuilder.orderBy('order.price', 'DESC'); // Highest price first
    } else {
      // For incoming BUY order, match with SELL orders at <= limitPrice
      queryBuilder.andWhere('order.price <= :limitPrice', { limitPrice });
      queryBuilder.orderBy('order.price', 'ASC'); // Lowest price first
    }

    // Secondary sort by time (FIFO)
    queryBuilder.addOrderBy('order.createdAt', 'ASC');

    return queryBuilder.getMany();
  }

  private async createTransaction(
    buyOrder: Order,
    sellOrder: Order,
    quantity: number,
    price: number,
    share: Share,
  ): Promise<Transaction> {
    const grossAmount = quantity * price;

    // Get buyer's portfolio for commission calculation
    const buyerPortfolio = await this.portfolioRepository.findOne({
      where: { id: buyOrder.portfolioId },
    });
    const sellerPortfolio = await this.portfolioRepository.findOne({
      where: { id: sellOrder.portfolioId },
    });

    if (!buyerPortfolio || !sellerPortfolio) {
      throw new Error('Portfolio not found');
    }

    // Calculate commissions for both sides
    const buyerTier = await this.commissionService.getUserTier(
      buyerPortfolio.userId,
    );
    const sellerTier = await this.commissionService.getUserTier(
      sellerPortfolio.userId,
    );

    const buyCommissionRate = this.commissionService.getCommissionRate(
      buyerTier,
      TransactionType.BUY,
    );
    const sellCommissionRate = this.commissionService.getCommissionRate(
      sellerTier,
      TransactionType.SELL,
    );

    const buyCommissionAmount = this.commissionService.calculateCommission(
      grossAmount,
      buyCommissionRate,
    );
    const sellCommissionAmount = this.commissionService.calculateCommission(
      grossAmount,
      sellCommissionRate,
    );

    // Create buy transaction
    const buyNetAmount = grossAmount + buyCommissionAmount;
    const buyTransaction = this.transactionRepository.create({
      type: TransactionType.BUY,
      quantity,
      price: parseFloat(price.toString()).toFixed(2),
      totalAmount: grossAmount.toFixed(2),
      commissionRate: buyCommissionRate,
      commissionAmount: buyCommissionAmount.toFixed(2),
      netAmount: buyNetAmount.toFixed(2),
      portfolioId: buyOrder.portfolioId,
      shareId: share.id,
    });

    // Create sell transaction
    const sellNetAmount = grossAmount - sellCommissionAmount;
    const sellTransaction = this.transactionRepository.create({
      type: TransactionType.SELL,
      quantity,
      price: parseFloat(price.toString()).toFixed(2),
      totalAmount: grossAmount.toFixed(2),
      commissionRate: sellCommissionRate,
      commissionAmount: sellCommissionAmount.toFixed(2),
      netAmount: sellNetAmount.toFixed(2),
      portfolioId: sellOrder.portfolioId,
      shareId: share.id,
    });

    // Save transactions
    await this.transactionRepository.save([buyTransaction, sellTransaction]);

    // Record price in history
    await this.sharePriceHistoryService.recordPrice(
      share.id,
      price,
      'TRANSACTION',
    );

    // Update portfolio balances
    const buyerBalance = Number(buyerPortfolio.balance);
    const sellerBalance = Number(sellerPortfolio.balance);
    buyerPortfolio.balance = (buyerBalance - buyNetAmount).toFixed(2);
    sellerPortfolio.balance = (sellerBalance + sellNetAmount).toFixed(2);

    await this.portfolioRepository.save([buyerPortfolio, sellerPortfolio]);

    this.logger.log(
      `Transaction executed: ${quantity} ${share.symbol} at ${price} - Buyer: ${buyOrder.portfolioId}, Seller: ${sellOrder.portfolioId}`,
    );

    return buyTransaction; // Return one of the transactions as reference
  }

  async getOrderBook(shareId: string): Promise<{
    bids: OrderWithDetails[];
    asks: OrderWithDetails[];
  }> {
    const [bids, asks] = (await Promise.all([
      this.orderRepository.query(
        `
        SELECT 
          o.*,
          p.name as "portfolioName",
          s.symbol as "shareSymbol"
        FROM orders o
        LEFT JOIN portfolios p ON o."portfolioId" = p.id
        LEFT JOIN shares s ON o."shareId" = s.id
        WHERE o."shareId" = $1
          AND o.type = $2
          AND o.status IN ($3, $4)
        ORDER BY o.price DESC, o."createdAt" ASC
      `,
        [shareId, OrderType.BUY, OrderStatus.PENDING, OrderStatus.PARTIAL],
      ),
      this.orderRepository.query(
        `
        SELECT 
          o.*,
          p.name as "portfolioName",
          s.symbol as "shareSymbol"
        FROM orders o
        LEFT JOIN portfolios p ON o."portfolioId" = p.id
        LEFT JOIN shares s ON o."shareId" = s.id
        WHERE o."shareId" = $1
          AND o.type = $2
          AND o.status IN ($3, $4)
        ORDER BY o.price ASC, o."createdAt" ASC
      `,
        [shareId, OrderType.SELL, OrderStatus.PENDING, OrderStatus.PARTIAL],
      ),
    ])) as [OrderWithDetails[], OrderWithDetails[]];

    return { bids, asks };
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Transactional()
  async cancelOrder(orderId: string): Promise<OrderWithDetails> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
    });

    if (!order) {
      throw new BadRequestException('Order not found');
    }

    if (!order.isActive) {
      throw new BadRequestException('Order is not active');
    }

    // Set appropriate cancel status based on whether order was partially filled
    if (order.status === OrderStatus.PARTIAL) {
      order.status = OrderStatus.PARTIAL_CANCELLED;
    } else {
      order.status = OrderStatus.CANCELLED;
    }

    // Release reserved shares for SELL orders
    if (order.type === OrderType.SELL) {
      const holding = await this.portfolioHoldingRepository.findOne({
        where: {
          portfolioId: order.portfolioId,
          shareId: order.shareId,
        },
      });

      if (holding) {
        holding.reservedQuantity -= order.quantity;
        await this.portfolioHoldingRepository.save(holding);
      }
    }

    await this.orderRepository.save(order);

    // Return with portfolio and share info
    const result = (await this.orderRepository.query(
      `
      SELECT 
        o.*,
        p.name as "portfolioName",
        s.symbol as "shareSymbol"
      FROM orders o
      LEFT JOIN portfolios p ON o."portfolioId" = p.id
      LEFT JOIN shares s ON o."shareId" = s.id
      WHERE o.id = $1
    `,
      [orderId],
    )) as OrderWithDetails[];

    return result[0];
  }

  async updateOrder(
    orderId: string,
    newPrice?: number,
    newQuantity?: number,
  ): Promise<OrderWithDetails> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
    });

    if (!order) {
      throw new BadRequestException('Order not found');
    }

    if (!order.isActive) {
      throw new BadRequestException('Order is not active');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Only pending orders can be updated');
    }

    if (newPrice !== undefined) {
      order.price = newPrice;
    }

    if (newQuantity !== undefined) {
      order.quantity = newQuantity;
    }

    await this.orderRepository.save(order);

    // Return with portfolio and share info
    const result = (await this.orderRepository.query(
      `
      SELECT 
        o.*,
        p.name as "portfolioName",
        s.symbol as "shareSymbol"
      FROM orders o
      LEFT JOIN portfolios p ON o."portfolioId" = p.id
      LEFT JOIN shares s ON o."shareId" = s.id
      WHERE o.id = $1
    `,
      [orderId],
    )) as OrderWithDetails[];

    return result[0];
  }

  async getOrdersByPortfolio(portfolioId: string): Promise<OrderWithDetails[]> {
    const orders = (await this.orderRepository.query(
      `
      SELECT 
        o.*,
        p.name as "portfolioName",
        s.symbol as "shareSymbol"
      FROM orders o
      LEFT JOIN portfolios p ON o."portfolioId" = p.id
      LEFT JOIN shares s ON o."shareId" = s.id
      WHERE o."portfolioId" = $1
        AND o.status = $2
      ORDER BY o."createdAt" DESC
    `,
      [portfolioId, OrderStatus.PENDING],
    )) as OrderWithDetails[];

    return orders;
  }
}
