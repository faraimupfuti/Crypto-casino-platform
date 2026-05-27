import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './Slots.css';

const SlotsGame = ({ socket, userId, balance, currency, onBalanceUpdate }) => {
  const [betPerLine, setBetPerLine] = useState(1);
  const [activePaylines, setActivePaylines] = useState(10);
  const [spinning, setSpinning] = useState(false);
  const [grid, setGrid] = useState([]);
  const [result, setResult] = useState(null);
  const [animatingReels, setAnimatingReels] = useState([]);

  const symbols = {
    'cherry': '🍒',
    'lemon': '🍋',
    'orange': '🍊',
    'plum': '🍇',
    'bell': '🔔',
    'bar': '💎',
    'seven': '7️⃣',
    'wild': '⭐'
  };

  useEffect(() => {
    if (!socket) return;

    socket.on('slots:result', (data) => {
      // Animate reels spinning
      setTimeout(() => {
        setGrid(data.grid);
        setResult(data);
        setSpinning(false);
        setAnimatingReels([]);

        // Update balance
        onBalanceUpdate(balance - data.totalBet + data.totalPayout);

        // Clear result after 5 seconds
        setTimeout(() => {
          setResult(null);
        }, 5000);
      }, 2000); // 2 second spin animation
    });

    return () => {
      socket.off('slots:result');
    };
  }, [socket, balance]);

  const spin = () => {
    if (betPerLine <= 0) {
      alert('Invalid bet amount');
      return;
    }

    const totalBet = betPerLine * activePaylines;
    if (totalBet > balance) {
      alert('Insufficient balance');
      return;
    }

    setSpinning(true);
    setResult(null);
    
    // Start reel animations
    setAnimatingReels([0, 1, 2, 3, 4]);

    socket.emit('slots:spin', {
      userId,
      betPerLine,
      activePaylines
    });
  };

  const renderReel = (reelIndex) => {
    const column = grid[reelIndex] || ['cherry', 'cherry', 'cherry'];
    const isAnimating = animatingReels.includes(reelIndex);

    return (
      <div className={`reel ${isAnimating ? 'spinning' : ''}`}>
        {column.map((symbol, rowIndex) => (
          <motion.div
            key={`${reelIndex}-${rowIndex}`}
            className="symbol"
            animate={isAnimating ? { y: [0, -300, 0] } : {}}
            transition={{ 
              duration: 1.5, 
              repeat: isAnimating ? Infinity : 0,
              ease: "linear"
            }}
          >
            <span className="symbol-icon">{symbols[symbol]}</span>
          </motion.div>
        ))}
      </div>
    );
  };

  const totalBet = betPerLine * activePaylines;

  return (
    <div className="slots-game">
      <div className="game-header">
        <h2>🎰 Slots</h2>
      </div>

      <div className="balance-display">
        <span>Balance: {balance.toFixed(4)} {currency}</span>
        <span>Total Bet: {totalBet.toFixed(4)} {currency}</span>
      </div>

      {/* Slots Machine */}
      <div className="slots-machine">
        <div className="machine-top">
          <h3>🎰 CRYPTO SLOTS 🎰</h3>
        </div>

        <div className="reels-container">
          {[0, 1, 2, 3, 4].map(reelIndex => (
            <div key={reelIndex} className="reel-wrapper">
              {renderReel(reelIndex)}
            </div>
          ))}
        </div>

        {/* Win Lines Indicator */}
        {result && result.wins && result.wins.length > 0 && (
          <div className="win-lines">
            {result.wins.map((win, idx) => (
              <div key={idx} className={`win-line line-${win.lineIndex}`} />
            ))}
          </div>
        )}
      </div>

      {/* Result Display */}
      {result && (
        <motion.div 
          className={`result-display ${result.hasWin ? 'win' : 'lose'}`}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
        >
          {result.hasWin ? (
            <>
              <h2>🎉 WIN! 🎉</h2>
              <p>Payout: {result.totalPayout.toFixed(4)} {currency}</p>
              <p>Profit: {result.netProfit.toFixed(4)} {currency}</p>
              <div className="win-details">
                {result.wins.map((win, idx) => (
                  <div key={idx} className="win-item">
                    Line {win.lineIndex + 1}: {win.count}x {symbols[win.symbols]} = {win.payout.toFixed(2)}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2>Try Again!</h2>
              <p>Loss: -{result.totalBet.toFixed(4)} {currency}</p>
            </>
          )}
        </motion.div>
      )}

      {/* Betting Controls */}
      <div className="betting-controls">
        <div className="control-group">
          <label>Bet Per Line:</label>
          <div className="bet-buttons">
            {[0.1, 0.5, 1, 5, 10].map(amount => (
              <button
                key={amount}
                onClick={() => setBetPerLine(amount)}
                className={betPerLine === amount ? 'active' : ''}
                disabled={spinning}
              >
                {amount}
              </button>
            ))}
          </div>
          <input
            type="number"
            value={betPerLine}
            onChange={(e) => setBetPerLine(parseFloat(e.target.value) || 0)}
            min="0.1"
            step="0.1"
            disabled={spinning}
          />
        </div>

        <div className="control-group">
          <label>Active Paylines: {activePaylines}</label>
          <input
            type="range"
            min="1"
            max="10"
            value={activePaylines}
            onChange={(e) => setActivePaylines(parseInt(e.target.value))}
            disabled={spinning}
          />
          <div className="payline-buttons">
            {[1, 5, 10].map(lines => (
              <button
                key={lines}
                onClick={() => setActivePaylines(lines)}
                className={activePaylines === lines ? 'active' : ''}
                disabled={spinning}
              >
                {lines} {lines === 1 ? 'Line' : 'Lines'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Spin Button */}
      <button 
        className="btn-spin"
        onClick={spin}
        disabled={spinning || totalBet > balance}
      >
        {spinning ? 'SPINNING...' : 'SPIN'}
      </button>

      {/* Paytable */}
      <div className="paytable">
        <h4>Paytable (Bet Per Line Multipliers):</h4>
        <div className="paytable-grid">
          <div className="paytable-row">
            <span>🍒 Cherry</span>
            <span>3x: 2 | 4x: 5 | 5x: 10</span>
          </div>
          <div className="paytable-row">
            <span>🍋 Lemon</span>
            <span>3x: 3 | 4x: 7 | 5x: 15</span>
          </div>
          <div className="paytable-row">
            <span>🍊 Orange</span>
            <span>3x: 5 | 4x: 10 | 5x: 25</span>
          </div>
          <div className="paytable-row">
            <span>🍇 Plum</span>
            <span>3x: 8 | 4x: 15 | 5x: 40</span>
          </div>
          <div className="paytable-row">
            <span>🔔 Bell</span>
            <span>3x: 15 | 4x: 30 | 5x: 75</span>
          </div>
          <div className="paytable-row">
            <span>💎 Diamond</span>
            <span>3x: 25 | 4x: 50 | 5x: 125</span>
          </div>
          <div className="paytable-row">
            <span>7️⃣ Seven</span>
            <span>3x: 50 | 4x: 100 | 5x: 250</span>
          </div>
          <div className="paytable-row highlight">
            <span>⭐ Wild</span>
            <span>3x: 100 | 4x: 500 | 5x: 1000</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SlotsGame;
