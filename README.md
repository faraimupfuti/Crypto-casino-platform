# 🎰 Crypto Casino Platform

A full-stack cryptocurrency gaming platform with provably fair classic casino games (Roulette, Blackjack, Slots) supporting multi-crypto payments (BTC, ETH, USDT).

## 🌟 Features

### Core Platform
- **Multi-Crypto Support**: Bitcoin, Ethereum, and USDT (ERC-20)
- **Provably Fair Gaming**: Cryptographically verifiable game outcomes
- **Real-time Gameplay**: WebSocket-based instant game updates
- **Secure Wallet System**: HD wallet generation with proper derivation paths
- **Session Management**: JWT-based authentication with 2FA support

### Games
1. **Roulette** (European & American variants)
   - Inside and outside bets
   - Configurable house edge
   - Live betting history
   
2. **Blackjack**
   - Standard casino rules
   - Hit, Stand, Double Down actions
   - 3:2 blackjack payout
   
3. **Slots**
   - 5 reels, 3 rows, 10 paylines
   - Configurable RTP (Return to Player)
   - Wild symbols and multipliers

## 🏗️ Architecture

```
crypto-casino-platform/
├── src/
│   ├── server.js              # Main Express + Socket.IO server
│   ├── games/
│   │   ├── roulette.js        # Roulette game engine
│   │   ├── blackjack.js       # Blackjack game engine
│   │   └── slots.js           # Slots game engine
│   ├── services/
│   │   └── walletManager.js   # Multi-crypto wallet management
│   ├── utils/
│   │   └── provablyFair.js    # Provably fair RNG system
│   └── ...
├── frontend/
│   ├── src/
│   │   ├── App.js             # Main React app
│   │   └── components/
│   │       ├── RouletteGame.jsx
│   │       ├── BlackjackGame.jsx
│   │       └── SlotsGame.jsx
│   └── package.json
├── schema.sql                  # PostgreSQL database schema
├── .env.example               # Environment configuration template
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Crypto RPC endpoints (Infura for ETH, Bitcoin node)

### Backend Setup

1. **Install Dependencies**
```bash
cd crypto-casino-platform
npm install
```

2. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

Required environment variables:
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: Secret for JWT tokens
- `ETH_RPC_URL`: Ethereum RPC endpoint (Infura/Alchemy)
- `BTC_RPC_URL`: Bitcoin RPC endpoint
- `USDT_CONTRACT_ADDRESS`: USDT contract address

3. **Setup Database**
```bash
psql -U postgres -d your_database -f schema.sql
```

4. **Start Server**
```bash
node src/server.js
```

Server runs on `http://localhost:3000`

### Frontend Setup

1. **Install Dependencies**
```bash
cd frontend
npm install
```

2. **Configure Environment**
```bash
# Create .env file
echo "REACT_APP_SOCKET_URL=http://localhost:3000" > .env
```

3. **Start Development Server**
```bash
npm start
```

Frontend runs on `http://localhost:3000`

## 🎮 Game Logic & Provably Fair System

### How Provably Fair Works

1. **Server** generates a random seed and shares its **hash** with the player
2. **Player** provides their own seed (client seed)
3. **Game result** is generated from: `HMAC(server_seed, client_seed + nonce)`
4. After the game, **server reveals** the seed so players can verify fairness

### Verification Example

```javascript
const ProvablyFair = require('./src/utils/provablyFair');

const serverSeed = "a1b2c3d4...";
const clientSeed = "player_seed_123";
const nonce = 42;

// Generate result
const result = ProvablyFair.generateNumber(serverSeed, clientSeed, nonce, 37);

// Player can verify later using revealed server seed
const verified = ProvablyFair.verify(serverSeed, clientSeed, nonce, result, 37);
console.log('Fair:', verified); // true
```

## 💰 Wallet Management

### Supported Cryptocurrencies

| Currency | Network | Type |
|----------|---------|------|
| Bitcoin | BTC Mainnet | Native |
| Ethereum | ETH Mainnet | Native |
| USDT | Ethereum (ERC-20) | Token |

### Wallet Generation

Uses BIP39 mnemonic + BIP44 HD derivation:
- **BTC**: `m/44'/0'/0'/0/index`
- **ETH/USDT**: `m/44'/60'/0'/0/index`

### Security Best Practices

**CRITICAL PRODUCTION REQUIREMENTS:**

1. **Hot/Cold Wallet Split**
   - Keep only operational funds in hot wallet
   - Store majority in cold storage
   - Implement automated cold wallet sweeps

2. **Private Key Security**
   - Never store private keys in code
   - Use HSM (Hardware Security Module) for signing
   - Encrypt wallet data at rest with AES-256

3. **Master Seed Protection**
   - Generate offline in secure environment
   - Use Shamir's Secret Sharing for backup
   - Never transmit over network

4. **Transaction Monitoring**
   - Implement real-time deposit detection
   - Use webhooks (not polling) for blockchain events
   - Set withdrawal limits and multi-sig for large amounts

## 📊 Database Schema

### Key Tables

