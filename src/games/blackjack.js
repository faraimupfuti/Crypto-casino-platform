const ProvablyFair = require('../utils/provablyFair');

/**
 * Blackjack Game Engine
 * Standard casino rules: dealer stands on 17, blackjack pays 3:2
 */

class BlackjackGame {
  constructor() {
    this.suits = ['♠', '♥', '♦', '♣'];
    this.ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    this.deckSize = 52;
  }

  /**
   * Generate a shuffled deck using provably fair system
   */
  shuffleDeck(serverSeed, clientSeed, nonce) {
    const deck = [];
    
    // Create ordered deck
    for (let suit of this.suits) {
      for (let rank of this.ranks) {
        deck.push({ rank, suit });
      }
    }

    // Fisher-Yates shuffle using provably fair random
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = ProvablyFair.generateNumber(serverSeed, clientSeed, nonce + i, i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
  }

  /**
   * Get card value
   */
  getCardValue(card, currentTotal = 0) {
    if (card.rank === 'A') {
      // Ace is 11 unless it would bust, then it's 1
      return (currentTotal + 11 <= 21) ? 11 : 1;
    }
    if (['J', 'Q', 'K'].includes(card.rank)) {
      return 10;
    }
    return parseInt(card.rank);
  }

  /**
   * Calculate hand value
   */
  calculateHandValue(hand) {
    let total = 0;
    let aces = 0;

    // Count aces separately
    for (const card of hand) {
      if (card.rank === 'A') {
        aces++;
      } else {
        total += this.getCardValue(card);
      }
    }

    // Add aces optimally
    for (let i = 0; i < aces; i++) {
      if (total + 11 <= 21) {
        total += 11;
      } else {
        total += 1;
      }
    }

    return total;
  }

  /**
   * Check if hand is blackjack (21 with 2 cards)
   */
  isBlackjack(hand) {
    return hand.length === 2 && this.calculateHandValue(hand) === 21;
  }

  /**
   * Check if hand is bust
   */
  isBust(hand) {
    return this.calculateHandValue(hand) > 21;
  }

  /**
   * Dealer's turn logic
   */
  playDealerHand(deck, dealerHand, cardIndex) {
    const hand = [...dealerHand];
    let index = cardIndex;

    // Dealer hits on 16, stands on 17+
    while (this.calculateHandValue(hand) < 17) {
      hand.push(deck[index++]);
    }

    return { hand, cardsUsed: index - cardIndex };
  }

  /**
   * Play a complete blackjack hand
   */
  playHand(serverSeed, clientSeed, nonce, playerActions = []) {
    const deck = this.shuffleDeck(serverSeed, clientSeed, nonce);
    
    // Initial deal: player, dealer, player, dealer
    const playerHand = [deck[0], deck[2]];
    const dealerHand = [deck[1], deck[3]];
    let cardIndex = 4;

    // Game state
    const gameState = {
      playerHand: [...playerHand],
      dealerHand: [...dealerHand],
      dealerUpCard: dealerHand[0],
      playerValue: this.calculateHandValue(playerHand),
      actions: []
    };

    // Check for blackjacks
    const playerBlackjack = this.isBlackjack(playerHand);
    const dealerBlackjack = this.isBlackjack(dealerHand);

    if (playerBlackjack || dealerBlackjack) {
      return {
        ...gameState,
        dealerHand,
        dealerValue: this.calculateHandValue(dealerHand),
        result: this.determineWinner(playerHand, dealerHand),
        playerBlackjack,
        dealerBlackjack
      };
    }

    // Process player actions
    for (const action of playerActions) {
      if (action === 'hit') {
        gameState.playerHand.push(deck[cardIndex++]);
        gameState.actions.push('hit');
        
        if (this.isBust(gameState.playerHand)) {
          return {
            ...gameState,
            playerValue: this.calculateHandValue(gameState.playerHand),
            result: 'dealer_win',
            playerBust: true
          };
        }
      } else if (action === 'stand') {
        gameState.actions.push('stand');
        break;
      } else if (action === 'double') {
        gameState.playerHand.push(deck[cardIndex++]);
        gameState.actions.push('double');
        gameState.doubled = true;
        break;
      }
    }

    // Dealer's turn
    const dealerResult = this.playDealerHand(deck, dealerHand, cardIndex);
    const finalDealerHand = dealerResult.hand;

    return {
      ...gameState,
      playerValue: this.calculateHandValue(gameState.playerHand),
      dealerHand: finalDealerHand,
      dealerValue: this.calculateHandValue(finalDealerHand),
      result: this.determineWinner(gameState.playerHand, finalDealerHand),
      dealerBust: this.isBust(finalDealerHand)
    };
  }

  /**
   * Determine winner
   */
  determineWinner(playerHand, dealerHand) {
    const playerValue = this.calculateHandValue(playerHand);
    const dealerValue = this.calculateHandValue(dealerHand);
    const playerBlackjack = this.isBlackjack(playerHand);
    const dealerBlackjack = this.isBlackjack(dealerHand);

    // Blackjack checks
    if (playerBlackjack && !dealerBlackjack) return 'player_blackjack';
    if (dealerBlackjack && !playerBlackjack) return 'dealer_win';
    if (playerBlackjack && dealerBlackjack) return 'push';

    // Bust checks
    if (playerValue > 21) return 'dealer_win';
    if (dealerValue > 21) return 'player_win';

    // Compare values
    if (playerValue > dealerValue) return 'player_win';
    if (dealerValue > playerValue) return 'dealer_win';
    return 'push';
  }

  /**
   * Calculate payout
   */
  calculatePayout(betAmount, result, doubled = false) {
    const actualBet = doubled ? betAmount * 2 : betAmount;

    switch (result) {
      case 'player_blackjack':
        return betAmount * 2.5; // 3:2 payout
      case 'player_win':
        return actualBet * 2; // 1:1 + original bet
      case 'push':
        return actualBet; // Return bet
      case 'dealer_win':
        return 0;
      default:
        return 0;
    }
  }

  /**
   * Get available actions for current hand
   */
  getAvailableActions(playerHand, canDouble = true) {
    const actions = ['hit', 'stand'];
    
    // Can only double on first two cards
    if (playerHand.length === 2 && canDouble) {
      actions.push('double');
    }

    // Can only split pairs (not implemented yet)
    // if (playerHand.length === 2 && playerHand[0].rank === playerHand[1].rank) {
    //   actions.push('split');
    // }

    return actions;
  }
}

module.exports = BlackjackGame;
