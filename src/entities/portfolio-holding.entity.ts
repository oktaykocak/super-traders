import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Portfolio } from './portfolio.entity';
import { Share } from './share.entity';

@Entity('portfolio_holdings')
@Unique(['portfolioId', 'shareId']) // Bir portföyde aynı hisseden sadece bir kayıt
export class PortfolioHolding {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int', default: 0 })
  quantity: number; // Mevcut hisse miktarı

  @Column({ type: 'int', default: 0 })
  reservedQuantity: number; // Pending SELL order'larda tutulan miktar

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  averageCost: number; // Ortalama maliyet (FIFO/LIFO için)

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalCost: number; // Toplam maliyet

  @Column({ type: 'int', default: 0 })
  totalBought: number; // Toplam alınan miktar (istatistik için)

  @Column({ type: 'int', default: 0 })
  totalSold: number; // Toplam satılan miktar (istatistik için)

  @ManyToOne(() => Portfolio, (portfolio) => portfolio.holdings)
  @JoinColumn({ name: 'portfolioId' })
  portfolio: Portfolio;

  @Column({ type: 'uuid' })
  portfolioId: string;

  @ManyToOne(() => Share, (share) => share.holdings)
  @JoinColumn({ name: 'shareId' })
  share: Share;

  @Column({ type: 'uuid' })
  shareId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Computed properties
  get availableQuantity(): number {
    return this.quantity - this.reservedQuantity;
  }

  get currentValue(): number {
    return this.quantity * Number(this.share?.currentPrice || 0);
  }

  get profitLoss(): number {
    return this.currentValue - this.totalCost;
  }

  get profitLossPercentage(): number {
    return this.totalCost > 0 ? (this.profitLoss / this.totalCost) * 100 : 0;
  }

  // Helper methods
  addShares(quantity: number, price: number): void {
    const newTotalCost = this.totalCost + quantity * price;
    const newTotalQuantity = this.quantity + quantity;

    this.averageCost =
      newTotalQuantity > 0 ? newTotalCost / newTotalQuantity : 0;
    this.totalCost = newTotalCost;
    this.quantity = newTotalQuantity;
    this.totalBought += quantity;
  }

  removeShares(quantity: number): void {
    if (quantity > this.quantity) {
      throw new Error('Cannot sell more shares than owned');
    }

    const soldCost = (this.totalCost / this.quantity) * quantity;
    this.totalCost -= soldCost;
    this.quantity -= quantity;
    this.totalSold += quantity;

    // Recalculate average cost
    this.averageCost = this.quantity > 0 ? this.totalCost / this.quantity : 0;
  }

  // Reserve/Release methods for pending orders
  reserveShares(quantity: number): void {
    if (quantity > this.availableQuantity) {
      throw new Error(
        `Cannot reserve ${quantity} shares. Available: ${this.availableQuantity}`,
      );
    }
    this.reservedQuantity += quantity;
  }

  releaseShares(quantity: number): void {
    if (quantity > this.reservedQuantity) {
      throw new Error(
        `Cannot release ${quantity} shares. Reserved: ${this.reservedQuantity}`,
      );
    }
    this.reservedQuantity -= quantity;
  }

  // Check if enough shares are available for selling
  canSell(quantity: number): boolean {
    return this.availableQuantity >= quantity;
  }
}