- **users**: Player accounts with KYC status
- **wallets**: Multi-currency balances per user
- **transactions**: Deposit/withdrawal/bet history
- **bets**: Individual game bets with provably fair data
- **server_seeds**: Seed pairs for fairness verification

See `schema.sql` for complete schema.

## 🔐 Security Features

1. **Authentication**
   - JWT tokens with expiration
   - Optional 2FA support
   - Session invalidation on logout

2. **Rate Limiting**
   - Max bets per minute
   - Max withdrawals per day
   - API endpoint throttling

3. **Provably Fair**
   - SHA-256 seed hashing
   - HMAC-based RNG
   - Client-side verification

4. **Responsible Gaming**
   - Deposit limits
   - Loss limits
   - Self-exclusion options

## 🧪 Testing

### Test Individual Games

```bash
node -e "
const RouletteGame = require('./src/games/roulette');
const ProvablyFair = require('./src/utils/provablyFair');

const game = new RouletteGame('european');
const serverSeed = ProvablyFair.generateServerSeed();
const clientSeed = ProvablyFair.generateClientSeed();

const result = game.spin(serverSeed, clientSeed, 0);
console.log('Roulette Result:', result);
"
```

### Verify Fairness

```bash
node -e "
const ProvablyFair = require('./src/utils/provablyFair');

const serverSeed = 'your_revealed_server_seed';
const clientSeed = 'your_client_seed';
const nonce = 123;

const result = ProvablyFair.generateNumber(serverSeed, clientSeed, nonce, 37);
console.log('Result:', result);
console.log('Hash:', ProvablyFair.hashServerSeed(serverSeed));
"
```

## 🚢 Production Deployment

### Infrastructure Requirements

**Minimum Production Setup:**
- 2x Application servers (load balanced)
- 1x PostgreSQL primary + 1x replica
- 1x Redis cluster (3 nodes)
- 1x Blockchain node (or managed service)
- CDN for frontend assets

### Deployment Checklist

- [ ] Configure production environment variables
- [ ] Set up SSL/TLS certificates
- [ ] Enable database encryption at rest
- [ ] Configure backup strategy (daily DB backups)
- [ ] Set up monitoring (Datadog, New Relic)
- [ ] Implement log aggregation (ELK stack)
- [ ] Configure CDN (CloudFlare, AWS CloudFront)
- [ ] Set up DDoS protection
- [ ] Enable Web Application Firewall (WAF)
- [ ] Implement intrusion detection
- [ ] Configure auto-scaling policies
- [ ] Set up disaster recovery plan

### Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY src ./src
EXPOSE 3000
CMD ["node", "src/server.js"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/casino
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
  
  db:
    image: postgres:14
    environment:
      POSTGRES_DB: casino
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
    volumes:
      - pgdata:/var/lib/postgresql/data
  
  redis:
    image: redis:6-alpine
    volumes:
      - redisdata:/data

volumes:
  pgdata:
  redisdata:
```

## 📈 Scaling Considerations

### Horizontal Scaling

1. **Stateless Application Servers**
   - Use Redis for session storage
   - Enable sticky sessions for WebSocket
   - Load balance with NGINX/HAProxy

2. **Database Sharding**
   - Shard by user ID
   - Separate read/write connections
   - Use read replicas for analytics

3. **Caching Strategy**
   - Cache user balances in Redis
   - Cache game configurations
   - Implement CDN for static assets

## 🧮 House Edge Configuration

Adjust in `.env`:

```env
HOUSE_EDGE_ROULETTE=2.7   # European: 2.7%, American: 5.26%
HOUSE_EDGE_BLACKJACK=0.5  # Typical: 0.5-1%
HOUSE_EDGE_SLOTS=4.0      # RTP: 96% (4% edge)
```

## 📝 Compliance & Legal

**IMPORTANT:** Operating an online casino requires proper licensing. Ensure compliance with:

1. **Gaming License** (Malta, Curacao, Isle of Man, etc.)
2. **KYC/AML** regulations
3. **Responsible Gaming** measures
4. **Data Protection** (GDPR, CCPA)
5. **Payment Processing** regulations
6. **Tax Reporting** requirements

Consult with legal experts before launching.

## 🛠️ Maintenance

### Regular Tasks

- **Daily**: Monitor blockchain confirmations, check system health
- **Weekly**: Review game fairness logs, analyze player behavior
- **Monthly**: Rotate server seeds, audit security, backup verification
- **Quarterly**: Security penetration testing, compliance review

### Monitoring Metrics

- Player balance accuracy
- Game outcome distribution
- Withdrawal processing time
- System uptime
- API response times
- Blockchain confirmation delays

## 🤝 Support

For issues or questions:
- GitHub Issues: [Your repo]
- Email: support@your-casino.com
- Documentation: https://docs.your-casino.com

## 📄 License

This is demo/educational code. Ensure proper licensing for production use.

## ⚠️ Disclaimer

This platform is provided for educational purposes. Operating an online casino requires proper licensing and regulatory compliance. Use at your own risk.

---

Built with ❤️ for the crypto gaming community
