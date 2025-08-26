import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Transaction } from './transaction.entity';
import { Order } from './order.entity';
import { PortfolioHolding } from './portfolio-holding.entity';
import { SharePriceHistory } from './share-price-history.entity';

@Entity('shares')
export class Share {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 3, unique: true })
  symbol: string; // Must be 3 capital letters

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  currentPrice: string; // Exactly 2 decimal places

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => Transaction, (transaction) => transaction.share)
  transactions: Transaction[];

  @OneToMany(() => Order, (order) => order.share)
  orders: Order[];

  @OneToMany(() => PortfolioHolding, (holding) => holding.share)
  holdings: PortfolioHolding[];

  @OneToMany(() => SharePriceHistory, (priceHistory) => priceHistory.share)
  priceHistory: SharePriceHistory[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
