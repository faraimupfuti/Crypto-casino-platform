import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import io from 'socket.io-client';
import RouletteGame from './components/RouletteGame';
import BlackjackGame from './components/BlackjackGame';
import SlotsGame from './components/SlotsGame';
import './App.css';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:3000';

function App() {
  const [socket, setSocket] = useState(null);
  const [userId, setUserId] = useState(null);
  const [wallets, setWallets] = useState({});
  const [selectedCurrency, setSelectedCurrency] = useState('BTC');
  const [balance, setBalance] = useState(100); // Demo balance
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to casino server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from casino server');
      setIsConnected(false);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
      alert(error.message);
    });

    // Generate or retrieve user ID
    let storedUserId = localStorage.getItem('casino_user_id');
    if (!storedUserId) {
      storedUserId = 'user_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('casino_user_id', storedUserId);
    }
    setUserId(storedUserId);

    // Initialize provably fair seeds
    initializeSeeds(storedUserId);

    return () => {
      newSocket.close();
    };
  }, []);

  const initializeSeeds = async (uid) => {
    try {
      const response = await fetch(`${SOCKET_URL}/api/seed/new`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid })
      });
      
      const data = await response.json();
      console.log('Seeds initialized:', data);
    } catch (error) {
      console.error('Failed to initialize seeds:', error);
    }
  };

  const createWallet = async () => {
    try {
      const response = await fetch(`${SOCKET_URL}/api/wallet/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      
      const data = await response.json();
      setWallets(data);
      alert('Wallets created successfully!');
    } catch (error) {
      console.error('Failed to create wallet:', error);
    }
  };

  const deposit = () => {
    // In production, this would integrate with actual crypto payment
    const amount = prompt('Enter deposit amount (demo):');
    if (amount && !isNaN(amount)) {
      setBalance(prev => prev + parseFloat(amount));
      alert(`Deposited ${amount} ${selectedCurrency}`);
    }
  };

  const withdraw = async () => {
    const amount = prompt('Enter withdrawal amount:');
    if (!amount || isNaN(amount)) return;

    const parsedAmount = parseFloat(amount);
    if (parsedAmount > balance) {
      alert('Insufficient balance');
      return;
    }

    const address = prompt('Enter withdrawal address:');
    if (!address) return;

    // In production, this would process actual withdrawal
    setBalance(prev => prev - parsedAmount);
    alert(`Withdrawal of ${parsedAmount} ${selectedCurrency} initiated to ${address}`);
  };

  return (
    <Router>
      <div className="App">
        <header className="app-header">
          <h1>🎰 Crypto Casino Platform</h1>
          <div className="connection-status">
            <span className={isConnected ? 'connected' : 'disconnected'}>
              {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
            </span>
          </div>
        </header>

        <nav className="main-nav">
          <Link to="/">🎰 Roulette</Link>
          <Link to="/blackjack">🃏 Blackjack</Link>
          <Link to="/slots">🎰 Slots</Link>
        </nav>

        <div className="wallet-section">
          <div className="wallet-controls">
            <div className="currency-selector">
              <label>Currency:</label>
              <select 
                value={selectedCurrency} 
                onChange={(e) => setSelectedCurrency(e.target.value)}
              >
                <option value="BTC">Bitcoin (BTC)</option>
                <option value="ETH">Ethereum (ETH)</option>
                <option value="USDT">Tether (USDT)</option>
              </select>
            </div>

            <div className="wallet-balance">
              <strong>Balance:</strong> {balance.toFixed(4)} {selectedCurrency}
            </div>

            <div className="wallet-actions">
              {Object.keys(wallets).length === 0 ? (
                <button onClick={createWallet} className="btn-wallet">
                  Create Wallets
                </button>
              ) : (
                <>
                  <button onClick={deposit} className="btn-deposit">
                    Deposit
                  </button>
                  <button onClick={withdraw} className="btn-withdraw">
                    Withdraw
                  </button>
                </>
              )}
            </div>
          </div>

          {Object.keys(wallets).length > 0 && (
            <div className="wallet-addresses">
              <h4>Your Deposit Addresses:</h4>
              <div className="addresses">
                <div className="address-item">
                  <strong>BTC:</strong>
                  <code>{wallets.btc}</code>
                </div>
                <div className="address-item">
                  <strong>ETH:</strong>
                  <code>{wallets.eth}</code>
                </div>
                <div className="address-item">
                  <strong>USDT:</strong>
                  <code>{wallets.usdt}</code>
                </div>
              </div>
            </div>
          )}
        </div>

        <main className="game-container">
          <Routes>
            <Route 
              path="/" 
              element={
                <RouletteGame 
                  socket={socket}
                  userId={userId}
                  balance={balance}
                  currency={selectedCurrency}
                  onBalanceUpdate={setBalance}
                />
              } 
            />
            <Route 
              path="/blackjack" 
              element={
                <BlackjackGame 
                  socket={socket}
                  userId={userId}
                  balance={balance}
                  currency={selectedCurrency}
                  onBalanceUpdate={setBalance}
                />
              } 
            />
            <Route 
              path="/slots" 
              element={
                <SlotsGame 
                  socket={socket}
                  userId={userId}
                  balance={balance}
                  currency={selectedCurrency}
                  onBalanceUpdate={setBalance}
                />
              } 
            />
          </Routes>
        </main>

        <footer className="app-footer">
          <div className="provably-fair-info">
            <h4>🔒 Provably Fair Gaming</h4>
            <p>All games use cryptographically secure random number generation.</p>
            <p>Verify any result with your client seed and server seed hash.</p>
          </div>
          <div className="footer-links">
            <a href="#fairness">Fairness Verification</a>
            <a href="#support">Support</a>
            <a href="#terms">Terms of Service</a>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
