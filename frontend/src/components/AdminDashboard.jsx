import React, { useState, useEffect } from 'react';
import './AdminDashboard.css';

const AdminDashboard = ({ socket }) => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalBets: 0,
    totalWagered: 0,
    totalPaidOut: 0,
    houseProfit: 0,
    currencies: { BTC: 0, ETH: 0, USDT: 0 }
  });

  const [recentBets, setRecentBets] = useState([]);
  const [recentWithdrawals, setRecentWithdrawals] = useState([]);
  const [systemHealth, setSystemHealth] = useState({
    server: 'unknown',
    database: 'unknown',
    redis: 'unknown',
    blockchain: { BTC: 'unknown', ETH: 'unknown' }
  });

  useEffect(() => {
    // Fetch platform statistics
    fetchStats();
    fetchRecentActivity();
    checkSystemHealth();

    // Update every 30 seconds
    const interval = setInterval(() => {
      fetchStats();
      fetchRecentActivity();
      checkSystemHealth();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchRecentActivity = async () => {
    try {
      const [betsRes, withdrawalsRes] = await Promise.all([
        fetch('/api/admin/recent-bets'),
        fetch('/api/admin/recent-withdrawals')
      ]);
      
      setRecentBets(await betsRes.json());
      setRecentWithdrawals(await withdrawalsRes.json());
    } catch (error) {
      console.error('Failed to fetch recent activity:', error);
    }
  };

  const checkSystemHealth = async () => {
    try {
      const response = await fetch('/api/admin/health');
      const data = await response.json();
      setSystemHealth(data);
    } catch (error) {
      console.error('Failed to check system health:', error);
    }
  };

  const formatCurrency = (amount, currency) => {
    return `${amount.toFixed(4)} ${currency}`;
  };

  const getHealthColor = (status) => {
    switch (status) {
      case 'healthy': return '#4CAF50';
      case 'warning': return '#FF9800';
      case 'critical': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  return (
    <div className="admin-dashboard">
      <h1>🎰 Admin Dashboard</h1>

      {/* Key Metrics */}
      <div className="metrics-grid">
        <div className="metric-card">
          <h3>Total Users</h3>
          <div className="metric-value">{stats.totalUsers.toLocaleString()}</div>
          <div className="metric-subtext">{stats.activeUsers} active today</div>
        </div>

        <div className="metric-card">
          <h3>Total Bets</h3>
          <div className="metric-value">{stats.totalBets.toLocaleString()}</div>
        </div>

        <div className="metric-card">
          <h3>Total Wagered</h3>
          <div className="metric-value">
            ${stats.totalWagered.toLocaleString()}
          </div>
        </div>

        <div className="metric-card highlight">
          <h3>House Profit</h3>
          <div className="metric-value">
            ${stats.houseProfit.toLocaleString()}
          </div>
          <div className="metric-subtext">
            {((stats.houseProfit / stats.totalWagered) * 100).toFixed(2)}% edge
          </div>
        </div>
      </div>

      {/* Currency Balances */}
      <div className="section">
        <h2>Platform Balances</h2>
        <div className="balances-grid">
          {Object.entries(stats.currencies).map(([currency, balance]) => (
            <div key={currency} className="balance-card">
              <h4>{currency}</h4>
              <div className="balance-amount">
                {formatCurrency(balance, currency)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Health */}
      <div className="section">
        <h2>System Health</h2>
        <div className="health-grid">
          <div className="health-item">
            <span className="health-label">Server</span>
            <span 
              className="health-status"
              style={{ backgroundColor: getHealthColor(systemHealth.server) }}
            >
              {systemHealth.server}
            </span>
          </div>
          
          <div className="health-item">
            <span className="health-label">Database</span>
            <span 
              className="health-status"
              style={{ backgroundColor: getHealthColor(systemHealth.database) }}
            >
              {systemHealth.database}
            </span>
          </div>
          
          <div className="health-item">
            <span className="health-label">Redis</span>
            <span 
              className="health-status"
              style={{ backgroundColor: getHealthColor(systemHealth.redis) }}
            >
              {systemHealth.redis}
            </span>
          </div>
          
          <div className="health-item">
            <span className="health-label">BTC Node</span>
            <span 
              className="health-status"
              style={{ backgroundColor: getHealthColor(systemHealth.blockchain.BTC) }}
            >
              {systemHealth.blockchain.BTC}
            </span>
          </div>
          
          <div className="health-item">
            <span className="health-label">ETH Node</span>
            <span 
              className="health-status"
              style={{ backgroundColor: getHealthColor(systemHealth.blockchain.ETH) }}
            >
              {systemHealth.blockchain.ETH}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Bets */}
      <div className="section">
        <h2>Recent Bets</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Game</th>
              <th>Bet</th>
              <th>Payout</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {recentBets.map((bet, idx) => (
              <tr key={idx}>
                <td>{new Date(bet.timestamp).toLocaleTimeString()}</td>
                <td>{bet.userId.substring(0, 8)}...</td>
                <td>{bet.gameType}</td>
                <td>{formatCurrency(bet.betAmount, bet.currency)}</td>
                <td>{formatCurrency(bet.payout, bet.currency)}</td>
                <td>
                  <span className={`result-badge ${bet.result}`}>
                    {bet.result}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pending Withdrawals */}
      <div className="section">
        <h2>Pending Withdrawals</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Currency</th>
              <th>Amount</th>
              <th>Address</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {recentWithdrawals.map((withdrawal, idx) => (
              <tr key={idx}>
                <td>{new Date(withdrawal.timestamp).toLocaleString()}</td>
                <td>{withdrawal.userId.substring(0, 8)}...</td>
                <td>{withdrawal.currency}</td>
                <td>{formatCurrency(withdrawal.amount, withdrawal.currency)}</td>
                <td title={withdrawal.address}>
                  {withdrawal.address.substring(0, 10)}...
                </td>
                <td>
                  <span className={`status-badge ${withdrawal.status}`}>
                    {withdrawal.status}
                  </span>
                </td>
                <td>
                  {withdrawal.status === 'pending' && (
                    <>
                      <button className="btn-approve">✓</button>
                      <button className="btn-reject">✗</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Game Statistics */}
      <div className="section">
        <h2>Game Performance</h2>
        <div className="game-stats-grid">
          {['Roulette', 'Blackjack', 'Slots'].map(game => (
            <div key={game} className="game-stat-card">
              <h4>{game}</h4>
              <div className="stat-row">
                <span>Bets:</span>
                <span>1,234</span>
              </div>
              <div className="stat-row">
                <span>Wagered:</span>
                <span>$12,345</span>
              </div>
              <div className="stat-row">
                <span>House Edge:</span>
                <span>2.7%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="section">
        <h2>Quick Actions</h2>
        <div className="actions-grid">
          <button className="action-btn">🔄 Rotate Server Seeds</button>
          <button className="action-btn">📊 Generate Report</button>
          <button className="action-btn">👥 View All Users</button>
          <button className="action-btn">⚙️ Platform Settings</button>
          <button className="action-btn">🔒 Security Audit</button>
          <button className="action-btn">💾 Manual Backup</button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
