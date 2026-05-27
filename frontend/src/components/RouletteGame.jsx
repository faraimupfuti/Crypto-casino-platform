import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './Roulette.css';

const RouletteGame = ({ socket, userId, balance, currency, onBalanceUpdate }) => {
  const [variant, setVariant] = useState('european');
  const [bets, setBets] = useState([]);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedChip, setSelectedChip] = useState(10);
  const [history, setHistory] = useState([]);

  const chipValues = [1, 5, 10, 25, 50, 100, 500];
  
  // Roulette board layout
  const numbers = Array.from({ length: 37 }, (_, i) => i);
  const redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

  useEffect(() => {
    if (!socket) return;

    socket.on('roulette:result', (data) => {
      setSpinning(false);
      setResult(data);
      setHistory(prev => [data.spinResult, ...prev.slice(0, 9)]);
      
      // Update balance
      onBalanceUpdate(balance - data.totalWagered + data.totalPayout);
      
      // Clear bets after 3 seconds
      setTimeout(() => {
        setBets([]);
        setResult(null);
      }, 5000);
    });

    return () => {
      socket.off('roulette:result');
    };
  }, [socket, balance]);

  const placeBet = (type, value) => {
    if (balance < selectedChip) {
      alert('Insufficient balance');
      return;
    }

    const newBet = {
      type,
      value,
      amount: selectedChip
    };

    setBets(prev => {
      // Check if bet already exists on this position
      const existingIndex = prev.findIndex(
        b => b.type === type && JSON.stringify(b.value) === JSON.stringify(value)
      );

      if (existingIndex >= 0) {
        // Increase existing bet
        const updated = [...prev];
        updated[existingIndex].amount += selectedChip;
        return updated;
      } else {
        // Add new bet
        return [...prev, newBet];
      }
    });
  };

  const spin = () => {
    if (bets.length === 0) {
      alert('Place at least one bet');
      return;
    }

    const totalBet = bets.reduce((sum, bet) => sum + bet.amount, 0);
    if (totalBet > balance) {
      alert('Insufficient balance for these bets');
      return;
    }

    setSpinning(true);
    socket.emit('roulette:place-bet', {
      userId,
      bets,
      variant
    });
  };

  const clearBets = () => {
    setBets([]);
  };

  const getNumberColor = (num) => {
    if (num === 0) return 'green';
    return redNumbers.includes(num) ? 'red' : 'black';
  };

  const totalBetAmount = bets.reduce((sum, bet) => sum + bet.amount, 0);

  return (
    <div className="roulette-game">
      <div className="game-header">
        <h2>🎰 Roulette {variant === 'european' ? '(European)' : '(American)'}</h2>
        <div className="variant-selector">
          <button 
            className={variant === 'european' ? 'active' : ''}
            onClick={() => setVariant('european')}
          >
            European
          </button>
          <button 
            className={variant === 'american' ? 'active' : ''}
            onClick={() => setVariant('american')}
          >
            American
          </button>
        </div>
      </div>

      <div className="balance-display">
        <span>Balance: {balance.toFixed(4)} {currency}</span>
        <span>Total Bet: {totalBetAmount.toFixed(4)} {currency}</span>
      </div>

      {/* Chip Selector */}
      <div className="chip-selector">
        <h4>Select Chip Value:</h4>
        <div className="chips">
          {chipValues.map(value => (
            <button
              key={value}
              className={`chip chip-${value} ${selectedChip === value ? 'selected' : ''}`}
              onClick={() => setSelectedChip(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {/* Roulette Wheel Animation */}
      {spinning && (
        <motion.div 
          className="wheel-container"
          animate={{ rotate: 360 * 5 }}
          transition={{ duration: 3, ease: "easeOut" }}
        >
          <div className="roulette-wheel">
            <div className="wheel-center">🎰</div>
          </div>
        </motion.div>
      )}

      {/* Result Display */}
      {result && (
        <motion.div 
          className="result-display"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring" }}
        >
          <div className={`result-number ${result.spinResult.color}`}>
            {result.spinResult.number}
          </div>
          <div className="result-info">
            <p>Total Win: {result.totalPayout.toFixed(4)} {currency}</p>
            <p>Net: {result.netProfit.toFixed(4)} {currency}</p>
          </div>
        </motion.div>
      )}

      {/* Betting Board */}
      <div className="betting-board">
        {/* Number Grid */}
        <div className="number-grid">
          <div className="zero-section">
            <button
              className={`number-btn green`}
              onClick={() => placeBet('straight', 0)}
            >
              0
            </button>
          </div>
          
          <div className="main-numbers">
            {numbers.slice(1).map(num => (
              <button
                key={num}
                className={`number-btn ${getNumberColor(num)}`}
                onClick={() => placeBet('straight', num)}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        {/* Outside Bets */}
        <div className="outside-bets">
          <button onClick={() => placeBet('low', null)}>1-18</button>
          <button onClick={() => placeBet('even', null)}>EVEN</button>
          <button onClick={() => placeBet('color', 'red')} className="red-bet">RED</button>
          <button onClick={() => placeBet('color', 'black')} className="black-bet">BLACK</button>
          <button onClick={() => placeBet('odd', null)}>ODD</button>
          <button onClick={() => placeBet('high', null)}>19-36</button>
        </div>

        {/* Dozen Bets */}
        <div className="dozen-bets">
          <button onClick={() => placeBet('dozen', 1)}>1st 12</button>
          <button onClick={() => placeBet('dozen', 2)}>2nd 12</button>
          <button onClick={() => placeBet('dozen', 3)}>3rd 12</button>
        </div>
      </div>

      {/* Active Bets Display */}
      {bets.length > 0 && (
        <div className="active-bets">
          <h4>Active Bets:</h4>
          {bets.map((bet, idx) => (
            <div key={idx} className="bet-item">
              {bet.type}: {JSON.stringify(bet.value)} - {bet.amount} {currency}
            </div>
          ))}
        </div>
      )}

      {/* History */}
      <div className="history">
        <h4>History:</h4>
        <div className="history-numbers">
          {history.map((spin, idx) => (
            <span key={idx} className={`history-num ${spin.color}`}>
              {spin.number}
            </span>
          ))}
        </div>
      </div>

      {/* Control Buttons */}
      <div className="game-controls">
        <button 
          className="btn-clear" 
          onClick={clearBets}
          disabled={spinning || bets.length === 0}
        >
          Clear Bets
        </button>
        <button 
          className="btn-spin" 
          onClick={spin}
          disabled={spinning || bets.length === 0}
        >
          {spinning ? 'Spinning...' : 'SPIN'}
        </button>
      </div>
    </div>
  );
};

export default RouletteGame;
