import { Controller, Get, Post, Body, Param, Inject } from '@nestjs/common';
import { User } from '../entities/user.entity';
import { Portfolio } from '../entities/portfolio.entity';
import { UserService } from '../services/user.service';
import { DepositDto, WithdrawDto, TransferDto } from '../dto/user.dto';

@Controller('api/users')
export class UserController {
  constructor(
    @Inject(UserService)
    private readonly userService: UserService,
  ) {}

  @Get()
  async getAllUsers(): Promise<User[]> {
    return await this.userService.getAllUsers();
  }

  @Get(':id')
  async getUserById(@Param('id') id: string): Promise<User> {
    return await this.userService.getUserById(id);
  }

  @Get(':id/balance')
  async getUserBalance(@Param('id') id: string): Promise<{ balance: number }> {
    const user = await this.userService.getUserById(id);
    return { balance: Number(user.balance) };
  }

  @Post(':id/deposit')
  async depositToUser(
    @Param('id') id: string,
    @Body() depositDto: DepositDto,
  ): Promise<User> {
    return await this.userService.depositToUser(id, depositDto.amount);
  }

  @Post(':id/withdraw')
  async withdrawFromUser(
    @Param('id') id: string,
    @Body() withdrawDto: WithdrawDto,
  ): Promise<User> {
    return await this.userService.withdrawFromUser(id, withdrawDto.amount);
  }

  @Post(':id/transfer-to-portfolio')
  async transferToPortfolio(
    @Param('id') userId: string,
    @Body() transferDto: TransferDto,
  ): Promise<{ user: User; portfolio: Portfolio; message: string }> {
    const result = await this.userService.transferToPortfolio(
      userId,
      transferDto.portfolioId,
      transferDto.amount,
    );
    return {
      user: result.user,
      portfolio: result.portfolio,
      message: `Successfully transferred ${transferDto.amount} to portfolio`,
    };
  }

  @Post(':id/transfer-from-portfolio')
  async transferFromPortfolio(
    @Param('id') userId: string,
    @Body() transferDto: TransferDto,
  ): Promise<{ user: User; portfolio: Portfolio; message: string }> {
    const result = await this.userService.transferFromPortfolio(
      userId,
      transferDto.portfolioId,
      transferDto.amount,
    );
    return {
      user: result.user,
      portfolio: result.portfolio,
      message: `Successfully transferred ${transferDto.amount} from portfolio`,
    };
  }
}
