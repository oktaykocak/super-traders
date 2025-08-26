import { IsNumber, IsPositive, IsNotEmpty, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class DepositDto {
  @IsNotEmpty({ message: 'Amount is required' })
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  @Type(() => Number)
  amount: number;
}

export class WithdrawDto {
  @IsNotEmpty({ message: 'Amount is required' })
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  @Type(() => Number)
  amount: number;
}

export class TransferDto {
  @IsNotEmpty({ message: 'Portfolio ID is required' })
  @IsUUID('4', { message: 'Portfolio ID must be a valid UUID' })
  portfolioId: string;

  @IsNotEmpty({ message: 'Amount is required' })
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  @Type(() => Number)
  amount: number;
}
