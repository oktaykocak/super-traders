import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { OrderType, OrderStatus } from '../entities';

export class ShareDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z]{3}$/, {
    message: 'Share symbol must be exactly 3 capital letters',
  })
  symbol: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  currentPrice: string;

  description?: string;
}

export class PortfolioDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  balance: string;

  @IsUUID()
  @IsNotEmpty()
  userId: string;
}

export class OrderDto {
  @IsEnum(OrderType)
  @IsNotEmpty()
  type: OrderType;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z]{3}$/, {
    message: 'Share symbol must be exactly 3 capital letters',
  })
  shareSymbol: string;

  @IsInt()
  @IsPositive()
  quantity: number;

  @IsPositive()
  price: number;

  @IsUUID()
  @IsNotEmpty()
  portfolioId: string;
}

export class UpdateOrderDto {
  @IsOptional()
  @IsPositive()
  price?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  quantity?: number;
}

export class OrderResponseDto {
  id: string;
  type: OrderType;
  shareSymbol: string;
  quantity: number;
  price: number;
  status: OrderStatus;
  portfolioId: string;
  shareId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
