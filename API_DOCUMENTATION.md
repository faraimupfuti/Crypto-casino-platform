# 🎰 API Documentation

## Base URL
```
Production: https://api.your-casino.com
Development: http://localhost:3000
```

## Authentication

All authenticated endpoints require a JWT token in the Authorization header:

```http
Authorization: Bearer <your_jwt_token>
```

## REST API Endpoints

### Health Check

#### GET /health
Check server status

**Response:**
```json
{
  "status": "ok",
  "timestamp": 1234567890
}
```

---

### Provably Fair System

#### POST /api/seed/new
Generate new seed pair for user

**Request Body:**
```json
{
  "userId": "user_abc123"
}
```

**Response:**
```json
{
  "serverSeedHash": "a1b2c3...",
  "clientSeed": "player_seed_xyz",
  "nonce": 0
}
```

#### POST /api/seed/update-client
Update client seed

**Request Body:**
```json
{
  "userId": "user_abc123",
  "clientSeed": "new_client_seed"
}
```

**Response:**
```json
{
  "success": true,
  "clientSeed": "new_client_seed"
}
```

#### POST /api/seed/reveal
Reveal server seed and rotate

**Request Body:**
```json
{
  "userId": "user_abc123"
}
```

**Response:**
```json
{
  "revealedServerSeed": "previous_server_seed",
  "newServerSeedHash": "new_hash",
  "totalBetsWithOldSeed": 42
}
```

---

### Wallet Management

#### POST /api/wallet/create
Create multi-currency wallets for user

**Request Body:**
```json
{
  "userId": "user_abc123"
}
```

**Response:**
```json
{
  "btc": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
  "eth": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
  "usdt": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0"
}
```

#### GET /api/wallet/balance/:userId/:currency
Get wallet balance

**Parameters:**
- `userId`: User identifier
- `currency`: BTC, ETH, or USDT

**Response:**
```json
{
  "currency": "BTC",
  "balance": 0.05234567
}
```

#### POST /api/wallet/deposit
Process deposit (webhook from payment processor)

**Request Body:**
```json
{
  "userId": "user_abc123",
  "currency": "BTC",
  "amount": 0.01,
  "txHash": "abc123...",
  "confirmations": 3
}
```

#### POST /api/wallet/withdraw
Request withdrawal

**Request Body:**
```json
{
  "userId": "user_abc123",
  "currency": "ETH",
  "amount": 1.5,
  "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0"
}
```

**Response:**
```json
{
  "withdrawalId": "withdraw_xyz789",
  "status": "pending",
  "estimatedTime": "15-30 minutes"
}
```

---

## WebSocket Events (Socket.IO)

### Connection
```javascript
const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to casino server');
});

socket.on('error', (error) => {
  console.error('Socket error:', error);
});
```

### Roulette Game

#### Event: `roulette:place-bet`
Place bets on roulette

**Emit:**
```javascript
socket.emit('roulette:place-bet', {
  userId: 'user_abc123',
  bets: [
    { type: 'straight', value: 17, amount: 10 },
    { type: 'color', value: 'red', amount: 20 },
    { type: 'even', amount: 15 }
  ],
  variant: 'european' // or 'american'
});
```

**Response Event:** `roulette:result`
```javascript
socket.on('roulette:result', (data) => {
  console.log(data);
  // {
  //   spinResult: { number: 17, color: 'black', isEven: false, ... },
  //   bets: [...],
  //   totalWagered: 45,
  //   totalPayout: 360,
  //   netProfit: 315,
  //   serverSeedHash: "...",
  //   clientSeed: "...",
  //   nonce: 42
  // }
});
```

**Bet Types:**
- `straight`: Single number (0-36)
- `split`: Two adjacent numbers
- `street`: Three numbers in a row
- `corner`: Four numbers
- `line`: Six numbers
- `dozen`: 1st (1-12), 2nd (13-24), or 3rd (25-36)
- `column`: 1st, 2nd, or 3rd column
- `color`: 'red' or 'black'
- `even`: Even numbers
- `odd`: Odd numbers
- `low`: 1-18
- `high`: 19-36

### Blackjack Game

#### Event: `blackjack:start`
Start a new blackjack hand

**Emit:**
```javascript
socket.emit('blackjack:start', {
  userId: 'user_abc123',
  betAmount: 100
});
```

**Response Event:** `blackjack:initial`
```javascript
socket.on('blackjack:initial', (data) => {
  // {
  //   playerHand: [{ rank: 'K', suit: '♠' }, { rank: '7', suit: '♥' }],
  //   playerValue: 17,
  //   dealerUpCard: { rank: '9', suit: '♦' },
  //   availableActions: ['hit', 'stand', 'double']
  // }
});
```

#### Event: `blackjack:action`
Perform action (hit, stand, double)

**Emit:**
```javascript
socket.emit('blackjack:action', {
  action: 'hit' // 'hit', 'stand', or 'double'
});
```

**Response Events:**
- `blackjack:update` - Game continues
- `blackjack:result` - Game ended

```javascript
socket.on('blackjack:result', (data) => {
  // {
  //   playerHand: [...],
  //   playerValue: 21,
  //   dealerHand: [...],
  //   dealerValue: 19,
  //   result: 'player_win', // or 'dealer_win', 'push', 'player_blackjack'
  //   payout: 200,
  //   betAmount: 100
  // }
});
```

