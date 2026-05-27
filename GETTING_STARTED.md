# 🎰 Getting Started Guide

## Welcome to Crypto Casino Platform!

This guide will help you get up and running in minutes.

## 📋 Quick Start Checklist

- [ ] Install prerequisites (Node.js, PostgreSQL, Redis)
- [ ] Run setup script: `./setup.sh`
- [ ] Configure `.env` file
- [ ] Start development servers
- [ ] Test the games
- [ ] Read documentation

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        USERS (Players)                          │
│                    Web Browser / Mobile                         │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NGINX (Reverse Proxy)                        │
│              SSL/TLS │ Rate Limiting │ Load Balancing           │
└────────┬───────────────────────────────────────┬────────────────┘
         │                                       │
         │ HTTP/HTTPS                           │ WebSocket
         ▼                                       ▼
┌────────────────────┐                 ┌──────────────────────────┐
│  Static Frontend   │                 │   Application Server     │
│   (React SPA)      │                 │  (Express + Socket.IO)   │
│                    │                 │                          │
│  - Game UIs        │                 │  - REST API              │
│  - Wallet UI       │                 │  - WebSocket Games       │
│  - Admin Panel     │                 │  - Game Engines          │
└────────────────────┘                 │  - Wallet Manager        │
                                       │  - Provably Fair System  │
                                       └───┬──────────────┬───────┘
                                           │              │
                        ┌──────────────────┘              └──────────────┐
                        │                                                │
                        ▼                                                ▼
              ┌─────────────────┐                            ┌──────────────────┐
              │   PostgreSQL    │                            │      Redis       │
              │                 │                            │                  │
              │  - Users        │                            │  - Sessions      │
              │  - Wallets      │                            │  - Cache         │
              │  - Transactions │                            │  - Rate Limits   │
              │  - Bets         │                            │  - Pub/Sub       │
              │  - Game History │                            └──────────────────┘
              └─────────────────┘
                        │
                        │
                        ▼
              ┌─────────────────┐
              │  Backup Service │
              │  (Automated)    │
              └─────────────────┘

External Services:
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│  Bitcoin Node  │  │ Ethereum Node  │  │  Monitoring    │
│  (BTC RPC)     │  │  (ETH RPC)     │  │  (Prometheus)  │
└────────────────┘  └────────────────┘  └────────────────┘
```

## 🎯 Three Ways to Run

### 1. Development Mode (Recommended for Learning)

**Terminal 1 - Backend:**
```bash
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```

**Access:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3000/health

### 2. Docker Compose (Recommended for Production)

```bash
# One command to start everything
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

**Access:**
- Frontend: http://localhost (via NGINX)
- Admin: http://localhost/admin

### 3. Production Deployment

Follow [DEPLOYMENT.md](./DEPLOYMENT.md) for full production setup including:
- SSL certificates
- Database replication
- Monitoring setup
- Security hardening

## 🎮 Testing the Games

### 1. Create a Wallet
Click "Create Wallets" in the UI to generate BTC, ETH, and USDT addresses.

### 2. Add Demo Balance
Click "Deposit" and enter amount (demo mode, no real crypto needed).

### 3. Play Games

**Roulette:**
1. Select chip value
2. Place bets on numbers or colors
3. Click "SPIN"
4. Watch the result!

**Blackjack:**
1. Set bet amount
2. Click "Deal Cards"
3. Choose: Hit, Stand, or Double Down
4. Beat the dealer!

**Slots:**
1. Set bet per line
2. Choose active paylines
3. Click "SPIN"
4. Match symbols to win!

## 🔍 Verify Provably Fair

Every game result can be verified:

```javascript
// 1. Before bet, you see:
serverSeedHash: "a1b2c3d4..."
clientSeed: "your_seed"
nonce: 42

// 2. After game, server reveals:
serverSeed: "revealed_seed"

// 3. Verify the hash matches:
SHA256(serverSeed) === serverSeedHash

// 4. Recreate game result:
result = HMAC(serverSeed, clientSeed + nonce)
```

Use the verification tool at `/verify` (coming soon) or check manually.

## 📁 Project Structure Explained

