# Super Trader - Advanced Trading Platform API

Super Trader is a comprehensive trading platform API built with NestJS, featuring advanced order management, real-time order matching, and portfolio management capabilities. This system provides enterprise-grade trading functionality with ACID-compliant transactions.

## 🚀 Features

### Core Trading System
- **Order Management**: Place, update, and cancel BUY/SELL orders with price-time priority matching
- **Real-time Order Book**: Live order book with bid/ask spreads
- **Automatic Order Matching**: Intelligent matching engine with partial fills
- **Portfolio Management**: Multi-portfolio support with real-time balance tracking
- **User Management**: Complete user lifecycle with deposits, withdrawals, and transfers
- **Share Management**: Full CRUD operations with price history tracking

### Advanced Features
- **Transaction Safety**: ACID-compliant operations with @Transactional decorators
- **Order Status Tracking**: PENDING → PARTIAL → FILLED → CANCELLED/PARTIAL_CANCELLED
- **Reserved Holdings**: Automatic share reservation for SELL orders
- **Commission Calculations**: Configurable trading fees
- **Price History**: Historical price tracking with multiple sources
- **Comprehensive Validation**: Input validation and business rule enforcement

## 🛠 Technology Stack

- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL with TypeORM
- **Transactions**: typeorm-transactional for ACID compliance
- **Validation**: class-validator and class-transformer
- **Containerization**: Docker Compose
- **Testing**: Jest with E2E testing support

## 📋 Prerequisites

- Node.js (v18 or higher)
- Docker and Docker Compose
- npm or yarn

## 🚀 Installation & Setup

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd super-trader
npm install
```

### 2. Start Database

```bash
docker-compose up -d
```

This starts PostgreSQL on port 5434.

### 3. Seed Database

```bash
npm run seed
```

This creates:
- 5 sample users with $50,000 starting balance
- 8 registered shares (AAPL, GOOGL, MSFT, TSLA, AMZN, NFLX, NVDA, GOG)
- 5 portfolios with $10,000 starting balance each
- 31 sample transactions with realistic trading history
- 19 portfolio holdings calculated from transactions

### 4. Start Application

```bash
npm run start:dev
```

The API will be available at `http://localhost:4000`

## 📚 API Documentation

### Order Management

#### Place Order
```http
POST /api/orders
Content-Type: application/json

{
  "type": "BUY",
  "shareSymbol": "GOG",
  "quantity": 10,
  "price": 150.25,
  "portfolioId": "1364382f-83c7-44ee-94b5-8cf26c9546e5"
}
```

**Response:**
```json
{
  "id": "order-uuid",
  "type": "BUY",
  "shareSymbol": "GOG",
  "quantity": 10,
  "price": 150.25,
  "status": "FILLED",
  "portfolioId": "portfolio-uuid",
  "shareId": "share-uuid",
  "isActive": false,
  "createdAt": "2025-01-26T10:30:00Z",
  "updatedAt": "2025-01-26T10:30:01Z"
}
```

#### Get Order Book
```http
GET /api/orders/book/GOG
```

**Response:**
```json
{
  "bids": [
    {
      "id": "order-uuid",
      "price": 149.50,
      "quantity": 5,
      "portfolioId": "portfolio-uuid"
    }
  ],
  "asks": [
    {
      "id": "order-uuid",
      "price": 151.00,
      "quantity": 3,
      "portfolioId": "portfolio-uuid"
    }
  ]
}
```

#### Cancel Order
```http
DELETE /api/orders/{orderId}
```

#### Update Order
```http
PUT /api/orders/{orderId}
Content-Type: application/json

{
  "price": 148.00,
  "quantity": 15
}
```

#### Get Portfolio Orders
```http
GET /api/orders/portfolio/{portfolioId}
```

### User Management

#### Get All Users
```http
GET /api/users
```

#### Get User Balance
```http
GET /api/users/{userId}/balance
```

#### Deposit Money
```http
POST /api/users/{userId}/deposit
Content-Type: application/json

{
  "amount": 5000.00
}
```

#### Withdraw Money
```http
POST /api/users/{userId}/withdraw
Content-Type: application/json

{
  "amount": 2000.00
}
```

#### Transfer to Portfolio
```http
POST /api/users/{userId}/transfer-to-portfolio
Content-Type: application/json

{
  "portfolioId": "portfolio-uuid",
  "amount": 10000.00
}
```

