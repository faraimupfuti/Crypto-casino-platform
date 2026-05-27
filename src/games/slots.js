const ProvablyFair = require('../utils/provablyFair');

/**
 * Slots Game Engine
 * Configurable reels, symbols, paylines, and RTP
 */

class SlotsGame {
  constructor(config = {}) {
    // Default configuration
    this.reels = config.reels || 5;
    this.rows = config.rows || 3;
    this.symbols = config.symbols || this.getDefaultSymbols();
    this.paylines = config.paylines || this.getDefaultPaylines();
    this.targetRTP = config.rtp || 96.0; // Return to Player %
  }

  /**
   * Default symbol configuration
   * weight: how often symbol appears (higher = more common)
   * payouts: multipliers for 3, 4, 5 matches
   */
  getDefaultSymbols() {
    return {
      'cherry': { 
        weight: 30, 
        payouts: { 3: 2, 4: 5, 5: 10 },
        icon: '🍒'
      },
      'lemon': { 
        weight: 25, 
        payouts: { 3: 3, 4: 7, 5: 15 },
        icon: '🍋'
      },
      'orange': { 
        weight: 20, 
        payouts: { 3: 5, 4: 10, 5: 25 },
        icon: '🍊'
      },
      'plum': { 
        weight: 15, 
        payouts: { 3: 8, 4: 15, 5: 40 },
        icon: '🍇'
      },
      'bell': { 
        weight: 8, 
        payouts: { 3: 15, 4: 30, 5: 75 },
        icon: '🔔'
      },
      'bar': { 
        weight: 5, 
        payouts: { 3: 25, 4: 50, 5: 125 },
        icon: '💎'
      },
      'seven': { 
        weight: 2, 
        payouts: { 3: 50, 4: 100, 5: 250 },
        icon: '7️⃣'
      },
      'wild': { 
        weight: 1, 
        payouts: { 3: 100, 4: 500, 5: 1000 },
        icon: '⭐',
        isWild: true
      }
    };
  }

  /**
   * Default paylines (5-reel, 3-row slots)
   * Each payline is an array of [reel, row] positions
   */
  getDefaultPaylines() {
    return [
      [[0,1], [1,1], [2,1], [3,1], [4,1]], // Middle row
      [[0,0], [1,0], [2,0], [3,0], [4,0]], // Top row
      [[0,2], [1,2], [2,2], [3,2], [4,2]], // Bottom row
      [[0,0], [1,1], [2,2], [3,1], [4,0]], // V shape
      [[0,2], [1,1], [2,0], [3,1], [4,2]], // Inverted V
      [[0,1], [1,0], [2,0], [3,0], [4,1]], // W shape
      [[0,1], [1,2], [2,2], [3,2], [4,1]], // M shape
      [[0,0], [1,0], [2,1], [3,2], [4,2]], // Diagonal down
      [[0,2], [1,2], [2,1], [3,0], [4,0]], // Diagonal up
      [[0,1], [1,2], [2,1], [3,0], [4,1]]  // Zigzag
    ];
  }

  /**
   * Generate weighted reel strip
   */
  generateReelStrip() {
    const strip = [];
    const symbolNames = Object.keys(this.symbols);
    
    for (const symbolName of symbolNames) {
      const weight = this.symbols[symbolName].weight;
      for (let i = 0; i < weight; i++) {
        strip.push(symbolName);
      }
    }
    
    return strip;
  }

  /**
   * Spin the slots using provably fair system
   */
  spin(serverSeed, clientSeed, nonce) {
    const reelStrip = this.generateReelStrip();
    const reelStripSize = reelStrip.length;
    
    // Generate random positions for each reel
    const positions = ProvablyFair.generateNumbers(
      serverSeed, 
      clientSeed, 
      nonce, 
      this.reels, 
      reelStripSize
    );

    // Build the visible grid
    const grid = [];
    for (let reel = 0; reel < this.reels; reel++) {
      const column = [];
      for (let row = 0; row < this.rows; row++) {
        const stripPosition = (positions[reel] + row) % reelStripSize;
        column.push(reelStrip[stripPosition]);
      }
      grid.push(column);
    }

    return grid;
  }