```
crypto-casino-platform/
│
├── src/                          # Backend source code
│   ├── server.js                 # Main Express server
│   ├── games/                    # Game engines
│   │   ├── roulette.js           #   - Roulette logic
│   │   ├── blackjack.js          #   - Blackjack logic
│   │   └── slots.js              #   - Slots logic
│   ├── services/
│   │   └── walletManager.js      # Crypto wallet management
│   ├── utils/
│   │   └── provablyFair.js       # Provably fair RNG
│   └── routes/
│       └── admin.js              # Admin API endpoints
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── App.js                # Main app component
│   │   └── components/           # Game components
│   │       ├── RouletteGame.jsx  #   - Roulette UI
│   │       ├── BlackjackGame.jsx #   - Blackjack UI
│   │       ├── SlotsGame.jsx     #   - Slots UI
│   │       └── AdminDashboard.jsx#   - Admin panel
│   └── package.json
│
├── schema.sql                    # Database schema
├── docker-compose.yml            # Docker orchestration
├── Dockerfile                    # Container definition
├── nginx.conf                    # Reverse proxy config
│
├── setup.sh                      # Automated setup script
├── backup.sh                     # Database backup script
├── test.js                       # Test suite
│
└── Documentation/
    ├── README.md                 # Main documentation
    ├── API_DOCUMENTATION.md      # API reference
    ├── DEPLOYMENT.md             # Production guide
    ├── SECURITY_AUDIT.md         # Security checklist
    ├── PROJECT_SUMMARY.md        # This overview
    └── GETTING_STARTED.md        # This file
```

## 🔧 Common Tasks

### Add a New Game

1. Create game engine: `src/games/yourgame.js`
2. Add Socket.IO handler in `src/server.js`
3. Create UI component: `frontend/src/components/YourGame.jsx`
4. Add route in `frontend/src/App.js`

### Customize House Edge

Edit `.env`:
```env
HOUSE_EDGE_ROULETTE=2.7
HOUSE_EDGE_BLACKJACK=0.5
HOUSE_EDGE_SLOTS=4.0
```

### Add a New Cryptocurrency

1. Update `walletManager.js` with new coin logic
2. Add RPC endpoint to `.env`
3. Update database schema for new currency
4. Add UI support in frontend

### Change Game Rules

Each game engine (`roulette.js`, `blackjack.js`, `slots.js`) has configurable parameters:

```javascript
// Example: Change blackjack rules
class BlackjackGame {
  constructor(config = {}) {
    this.dealerStandsOn = config.dealerStandsOn || 17;
    this.blackjackPayout = config.blackjackPayout || 1.5; // 3:2
    this.allowDoubleAfterSplit = config.allowDoubleAfterSplit || true;
  }
}
```

## 🐛 Troubleshooting

### "Database connection error"
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql $DATABASE_URL -c "SELECT 1"
```

### "Redis connection refused"
```bash
# Check Redis is running
redis-cli ping

# Start Redis
sudo systemctl start redis
```

### "Port 3000 already in use"
```bash
# Find process using port
lsof -i :3000

# Kill process
kill -9 <PID>
```

### "Frontend won't connect to backend"
Check CORS configuration in `src/server.js`:
```javascript
app.use(cors({
  origin: 'http://localhost:3000'
}));
```

## 📚 Learning Resources

### Understanding Provably Fair
- Read: `src/utils/provablyFair.js`
- Test: `npm run test` to see it in action
- Verify: Try manual verification with online SHA256 tool

### Game Logic
Each game engine is self-contained and well-commented:
- `src/games/roulette.js` - Start here, simplest
- `src/games/blackjack.js` - Card game logic
- `src/games/slots.js` - RNG and paylines

### Crypto Wallets
- `src/services/walletManager.js` - HD wallet generation
- Uses standard BIP39/BIP44 derivation
- Supports BTC (P2WPKH), ETH, and ERC-20

## 🚀 Next Steps

### For Developers
1. ✅ Complete this getting started guide
2. 📖 Read API_DOCUMENTATION.md
3. 🧪 Run test suite: `npm run test`
4. 🎨 Customize game UI
5. 🔧 Add new features

### For Deployment
1. ⚖️ Obtain gambling license
2. 🔒 Complete SECURITY_AUDIT.md checklist
3. 🏗️ Follow DEPLOYMENT.md
4. 🧪 Conduct penetration testing
5. 📊 Set up monitoring
6. 🚀 Launch!

## 💡 Pro Tips

1. **Use the setup script**: `./setup.sh` automates initial configuration
2. **Check logs often**: `docker-compose logs -f` shows real-time activity
3. **Test provably fair**: Verify a few game results manually to understand the system
4. **Start small**: Master one game before adding more
5. **Security first**: Review SECURITY_AUDIT.md before production

## 🤝 Getting Help

- 📖 Documentation: Check all .md files
- 🐛 Issues: GitHub Issues
- 💬 Community: Discord/Slack (set up your own)
- 📧 Email: support@your-casino.com

## 🎉 You're Ready!

Everything you need is in this repository:
- ✅ Complete backend with 3 games
- ✅ Responsive frontend
- ✅ Provably fair system
- ✅ Wallet management
- ✅ Admin dashboard
- ✅ Docker deployment
- ✅ Comprehensive documentation

**Start building now:** `./setup.sh`

Good luck with your crypto casino! 🎰