#### Transfer from Portfolio
```http
POST /api/users/{userId}/transfer-from-portfolio
Content-Type: application/json

{
  "portfolioId": "portfolio-uuid",
  "amount": 5000.00
}
```

### Portfolio Management

#### Get All Portfolios
```http
GET /api/portfolios
```

#### Get Portfolio Details
```http
GET /api/portfolios/{portfolioId}
```

**Response includes:**
- Portfolio balance
- All holdings with quantities and reserved amounts
- Total portfolio value
- Available cash

#### Create Portfolio
```http
POST /api/portfolios
Content-Type: application/json

{
  "name": "Growth Portfolio",
  "balance": 25000.00,
  "userId": "user-uuid"
}
```

#### Get User Portfolios
```http
GET /api/portfolios/user/{userId}
```

#### Delete Portfolio
```http
DELETE /api/portfolios/{portfolioId}
```

### Share Management

#### Get All Shares
```http
GET /api/shares
```

#### Get Share Details
```http
GET /api/shares/{shareId}
```

#### Create New Share
```http
POST /api/shares
Content-Type: application/json

{
  "symbol": "NEW",
  "name": "New Company Inc.",
  "currentPrice": 125.50,
  "description": "A promising new technology company"
}
```

**Validation Rules:**
- Symbol must be 2-4 characters, uppercase letters only
- Price must be positive with up to 2 decimal places
- Symbol must be unique

#### Update Share
```http
PUT /api/shares/{shareId}
Content-Type: application/json

{
  "name": "Updated Company Name",
  "currentPrice": 180.25,
  "description": "Updated company description"
}
```

#### Delete Share
```http
DELETE /api/shares/{shareId}
```

#### Get Price History
```http
GET /api/shares/{shareId}/price-history
```

## 🔄 Business Logic

### Order Matching Algorithm

1. **Order Placement**:
   - Validate portfolio and share existence
   - Check balance (BUY) or available shares (SELL)
   - Create order with PENDING status
   - Reserve shares for SELL orders

2. **Automatic Matching**:
   - Find matching orders by price-time priority
   - Execute partial or full matches
   - Create transaction records
   - Update order statuses (PARTIAL/FILLED)
   - Update portfolio holdings and balances

3. **Order Cancellation**:
   - Cancel PENDING or PARTIAL orders
   - Release reserved shares for SELL orders
   - Update status to CANCELLED or PARTIAL_CANCELLED

### Portfolio Holdings Management

- **Real-time Balance Tracking**: Instant updates on trades
- **Reserved Quantities**: Automatic reservation for pending SELL orders
- **Average Price Calculation**: Weighted average cost basis
- **Available Shares**: Total quantity minus reserved amount

## 🧪 Testing

### Using Postman

1. Import the collection: `EvaExchange-API.postman_collection.json`
2. Collection includes:
   - Order Management (6 endpoints)
   - User Management (7 endpoints)
   - Portfolio Management (5 endpoints)
   - Share Management (6 endpoints)
   - Test Scenarios (5 error cases)

### Sample Test Data

**Test Portfolio ID:**
```
1364382f-83c7-44ee-94b5-8cf26c9546e5
```

**Test User ID:**
```
081c7728-c4aa-41d1-845f-4b0a87b0e4be
```

**Available Shares:**
- AAPL (Apple Inc.) - $175.25
- GOOGL (Alphabet Inc.) - $142.80
- MSFT (Microsoft Corp.) - $378.90
- TSLA (Tesla Inc.) - $248.50
- AMZN (Amazon.com Inc.) - $156.75
- NFLX (Netflix Inc.) - $425.60
- NVDA (NVIDIA Corp.) - $875.30
- GOG (Google LLC) - $150.00

### Running Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🗄 Database Schema

### Users
- id (UUID, Primary Key)
- email (Unique)
- firstName, lastName
- username (Unique)
- balance (Decimal 15,2)
- isActive
- createdAt, updatedAt

### Shares
- id (UUID, Primary Key)
- symbol (2-4 chars, Unique)
- name
- currentPrice (Decimal 10,2)
- description
- isActive
- createdAt, updatedAt

### Portfolios
- id (UUID, Primary Key)
- name
- balance (Decimal 15,2)
- userId (Foreign Key)
- isActive
- createdAt, updatedAt