### Slots Game

#### Event: `slots:spin`
Spin the slot machine

**Emit:**
```javascript
socket.emit('slots:spin', {
  userId: 'user_abc123',
  betPerLine: 1,
  activePaylines: 10
});
```

**Response Event:** `slots:result`
```javascript
socket.on('slots:result', (data) => {
  // {
  //   grid: [
  //     ['cherry', 'lemon', 'orange'],
  //     ['bell', 'cherry', 'wild'],
  //     ['seven', 'bar', 'plum'],
  //     ['wild', 'cherry', 'bell'],
  //     ['orange', 'seven', 'cherry']
  //   ],
  //   totalBet: 10,
  //   betPerLine: 1,
  //   activePaylines: 10,
  //   wins: [
  //     { lineIndex: 0, symbols: 'cherry', count: 3, payout: 20 }
  //   ],
  //   totalPayout: 20,
  //   hasWin: true,
  //   netProfit: 10,
  //   gridDisplay: "🍒 🍋 🍊\n🔔 🍒 ⭐\n...",
  //   serverSeedHash: "...",
  //   clientSeed: "...",
  //   nonce: 123
  // }
});
```

---

## Admin API Endpoints

### GET /api/admin/stats
Get platform statistics

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "totalUsers": 10542,
  "activeUsers": 234,
  "totalBets": 1234567,
  "totalWagered": 5678901.23,
  "totalPaidOut": 5432100.45,
  "houseProfit": 246800.78,
  "currencies": {
    "BTC": 12.3456,
    "ETH": 234.5678,
    "USDT": 50000
  }
}
```

### GET /api/admin/recent-bets
Get recent bets across platform

**Response:**
```json
[
  {
    "userId": "user_abc123",
    "gameType": "roulette",
    "betAmount": 10,
    "payout": 360,
    "result": "win",
    "currency": "BTC",
    "timestamp": 1234567890
  }
]
```

### GET /api/admin/recent-withdrawals
Get pending/recent withdrawals

**Response:**
```json
[
  {
    "userId": "user_xyz789",
    "currency": "ETH",
    "amount": 1.5,
    "address": "0x...",
    "status": "pending",
    "timestamp": 1234567890
  }
]
```

### POST /api/admin/withdrawal/approve
Approve withdrawal

**Request Body:**
```json
{
  "withdrawalId": "withdraw_xyz789"
}
```

### GET /api/admin/health
Detailed system health check

**Response:**
```json
{
  "server": "healthy",
  "database": "healthy",
  "redis": "healthy",
  "blockchain": {
    "BTC": "healthy",
    "ETH": "warning"
  }
}
```

---

## Rate Limits

- **General API**: 100 requests/minute per IP
- **Game Actions**: 10 requests/second per user
- **Withdrawals**: 10 per day per user
- **Authentication**: 5 failed attempts = 15 minute lockout

## Error Codes

| Code | Meaning |
|------|---------|
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |
| 503 | Service Unavailable - Maintenance mode |

## Error Response Format

```json
{
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Your balance is too low for this bet",
    "details": {
      "required": 100,
      "available": 45.67
    }
  }
}
```

## Webhooks

### Deposit Confirmation
Your server will be called when deposits are confirmed:

**POST** to your configured webhook URL

```json
{
  "event": "deposit.confirmed",
  "userId": "user_abc123",
  "currency": "BTC",
  "amount": 0.01,
  "txHash": "abc123...",
  "confirmations": 6,
  "timestamp": 1234567890
}
```

### Withdrawal Processed
```json
{
  "event": "withdrawal.processed",
  "userId": "user_abc123",
  "currency": "ETH",
  "amount": 1.5,
  "txHash": "xyz789...",
  "status": "confirmed",
  "timestamp": 1234567890
}
```

---

## SDK Examples

### JavaScript/Node.js

```javascript
const io = require('socket.io-client');

const socket = io('http://localhost:3000');
const userId = 'user_abc123';

// Play Roulette
socket.emit('roulette:place-bet', {
  userId,
  bets: [
    { type: 'straight', value: 17, amount: 10 }
  ],
  variant: 'european'
});

socket.on('roulette:result', (result) => {
  console.log('Spin result:', result.spinResult.number);
  console.log('Total payout:', result.totalPayout);
});
```

### Python

```python
import socketio

sio = socketio.Client()
user_id = 'user_abc123'

@sio.on('roulette:result')
def on_roulette_result(data):
    print(f"Spin result: {data['spinResult']['number']}")
    print(f"Total payout: {data['totalPayout']}")

sio.connect('http://localhost:3000')

# Place bet
sio.emit('roulette:place-bet', {
    'userId': user_id,
    'bets': [
        {'type': 'straight', 'value': 17, 'amount': 10}
    ],
    'variant': 'european'
})

sio.wait()
```

---

## Testing

### Test Endpoint
```bash
curl http://localhost:3000/health
```

### Test WebSocket
```bash
npm install -g wscat
wscat -c ws://localhost:3000/socket.io/?transport=websocket
```

---

## Support

For API support: api-support@your-casino.com

For technical issues: https://github.com/yourusername/crypto-casino-platform/issues
