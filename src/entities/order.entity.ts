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

export enum OrderType {
  BUY = 'BUY',
  SELL = 'SELL',
}

export enum OrderStatus {
  PENDING = 'PENDING', // Emir defterde bekliyor
  PARTIAL = 'PARTIAL', // Kısmen gerçekleşti
  FILLED = 'FILLED', // Tamamen gerçekleşti
  CANCELLED = 'CANCELLED', // İptal edildi (hiç eşleşmemiş)
  PARTIAL_CANCELLED = 'PARTIAL_CANCELLED', // Kısmen eşleşti, kalan kısım iptal edildi
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: OrderType,
  })
  type: OrderType;

  @Column({ type: 'int' })
  quantity: number; // Toplam miktar

  @Column({ type: 'int', default: 0 })
  filledQuantity: number; // Gerçekleşen miktar

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number; // Emir fiyatı

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @ManyToOne(() => Portfolio, (portfolio) => portfolio.orders)
  @JoinColumn({ name: 'portfolioId' })
  portfolio: Portfolio;

  @Column({ type: 'uuid' })
  portfolioId: string;

  @ManyToOne(() => Share, (share) => share.orders)
  @JoinColumn({ name: 'shareId' })
  share: Share;

  @Column({ type: 'uuid' })
  shareId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Computed property
  get remainingQuantity(): number {
    return this.quantity - this.filledQuantity;
  }

  get isActive(): boolean {
    return (
      this.status === OrderStatus.PENDING || this.status === OrderStatus.PARTIAL
    );
  }
}