### Orders
- id (UUID, Primary Key)
- type (BUY/SELL)
- quantity
- price (Decimal 10,2)
- status (PENDING/PARTIAL/FILLED/CANCELLED/PARTIAL_CANCELLED)
- portfolioId, shareId (Foreign Keys)
- isActive
- createdAt, updatedAt

### PortfolioHoldings
- id (UUID, Primary Key)
- portfolioId, shareId (Foreign Keys)
- quantity
- reservedQuantity
- averagePrice (Decimal 10,2)
- createdAt, updatedAt

### Transactions
- id (UUID, Primary Key)
- type (BUY/SELL)
- quantity
- price (Decimal 10,2)
- totalAmount (Decimal 15,2)
- commission (Decimal 10,2)
- buyOrderId, sellOrderId (Foreign Keys)
- buyerPortfolioId, sellerPortfolioId (Foreign Keys)
- shareId (Foreign Key)
- createdAt, updatedAt

### SharePriceHistory
- id (UUID, Primary Key)
- shareId (Foreign Key)
- price (Decimal 10,2)
- source (MANUAL/API/SYSTEM)
- createdAt

## ⚙️ Configuration

### Environment Variables

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5434
DB_USERNAME=postgres
DB_PASSWORD=password123
DB_NAME=eva_exchange

# Application Configuration
PORT=4000
NODE_ENV=development
```

### Package Scripts

```json
{
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "seed": "npx ts-node src/seed.ts",
    "seed:force": "npx ts-node -e \"require('./src/seed.ts')\"",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  }
}
```

## 🏗 Architecture

### NestJS Best Practices

- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic and database operations
- **Entities**: Define database schema with TypeORM decorators
- **DTOs**: Data Transfer Objects for request/response validation
- **Interfaces**: Type definitions for complex objects
- **Modules**: Organize related functionality

### Key Services

- **OrderBookService**: Order placement, matching, and management
- **PortfolioService**: Portfolio and holdings management
- **UserService**: User account and balance operations
- **ShareService**: Share CRUD and price management
- **CommissionService**: Trading fee calculations
- **SharePriceHistoryService**: Price history tracking
- **SeedService**: Database seeding and sample data

### Transaction Safety

- **@Transactional Decorators**: ACID-compliant operations
- **Database Constraints**: Data integrity enforcement
- **Error Handling**: Comprehensive error recovery
- **Rollback Support**: Automatic transaction rollback on failures

## 🚨 Error Handling

The API provides comprehensive error responses:

- **400 Bad Request**: Invalid input data, insufficient funds/shares
- **404 Not Found**: Portfolio, share, order, or user not found
- **409 Conflict**: Duplicate share symbol or portfolio name
- **422 Unprocessable Entity**: Validation errors
- **500 Internal Server Error**: System errors with detailed logging

## 🔧 Development

### Building for Production

```bash
npm run build
npm run start:prod
```

### Development Workflow

```bash
# Start development server
npm run start:dev

# Reset database with fresh data
npm run seed:force

# Run tests
npm run test:watch
```

## 📈 Performance Features

- **Connection Pooling**: Optimized database connections
- **Query Optimization**: Efficient database queries with proper indexing
- **Caching Strategy**: Strategic caching for frequently accessed data
- **Async Operations**: Non-blocking I/O operations
- **Transaction Batching**: Efficient bulk operations

## 🔒 Security Features

- **Input Validation**: Comprehensive request validation
- **SQL Injection Prevention**: Parameterized queries with TypeORM
- **Business Rule Enforcement**: Server-side validation
- **Error Sanitization**: Safe error messages without sensitive data
- **Transaction Integrity**: ACID compliance for financial operations

## 📊 Monitoring & Logging

- **Structured Logging**: Detailed operation logs
- **Error Tracking**: Comprehensive error reporting
- **Performance Metrics**: Response time and throughput monitoring
- **Database Monitoring**: Query performance and connection health

## 🚀 Future Enhancements

- **WebSocket Support**: Real-time order book updates
- **Advanced Order Types**: Stop-loss, limit orders, market orders
- **Portfolio Analytics**: Performance metrics and reporting
- **Risk Management**: Position limits and risk controls
- **API Rate Limiting**: Request throttling and quotas
- **Authentication & Authorization**: User authentication system
- **Audit Trail**: Complete transaction history and compliance

## 📄 License

This project is licensed under the MIT License.

---

**Super Trader** - Built with ❤️ using NestJS, TypeScript, and PostgreSQL