  /**
   * Check paylines and calculate winnings
   */
  evaluateWin(grid, betPerLine) {
    const wins = [];
    let totalPayout = 0;

    for (let lineIndex = 0; lineIndex < this.paylines.length; lineIndex++) {
      const payline = this.paylines[lineIndex];
      const symbols = [];
      
      // Get symbols on this payline
      for (const [reel, row] of payline) {
        symbols.push(grid[reel][row]);
      }

      // Check for wins
      const lineWin = this.checkLineWin(symbols, betPerLine);
      if (lineWin.payout > 0) {
        wins.push({
          lineIndex,
          symbols: lineWin.symbols,
          count: lineWin.count,
          payout: lineWin.payout
        });
        totalPayout += lineWin.payout;
      }
    }

    return {
      wins,
      totalPayout,
      hasWin: totalPayout > 0
    };
  }

  /**
   * Check a single payline for wins
   */
  checkLineWin(symbols, betAmount) {
    let matchingSymbol = symbols[0];
    let matchCount = 1;

    // Count consecutive matching symbols (left to right)
    for (let i = 1; i < symbols.length; i++) {
      const currentSymbol = symbols[i];
      const isWild = this.symbols[currentSymbol]?.isWild;
      const matchIsWild = this.symbols[matchingSymbol]?.isWild;

      if (currentSymbol === matchingSymbol || isWild || matchIsWild) {
        // Wild substitution logic
        if (isWild && !matchIsWild) {
          // Current is wild, keep matching symbol
        } else if (!isWild && matchIsWild) {
          // Matching symbol was wild, switch to current
          matchingSymbol = currentSymbol;
        }
        matchCount++;
      } else {
        break;
      }
    }

    // Get payout for this win
    if (matchCount >= 3) {
      const symbolConfig = this.symbols[matchingSymbol];
      const multiplier = symbolConfig.payouts[matchCount] || 0;
      return {
        symbols: matchingSymbol,
        count: matchCount,
        payout: betAmount * multiplier
      };
    }

    return { symbols: null, count: 0, payout: 0 };
  }

  /**
   * Play a complete spin
   */
  playSpin(serverSeed, clientSeed, nonce, betPerLine, activePaylines = null) {
    // Validate bet
    if (betPerLine <= 0) {
      throw new Error('Bet per line must be positive');
    }

    // Use all paylines if not specified
    const paylinesToUse = activePaylines || this.paylines.length;
    const totalBet = betPerLine * paylinesToUse;

    // Spin the reels
    const grid = this.spin(serverSeed, clientSeed, nonce);

    // Evaluate wins (only on active paylines)
    const activePaylines_subset = this.paylines.slice(0, paylinesToUse);
    const originalPaylines = this.paylines;
    this.paylines = activePaylines_subset;
    
    const result = this.evaluateWin(grid, betPerLine);
    
    this.paylines = originalPaylines; // Restore

    return {
      grid,
      totalBet,
      betPerLine,
      activePaylines: paylinesToUse,
      ...result,
      netProfit: result.totalPayout - totalBet
    };
  }

  /**
   * Get visual representation of grid
   */
  visualizeGrid(grid) {
    let display = '\n';
    for (let row = 0; row < this.rows; row++) {
      for (let reel = 0; reel < this.reels; reel++) {
        const symbolName = grid[reel][row];
        const icon = this.symbols[symbolName].icon;
        display += `${icon} `;
      }
      display += '\n';
    }
    return display;
  }

  /**
   * Calculate theoretical RTP
   */
  calculateTheoreticalRTP() {
    // This is a simplified calculation
    // Real RTP calculation requires millions of simulations
    let totalWeight = 0;
    let weightedPayout = 0;

    for (const symbolName in this.symbols) {
      const symbol = this.symbols[symbolName];
      totalWeight += symbol.weight;
      
      // Average payout across all match lengths
      const avgPayout = Object.values(symbol.payouts).reduce((a, b) => a + b, 0) / 
                       Object.keys(symbol.payouts).length;
      weightedPayout += symbol.weight * avgPayout;
    }

    return (weightedPayout / totalWeight) * 100;
  }
}

module.exports = SlotsGame;
