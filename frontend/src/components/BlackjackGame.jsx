import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './Blackjack.css';

const BlackjackGame = ({ socket, userId, balance, currency, onBalanceUpdate }) => {
  const [betAmount, setBetAmount] = useState(10);
  const [gameState, setGameState] = useState('betting'); // betting, playing, result
  const [playerHand, setPlayerHand] = useState([]);
  const [dealerHand, setDealerHand] = useState([]);
  const [dealerUpCard, setDealerUpCard] = useState(null);
  const [playerValue, setPlayerValue] = useState(0);
  const [dealerValue, setDealerValue] = useState(0);
  const [availableActions, setAvailableActions] = useState([]);
  const [result, setResult] = useState(null);
  const [payout, setPayout] = useState(0);

  useEffect(() => {
    if (!socket) return;

    socket.on('blackjack:initial', (data) => {
      setGameState('playing');
      setPlayerHand(data.playerHand);
      setDealerUpCard(data.dealerUpCard);
      setPlayerValue(data.playerValue);
      setAvailableActions(data.availableActions);
    });

    socket.on('blackjack:update', (data) => {
      setPlayerHand(data.playerHand);
      setPlayerValue(data.playerValue);
      setAvailableActions(data.availableActions);
    });

    socket.on('blackjack:result', (data) => {
      setGameState('result');
      setPlayerHand(data.playerHand);
      setDealerHand(data.dealerHand);
      setPlayerValue(data.playerValue);
      setDealerValue(data.dealerValue);
      setResult(data.result);
      setPayout(data.payout);
      
      // Update balance
      onBalanceUpdate(balance - data.betAmount + data.payout);

      // Reset after 5 seconds
      setTimeout(() => {
        setGameState('betting');
        setPlayerHand([]);
        setDealerHand([]);
        setDealerUpCard(null);
        setResult(null);
      }, 5000);
    });

    return () => {
      socket.off('blackjack:initial');
      socket.off('blackjack:update');
      socket.off('blackjack:result');
    };
  }, [socket, balance]);

  const startGame = () => {
    if (betAmount > balance) {
      alert('Insufficient balance');
      return;
    }

    if (betAmount <= 0) {
      alert('Invalid bet amount');
      return;
    }

    socket.emit('blackjack:start', {
      userId,
      betAmount
    });
  };

  const performAction = (action) => {
    socket.emit('blackjack:action', { action });
  };

  const renderCard = (card) => {
    if (!card) return null;
    
    const suitColors = {
      '♥': 'red',
      '♦': 'red',
      '♠': 'black',
      '♣': 'black'
    };

    return (
      <motion.div 
        className={`card ${suitColors[card.suit]}`}
        initial={{ rotateY: 180, scale: 0.8 }}
        animate={{ rotateY: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="card-rank">{card.rank}</div>
        <div className="card-suit">{card.suit}</div>
      </motion.div>
    );
  };

  const getResultMessage = () => {
    switch (result) {
      case 'player_blackjack':
        return '🎉 BLACKJACK! You win!';
      case 'player_win':
        return '✅ You win!';
      case 'dealer_win':
        return '❌ Dealer wins';
      case 'push':
        return '🤝 Push - Bet returned';
      default:
        return '';
    }
  };

  return (
    <div className="blackjack-game">
      <div className="game-header">
        <h2>🃏 Blackjack</h2>
      </div>

      <div className="balance-display">
        <span>Balance: {balance.toFixed(4)} {currency}</span>
        {gameState === 'playing' && (
          <span>Bet: {betAmount.toFixed(4)} {currency}</span>
        )}
      </div>

      {/* Dealer Section */}
      <div className="dealer-section">
        <h3>Dealer {dealerValue > 0 && `(${dealerValue})`}</h3>
        <div className="card-container">
          {gameState === 'betting' && (
            <div className="card-back">🎴</div>
          )}
          {gameState === 'playing' && dealerUpCard && (
            <>
              {renderCard(dealerUpCard)}
              <div className="card-back">🎴</div>
            </>
          )}
          {gameState === 'result' && dealerHand.map((card, idx) => (
            <div key={idx}>
              {renderCard(card)}
            </div>
          ))}
        </div>
      </div>

      {/* Player Section */}
      <div className="player-section">
        <h3>You {playerValue > 0 && `(${playerValue})`}</h3>
        <div className="card-container">
          {playerHand.length === 0 && gameState === 'betting' && (
            <div className="card-back">🎴</div>
          )}
          {playerHand.map((card, idx) => (
            <div key={idx}>
              {renderCard(card)}
            </div>
          ))}
        </div>
      </div>

      {/* Result Display */}
      {gameState === 'result' && (
        <motion.div 
          className="result-display"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2>{getResultMessage()}</h2>
          <p>Payout: {payout.toFixed(4)} {currency}</p>
          <p>Net: {(payout - betAmount).toFixed(4)} {currency}</p>
        </motion.div>
      )}

      {/* Betting Controls */}
      {gameState === 'betting' && (
        <div className="betting-controls">
          <div className="bet-input">
            <label>Bet Amount:</label>
            <input
              type="number"
              value={betAmount}
              onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
              min="1"
              step="1"
            />
          </div>
          <div className="quick-bets">
            {[5, 10, 25, 50, 100].map(amount => (
              <button 
                key={amount}
                onClick={() => setBetAmount(amount)}
                className="quick-bet-btn"
              >
                {amount}
              </button>
            ))}
          </div>
          <button 
            className="btn-deal" 
            onClick={startGame}
            disabled={betAmount <= 0 || betAmount > balance}
          >
            Deal Cards
          </button>
        </div>
      )}

      {/* Action Buttons */}
      {gameState === 'playing' && availableActions.length > 0 && (
        <div className="action-buttons">
          {availableActions.includes('hit') && (
            <button 
              className="btn-action btn-hit"
              onClick={() => performAction('hit')}
            >
              Hit
            </button>
          )}
          {availableActions.includes('stand') && (
            <button 
              className="btn-action btn-stand"
              onClick={() => performAction('stand')}
            >
              Stand
            </button>
          )}
          {availableActions.includes('double') && (
            <button 
              className="btn-action btn-double"
              onClick={() => performAction('double')}
              disabled={balance < betAmount * 2}
            >
              Double Down
            </button>
          )}
        </div>
      )}

      {/* Game Rules */}
      <div className="game-rules">
        <h4>Rules:</h4>
        <ul>
          <li>Dealer stands on 17</li>
          <li>Blackjack pays 3:2</li>
          <li>Double allowed on first two cards</li>
          <li>Goal: Get closer to 21 than dealer without busting</li>
        </ul>
      </div>
    </div>
  );
};

export default BlackjackGame;
