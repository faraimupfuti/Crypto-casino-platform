require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');

const RouletteGame = require('./games/roulette');
const BlackjackGame = require('./games/blackjack');
const SlotsGame = require('./games/slots');
const ProvablyFair = require('./utils/provablyFair');
const WalletManager = require('./services/walletManager');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Mount admin routes
app.use('/api/admin', adminRoutes);

// Initialize games
const rouletteEuropean = new RouletteGame('european');
const rouletteAmerican = new RouletteGame('american');
const blackjack = new BlackjackGame();
const slots = new SlotsGame({
  rtp: parseFloat(process.env.HOUSE_EDGE_SLOTS) || 96.0
});

// Initialize wallet manager
const walletManager = new WalletManager({
  ethRpcUrl: process.env.ETH_RPC_URL,
  usdtContractAddress: process.env.USDT_CONTRACT_ADDRESS
});

// In-memory storage (replace with database in production)
const activeSessions = new Map();
const userSeeds = new Map();

// ==================== REST API Routes ====================

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Generate new seed pair for user
app.post('/api/seed/new', async (req, res) => {
  try {
    const { userId } = req.body;
    
    const serverSeed = ProvablyFair.generateServerSeed();
    const serverSeedHash = ProvablyFair.hashServerSeed(serverSeed);
    const clientSeed = ProvablyFair.generateClientSeed();

    userSeeds.set(userId, {
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce: 0,
      createdAt: Date.now()
    });

    res.json({
      serverSeedHash,
      clientSeed,
      nonce: 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update client seed
app.post('/api/seed/update-client', async (req, res) => {
  try {
    const { userId, clientSeed } = req.body;
    
    const seeds = userSeeds.get(userId);
    if (!seeds) {
      return res.status(404).json({ error: 'No active seeds found' });
    }

    seeds.clientSeed = clientSeed;
    userSeeds.set(userId, seeds);

    res.json({ success: true, clientSeed });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reveal server seed and rotate
app.post('/api/seed/reveal', async (req, res) => {
  try {
    const { userId } = req.body;
    
    const oldSeeds = userSeeds.get(userId);
    if (!oldSeeds) {
      return res.status(404).json({ error: 'No active seeds found' });
    }

    // Generate new seed pair
    const newServerSeed = ProvablyFair.generateServerSeed();
    const newServerSeedHash = ProvablyFair.hashServerSeed(newServerSeed);

    // Store new seeds
    userSeeds.set(userId, {
      serverSeed: newServerSeed,
      serverSeedHash: newServerSeedHash,
      clientSeed: oldSeeds.clientSeed,
      nonce: 0,
      createdAt: Date.now()
    });

    // Return old server seed for verification
    res.json({
      revealedServerSeed: oldSeeds.serverSeed,
      newServerSeedHash,
      totalBetsWithOldSeed: oldSeeds.nonce
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Wallet endpoints
app.post('/api/wallet/create', async (req, res) => {
  try {
    const { userId } = req.body;
    
    // In production, derive from master seed using user index
    const mnemonic = walletManager.generateMnemonic();
    const wallets = walletManager.deriveWallets(mnemonic, parseInt(userId.slice(-4), 16));

    // Store securely in database (encrypted)
    // For demo, just return addresses
    res.json({
      btc: wallets.btc.address,
      eth: wallets.eth.address,
      usdt: wallets.usdt.address
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/wallet/balance/:userId/:currency', async (req, res) => {
  try {
    const { userId, currency } = req.params;
    
    // Get user's wallet address from database
    // For demo, using a placeholder
    const address = 'YOUR_WALLET_ADDRESS';

    let balance;
    switch (currency.toUpperCase()) {
      case 'BTC':
        balance = await walletManager.getBitcoinBalance(address);
        break;
      case 'ETH':
        balance = await walletManager.getEthereumBalance(address);
        break;
      case 'USDT':
        balance = await walletManager.getUSDTBalance(address);
        break;
      default:
        return res.status(400).json({ error: 'Unsupported currency' });
    }

    res.json({ currency, balance });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== Socket.IO Game Handlers ====================

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Roulette
  socket.on('roulette:place-bet', async (data) => {
    try {
      const { userId, bets, variant } = data;
      
      const game = variant === 'american' ? rouletteAmerican : rouletteEuropean;
      
      // Validate all bets
      for (const bet of bets) {
        const validation = game.validateBet(bet);
        if (!validation.valid) {
          return socket.emit('error', { message: validation.error });
        }
      }

      // Get user seeds
      let seeds = userSeeds.get(userId);
      if (!seeds) {
        // Initialize if not exists
        const serverSeed = ProvablyFair.generateServerSeed();
        seeds = {
          serverSeed,
          serverSeedHash: ProvablyFair.hashServerSeed(serverSeed),
          clientSeed: ProvablyFair.generateClientSeed(),
          nonce: 0
        };
        userSeeds.set(userId, seeds);
      }

      // Spin
      const spinResult = game.spin(seeds.serverSeed, seeds.clientSeed, seeds.nonce);
      const gameResult = game.processBets(bets, spinResult);

      // Increment nonce
      seeds.nonce++;
      userSeeds.set(userId, seeds);

      // Emit result
      socket.emit('roulette:result', {
        ...gameResult,
        serverSeedHash: seeds.serverSeedHash,
        clientSeed: seeds.clientSeed,
        nonce: seeds.nonce - 1
      });

    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // Blackjack
  socket.on('blackjack:start', async (data) => {
    try {
      const { userId, betAmount } = data;

      let seeds = userSeeds.get(userId);
      if (!seeds) {
        const serverSeed = ProvablyFair.generateServerSeed();
        seeds = {
          serverSeed,
          serverSeedHash: ProvablyFair.hashServerSeed(serverSeed),
          clientSeed: ProvablyFair.generateClientSeed(),
          nonce: 0
        };
        userSeeds.set(userId, seeds);
      }

      // Deal initial cards
      const gameState = blackjack.playHand(seeds.serverSeed, seeds.clientSeed, seeds.nonce, []);
      
      // Store session
      activeSessions.set(socket.id, {
        userId,
        gameType: 'blackjack',
        betAmount,
        serverSeed: seeds.serverSeed,
        clientSeed: seeds.clientSeed,
        nonce: seeds.nonce,
        playerHand: gameState.playerHand,
        dealerUpCard: gameState.dealerUpCard
      });

      seeds.nonce++;
      userSeeds.set(userId, seeds);

      socket.emit('blackjack:initial', {
        playerHand: gameState.playerHand,
        playerValue: gameState.playerValue,
        dealerUpCard: gameState.dealerUpCard,
        availableActions: blackjack.getAvailableActions(gameState.playerHand)
      });

    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('blackjack:action', async (data) => {
    try {
      const { action } = data;
      const session = activeSessions.get(socket.id);
      
      if (!session) {
        return socket.emit('error', { message: 'No active game' });
      }

      // Process action
      session.actions = session.actions || [];
      session.actions.push(action);

      const result = blackjack.playHand(
        session.serverSeed,
        session.clientSeed,
        session.nonce,
        session.actions
      );

      // Check if game is over
      if (result.result || action === 'stand') {
        const payout = blackjack.calculatePayout(session.betAmount, result.result, result.doubled);
        
        socket.emit('blackjack:result', {
          ...result,
          payout,
          betAmount: session.betAmount
        });

        activeSessions.delete(socket.id);
      } else {
        // Game continues
        socket.emit('blackjack:update', {
          playerHand: result.playerHand,
          playerValue: result.playerValue,
          availableActions: blackjack.getAvailableActions(result.playerHand, !result.doubled)
        });
      }

    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // Slots
  socket.on('slots:spin', async (data) => {
    try {
      const { userId, betPerLine, activePaylines } = data;

      let seeds = userSeeds.get(userId);
      if (!seeds) {
        const serverSeed = ProvablyFair.generateServerSeed();
        seeds = {
          serverSeed,
          serverSeedHash: ProvablyFair.hashServerSeed(serverSeed),
          clientSeed: ProvablyFair.generateClientSeed(),
          nonce: 0
        };
        userSeeds.set(userId, seeds);
      }

      const result = slots.playSpin(
        seeds.serverSeed,
        seeds.clientSeed,
        seeds.nonce,
        betPerLine,
        activePaylines
      );

      seeds.nonce++;
      userSeeds.set(userId, seeds);

      socket.emit('slots:result', {
        ...result,
        gridDisplay: slots.visualizeGrid(result.grid),
        serverSeedHash: seeds.serverSeedHash,
        clientSeed: seeds.clientSeed,
        nonce: seeds.nonce - 1
      });

    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    activeSessions.delete(socket.id);
  });
});

// ==================== Start Server ====================

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🎰 Crypto Casino Platform running on port ${PORT}`);
  console.log(`📊 Game Stats:`);
  console.log(`   - Roulette European House Edge: ${rouletteEuropean.getHouseEdge()}%`);
  console.log(`   - Roulette American House Edge: ${rouletteAmerican.getHouseEdge()}%`);
  console.log(`   - Slots RTP: ${slots.targetRTP}%`);
});

module.exports = { app, server, io };
