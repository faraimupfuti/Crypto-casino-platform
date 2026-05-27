const express = require('express');
const router = express.Router();

/**
 * Admin API Routes
 * Protected by admin authentication middleware
 */

// Middleware to verify admin token
const authenticateAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  // In production, verify JWT token and check admin role
  // For now, simple token check
  if (token !== process.env.ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  next();
};

// Apply admin authentication to all routes
router.use(authenticateAdmin);

/**
 * GET /api/admin/stats
 * Get platform-wide statistics
 */
router.get('/stats', async (req, res) => {
  try {
    // In production, query from database
    // This is example data
    const stats = {
      totalUsers: 10542,
      activeUsers: 234, // Active in last 24h
      totalBets: 1234567,
      totalWagered: 5678901.23,
      totalPaidOut: 5432100.45,
      houseProfit: 246800.78,
      currencies: {
        BTC: 12.3456,
        ETH: 234.5678,
        USDT: 50000
      },
      gameStats: {
        roulette: {
          totalBets: 456789,
          totalWagered: 2345678.90,
          houseEdge: 2.7
        },
        blackjack: {
          totalBets: 234567,
          totalWagered: 1234567.89,
          houseEdge: 0.5
        },
        slots: {
          totalBets: 543211,
          totalWagered: 2098654.44,
          houseEdge: 4.0
        }
      }
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/admin/recent-bets
 * Get recent bets across platform
 */
router.get('/recent-bets', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    
    // In production, query from database
    // SELECT * FROM bets ORDER BY created_at DESC LIMIT ?
    const recentBets = [
      {
        id: 'bet_1',
        userId: 'user_abc123',
        gameType: 'roulette',
        betAmount: 10,
        payout: 360,
        result: 'win',
        currency: 'BTC',
        timestamp: Date.now() - 60000
      },
      {
        id: 'bet_2',
        userId: 'user_xyz789',
        gameType: 'blackjack',
        betAmount: 50,
        payout: 0,
        result: 'lose',
        currency: 'ETH',
        timestamp: Date.now() - 120000
      }
      // ... more bets
    ];

    res.json(recentBets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/admin/recent-withdrawals
 * Get pending and recent withdrawals
 */
router.get('/recent-withdrawals', async (req, res) => {
  try {
    const status = req.query.status || 'all'; // pending, confirmed, all
    
    // In production, query from database
    const withdrawals = [
      {
        id: 'withdraw_1',
        userId: 'user_abc123',
        currency: 'BTC',
        amount: 0.5,
        address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
        status: 'pending',
        timestamp: Date.now() - 300000
      },
      {
        id: 'withdraw_2',
        userId: 'user_def456',
        currency: 'ETH',
        amount: 2.5,
        address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
        status: 'pending',
        timestamp: Date.now() - 600000
      }
    ];

    res.json(withdrawals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/admin/withdrawal/approve
 * Approve a pending withdrawal
 */
router.post('/withdrawal/approve', async (req, res) => {
  try {
    const { withdrawalId } = req.body;

    if (!withdrawalId) {
      return res.status(400).json({ error: 'Withdrawal ID required' });
    }

    // In production:
    // 1. Get withdrawal from database
    // 2. Verify withdrawal is pending
    // 3. Process blockchain transaction
    // 4. Update withdrawal status
    // 5. Update user balance

    res.json({
      success: true,
      withdrawalId,
      status: 'processing',
      message: 'Withdrawal approved and processing'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/admin/withdrawal/reject
 * Reject a pending withdrawal
 */
router.post('/withdrawal/reject', async (req, res) => {
  try {
    const { withdrawalId, reason } = req.body;

    if (!withdrawalId) {
      return res.status(400).json({ error: 'Withdrawal ID required' });
    }

    // In production:
    // 1. Get withdrawal from database
    // 2. Update status to rejected
    // 3. Return funds to user balance
    // 4. Notify user

    res.json({
      success: true,
      withdrawalId,
      status: 'rejected',
      reason
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/admin/health
 * Detailed system health check
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      server: 'healthy',
      database: 'healthy',
      redis: 'healthy',
      blockchain: {
        BTC: 'healthy',
        ETH: 'healthy'
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: Date.now()
    };

    // In production, actually check each service
    // Check database connection
    // Check Redis connection
    // Check blockchain RPC endpoints

    res.json(health);
  } catch (error) {
    res.status(500).json({
      server: 'unhealthy',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/users
 * Get user list with pagination
 */
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    // In production, query from database
    const users = {
      total: 10542,
      page,
      limit,
      users: [
        {
          id: 'user_abc123',
          username: 'player1',
          email: 'player1@example.com',
          kycVerified: true,
          totalWagered: 5678.90,
          totalWon: 4321.12,
          createdAt: '2024-01-15'
        }
        // ... more users
      ]
    };

    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/admin/user/:userId
 * Get detailed user information
 */
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // In production, query from database
    const userDetails = {
      id: userId,
      username: 'player1',
      email: 'player1@example.com',
      kycVerified: true,
      twoFactorEnabled: false,
      createdAt: '2024-01-15',
      lastLogin: '2024-03-20',
      wallets: {
        BTC: { balance: 0.05, locked: 0.01 },
        ETH: { balance: 1.25, locked: 0 },
        USDT: { balance: 1000, locked: 50 }
      },
      stats: {
        totalBets: 1234,
        totalWagered: 5678.90,
        totalWon: 4321.12,
        netProfit: -1357.78,
        favoriteGame: 'roulette'
      },
      recentActivity: [
        {
          type: 'bet',
          game: 'roulette',
          amount: 10,
          result: 'win',
          timestamp: Date.now() - 300000
        }
      ]
    };

    res.json(userDetails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/admin/user/:userId/suspend
 * Suspend user account
 */
router.post('/user/:userId/suspend', async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    // In production:
    // 1. Update user is_active to false
    // 2. Log suspension reason
    // 3. Notify user
    // 4. Cancel pending bets

    res.json({
      success: true,
      userId,
      status: 'suspended',
      reason
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/admin/seed/rotate-all
 * Rotate server seeds for all users
 */
router.post('/seed/rotate-all', async (req, res) => {
  try {
    // In production:
    // 1. Get all active seeds
    // 2. Reveal old seeds
    // 3. Generate new seeds
    // 4. Update database

    res.json({
      success: true,
      rotatedCount: 10542,
      message: 'All server seeds rotated successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/admin/backup/manual
 * Trigger manual database backup
 */
router.post('/backup/manual', async (req, res) => {
  try {
    // In production, trigger backup script
    const timestamp = new Date().toISOString();
    
    res.json({
      success: true,
      timestamp,
      message: 'Backup initiated',
      estimatedTime: '5-10 minutes'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/admin/reports/daily
 * Get daily performance report
 */
router.get('/reports/daily', async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];

    const report = {
      date,
      newUsers: 45,
      activeUsers: 234,
      totalBets: 5678,
      totalWagered: 45678.90,
      totalPaidOut: 43210.12,
      houseProfit: 2468.78,
      topGames: [
        { game: 'roulette', bets: 2345, wagered: 23456.78 },
        { game: 'slots', bets: 1987, wagered: 15432.10 },
        { game: 'blackjack', bets: 1346, wagered: 6790.02 }
      ]
    };

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
