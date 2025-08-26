import {
  Controller,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ValidationPipe,
  HttpCode,
  HttpStatus,
  Get,
  BadRequestException,
} from '@nestjs/common';
import { OrderBookService } from '../services/orderbook.service';
import { ShareService } from '../services/share.service';
import { OrderDto, UpdateOrderDto, OrderResponseDto } from '../dto/trading.dto';
import { OrderWithDetails } from '../interfaces/order.interface';

@Controller('api/orders')
export class OrderController {
  constructor(
    private readonly orderBookService: OrderBookService,
    private readonly shareService: ShareService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createOrder(
    @Body(ValidationPipe) orderDto: OrderDto,
  ): Promise<OrderResponseDto> {
    // Get share by symbol
    const share = await this.shareService.getShareBySymbol(
      orderDto.shareSymbol,
    );

    // Place order
    const { order } = await this.orderBookService.placeOrder(
      orderDto.portfolioId,
      share.id,
      orderDto.type,
      orderDto.quantity,
      orderDto.price,
    );

    return {
      id: order.id,
      type: order.type,
      shareSymbol: orderDto.shareSymbol,
      quantity: order.quantity,
      price: order.price,
      status: order.status,
      portfolioId: order.portfolioId,
      shareId: order.shareId,
      isActive: order.isActive,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  @Put(':id')
  async updateOrder(
    @Param('id') id: string,
    @Body(ValidationPipe) updateOrderDto: UpdateOrderDto,
  ): Promise<OrderWithDetails> {
    // Validate that at least one field is provided
    if (
      updateOrderDto.price === undefined &&
      updateOrderDto.quantity === undefined
    ) {
      throw new BadRequestException(
        'At least one field (price or quantity) must be provided',
      );
    }

    return this.orderBookService.updateOrder(
      id,
      updateOrderDto.price,
      updateOrderDto.quantity,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async cancelOrder(@Param('id') id: string): Promise<OrderWithDetails> {
    return this.orderBookService.cancelOrder(id);
  }

  @Get('book/:shareSymbol')
  async getOrderBook(@Param('shareSymbol') shareSymbol: string) {
    const share = await this.shareService.getShareBySymbol(shareSymbol);
    return this.orderBookService.getOrderBook(share.id);
  }

  @Get('portfolio/:portfolioId')
  async getOrdersByPortfolio(
    @Param('portfolioId') portfolioId: string,
  ): Promise<OrderWithDetails[]> {
    return this.orderBookService.getOrdersByPortfolio(portfolioId);
  }
}
