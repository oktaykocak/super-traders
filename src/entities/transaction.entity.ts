import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Portfolio } from './portfolio.entity';
import { Share } from './share.entity';

export enum TransactionType {
  BUY = 'BUY',
  SELL = 'SELL',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  type: TransactionType;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string; // Price per share at the time of transaction

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  totalAmount: string; // quantity * price

  @Column({ type: 'decimal', precision: 5, scale: 3, default: 0 })
  commissionRate: number; // Örn: 0.010 = %1

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  commissionAmount: string;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  netAmount: string; // totalAmount +/- commissionAmount

  @ManyToOne(() => Portfolio, (portfolio: Portfolio) => portfolio.transactions)
  @JoinColumn({ name: 'portfolioId' })
  portfolio: Portfolio;

  @Column({ type: 'uuid' })
  portfolioId: string;

  @ManyToOne(() => Share, (share) => share.transactions)
  @JoinColumn({ name: 'shareId' })
  share: Share;

  @Column({ type: 'uuid' })
  shareId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
