import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Portfolio } from './portfolio.entity';

export enum UserTier {
  BASIC = 'BASIC', // < $100K
  PREMIUM = 'PREMIUM', // $100K - $1M
  VIP = 'VIP', // > $1M
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @Column({ type: 'varchar', length: 100 })
  lastName: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  username: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({
    type: 'enum',
    enum: UserTier,
    default: UserTier.BASIC,
  })
  tier: UserTier;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalAssetValue: string;

  @Column({ type: 'timestamp', nullable: true })
  lastTierUpdate: Date;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  balance: string; // Kullanıcının merkezi wallet bakiyesi

  @OneToMany(() => Portfolio, (portfolio) => portfolio.user)
  portfolios: Portfolio[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
