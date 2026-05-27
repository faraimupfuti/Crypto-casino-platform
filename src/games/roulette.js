const ProvablyFair = require('../utils/provablyFair');

/**
 * Roulette Game Engine
 * Supports European (0-36) and American (0-36 + 00) roulette
 */

class RouletteGame {
  constructor(variant = 'european') {
    this.variant = variant; // 'european' or 'american'
    this.maxNumber = variant === 'european' ? 37 : 38; // 0-36 or 0-37(00)
    
    // Roulette number properties
    this.redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
    this.blackNumbers = [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35];
  }

  /**
   * Spin the roulette wheel using provably fair system
   */
  spin(serverSeed, clientSeed, nonce) {
    const result = ProvablyFair.generateNumber(serverSeed, clientSeed, nonce, this.maxNumber);
    
    return {
      number: result,
      color: this.getColor(result),
      isEven: result !== 0 && result !== 37 && result % 2 === 0,
      isOdd: result !== 0 && result !== 37 && result % 2 === 1,
      isLow: result >= 1 && result <= 18,
      isHigh: result >= 19 && result <= 36,
      dozen: this.getDozen(result),
      column: this.getColumn(result)
    };
  }

  /**
   * Get color of number
   */
  getColor(number) {
    if (number === 0 || number === 37) return 'green'; // 0 and 00
    if (this.redNumbers.includes(number)) return 'red';
    if (this.blackNumbers.includes(number)) return 'black';
    return 'green';
  }

  /**
   * Get dozen (1-12, 13-24, 25-36)
   */
  getDozen(number) {
    if (number === 0 || number === 37) return null;
    if (number <= 12) return 1;
    if (number <= 24) return 2;
    return 3;
  }

  /**
   * Get column (1st, 2nd, 3rd)
   */
  getColumn(number) {
    if (number === 0 || number === 37) return null;
    return ((number - 1) % 3) + 1;
  }

  /**
   * Calculate payout for a bet
   * @param {Object} bet - { type, value, amount }
   * @param {Object} result - Spin result
   * @returns {number} - Payout amount (includes original bet)
   */
  calculatePayout(bet, result) {
    const { type, value, amount } = bet;
    const { number, color, isEven, isOdd, isLow, isHigh, dozen, column } = result;

    // Straight up (single number)
    if (type === 'straight' && value === number) {
      return amount * 36; // 35:1 + original bet
    }

    // Color (red/black)
    if (type === 'color' && value === color && color !== 'green') {
      return amount * 2; // 1:1 + original bet
    }

    // Even/Odd
    if (type === 'even' && isEven) return amount * 2;
    if (type === 'odd' && isOdd) return amount * 2;

    // Low/High
    if (type === 'low' && isLow) return amount * 2;
    if (type === 'high' && isHigh) return amount * 2;

    // Dozen
    if (type === 'dozen' && value === dozen) {
      return amount * 3; // 2:1 + original bet
    }

    // Column
    if (type === 'column' && value === column) {
      return amount * 3; // 2:1 + original bet
    }

    // Split (two adjacent numbers)
    if (type === 'split' && value.includes(number)) {
      return amount * 18; // 17:1 + original bet
    }

    // Street (three numbers in a row)
    if (type === 'street' && value.includes(number)) {
      return amount * 12; // 11:1 + original bet
    }

    // Corner (four numbers)
    if (type === 'corner' && value.includes(number)) {
      return amount * 9; // 8:1 + original bet
    }

    // Line (six numbers)
    if (type === 'line' && value.includes(number)) {
      return amount * 6; // 5:1 + original bet
    }

    // No win
    return 0;
  }

  /**
   * Process multiple bets on a single spin
   */
  processBets(bets, spinResult) {
    let totalPayout = 0;
    const betResults = [];

    for (const bet of bets) {
      const payout = this.calculatePayout(bet, spinResult);
      totalPayout += payout;
      
      betResults.push({
        ...bet,
        payout,
        won: payout > 0
      });
    }

    return {
      spinResult,
      bets: betResults,
      totalPayout,
      totalWagered: bets.reduce((sum, bet) => sum + bet.amount, 0),
      netProfit: totalPayout - bets.reduce((sum, bet) => sum + bet.amount, 0)
    };
  }

  /**
   * Validate bet
   */
  validateBet(bet) {
    const { type, value, amount } = bet;

    if (amount <= 0) {
      return { valid: false, error: 'Bet amount must be positive' };
    }

    // Validate bet type and value
    switch (type) {
      case 'straight':
        if (value < 0 || value >= this.maxNumber) {
          return { valid: false, error: 'Invalid number for straight bet' };
        }
        break;
      
      case 'color':
        if (!['red', 'black'].includes(value)) {
          return { valid: false, error: 'Color must be red or black' };
        }
        break;
      
      case 'even':
      case 'odd':
      case 'low':
      case 'high':
        // These don't need a value
        break;
      
      case 'dozen':
        if (![1, 2, 3].includes(value)) {
          return { valid: false, error: 'Dozen must be 1, 2, or 3' };
        }
        break;
      
      case 'column':
        if (![1, 2, 3].includes(value)) {
          return { valid: false, error: 'Column must be 1, 2, or 3' };
        }
        break;
      
      default:
        return { valid: false, error: 'Invalid bet type' };
    }

    return { valid: true };
  }

  /**
   * Get house edge for this variant
   */
  getHouseEdge() {
    return this.variant === 'european' ? 2.7 : 5.26; // %
  }
}

module.exports = RouletteGame;
