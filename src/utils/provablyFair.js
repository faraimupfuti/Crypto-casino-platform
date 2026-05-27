const crypto = require('crypto');

/**
 * Provably Fair System
 * 
 * How it works:
 * 1. Server generates a secret seed and shares its hash with player
 * 2. Player provides their own seed (client seed)
 * 3. Game result is generated from: server_seed + client_seed + nonce
 * 4. After game, server reveals seed so player can verify fairness
 */

class ProvablyFair {
  /**
   * Generate a random server seed
   */
  static generateServerSeed() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Create SHA256 hash of server seed
   */
  static hashServerSeed(serverSeed) {
    return crypto.createHash('sha256').update(serverSeed).digest('hex');
  }

  /**
   * Generate random number for game using provably fair algorithm
   * @param {string} serverSeed - Secret server seed
   * @param {string} clientSeed - Player's seed
   * @param {number} nonce - Incrementing number for each bet
   * @param {number} max - Maximum value (exclusive)
   * @returns {number} Random number between 0 and max-1
   */
  static generateNumber(serverSeed, clientSeed, nonce, max = 37) {
    // Combine seeds and nonce
    const combined = `${serverSeed}:${clientSeed}:${nonce}`;
    
    // Create HMAC-SHA256 hash
    const hash = crypto
      .createHmac('sha256', serverSeed)
      .update(`${clientSeed}:${nonce}`)
      .digest('hex');

    // Convert first 8 characters of hash to number
    const subHash = hash.substring(0, 8);
    const decimal = parseInt(subHash, 16);
    
    // Return number in range [0, max)
    return decimal % max;
  }

  /**
   * Generate multiple random numbers (for slots reels)
   */
  static generateNumbers(serverSeed, clientSeed, nonce, count, max) {
    const numbers = [];
    for (let i = 0; i < count; i++) {
      const number = this.generateNumber(serverSeed, clientSeed, nonce + i, max);
      numbers.push(number);
    }
    return numbers;
  }

  /**
   * Verify a game result
   */
  static verify(serverSeed, clientSeed, nonce, expectedResult, max) {
    const result = this.generateNumber(serverSeed, clientSeed, nonce, max);
    return result === expectedResult;
  }

  /**
   * Generate a client seed (for demo/testing)
   */
  static generateClientSeed() {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Create a verifiable game result object
   */
  static createGameResult(serverSeed, clientSeed, nonce, gameType, gameSpecificData) {
    return {
      serverSeedHash: this.hashServerSeed(serverSeed),
      clientSeed,
      nonce,
      gameType,
      ...gameSpecificData,
      verifiable: true,
      timestamp: Date.now()
    };
  }
}

module.exports = ProvablyFair;
