import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Share } from './share.entity';

@Entity('share_price_history')
export class SharePriceHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  source: string; // 'TRANSACTION', 'MARKET_UPDATE', 'MANUAL'

  @Column({ type: 'uuid' })
  shareId: string;

  @ManyToOne(() => Share, (share) => share.priceHistory)
  @JoinColumn({ name: 'shareId' })
  share: Share;

  @CreateDateColumn()
  createdAt: Date;
}
