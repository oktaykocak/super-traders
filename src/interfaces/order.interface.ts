export interface OrderWithDetails {
  id: string;
  type: 'BUY' | 'SELL';
  quantity: number;
  filledQuantity: number;
  price: string;
  status: 'PENDING' | 'FILLED' | 'CANCELLED' | 'PARTIAL';
  portfolioId: string;
  portfolioName: string;
  shareId: string;
  shareSymbol: string;
  createdAt: Date;
  updatedAt: Date;
}
