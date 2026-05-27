-- Crypto Casino Platform Database Schema

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    kyc_verified BOOLEAN DEFAULT false,
    two_factor_enabled BOOLEAN DEFAULT false,
    referral_code VARCHAR(20) UNIQUE,
    referred_by UUID REFERENCES users(id)
);

-- Wallets table (multi-crypto support)
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    currency VARCHAR(10) NOT NULL, -- BTC, ETH, USDT
    address VARCHAR(255) NOT NULL,
    balance DECIMAL(20, 8) DEFAULT 0,
    locked_balance DECIMAL(20, 8) DEFAULT 0, -- In active bets
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, currency)
);

-- Transactions table
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    wallet_id UUID NOT NULL REFERENCES wallets(id),
    type VARCHAR(20) NOT NULL, -- deposit, withdrawal, bet, win, lose
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending', -- pending, confirmed, failed
    tx_hash VARCHAR(255), -- Blockchain transaction hash
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP
);

-- Game sessions table
CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    game_type VARCHAR(50) NOT NULL, -- roulette, blackjack, slots
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP,
    total_wagered DECIMAL(20, 8) DEFAULT 0,
    total_won DECIMAL(20, 8) DEFAULT 0,
    net_profit DECIMAL(20, 8) DEFAULT 0,
    currency VARCHAR(10) NOT NULL
);

-- Bets table (provably fair)
CREATE TABLE bets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    session_id UUID REFERENCES game_sessions(id),
    game_type VARCHAR(50) NOT NULL,
    bet_amount DECIMAL(20, 8) NOT NULL,
    payout_amount DECIMAL(20, 8) DEFAULT 0,
    currency VARCHAR(10) NOT NULL,
    
    -- Provably Fair System
    client_seed VARCHAR(255) NOT NULL,
    server_seed_hash VARCHAR(255) NOT NULL, -- SHA256 of server seed
    server_seed VARCHAR(255), -- Revealed after bet
    nonce INTEGER NOT NULL,
    
    -- Game-specific data (JSON)
    game_data JSONB NOT NULL, -- Bet details, results, etc.
    
    result VARCHAR(20) NOT NULL, -- win, lose, push
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    settled_at TIMESTAMP
);

-- Server seeds table (for provably fair)
CREATE TABLE server_seeds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    seed_hash VARCHAR(255) NOT NULL,
    seed VARCHAR(255), -- Revealed when rotated
    nonce_counter INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    revealed_at TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_wallets_user_id ON wallets(user_id);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_bets_user_id ON bets(user_id);
CREATE INDEX idx_bets_created_at ON bets(created_at);
CREATE INDEX idx_game_sessions_user_id ON game_sessions(user_id);

-- Admin view for analytics
CREATE VIEW platform_stats AS
SELECT 
    COUNT(DISTINCT u.id) as total_users,
    COUNT(DISTINCT b.id) as total_bets,
    SUM(b.bet_amount) as total_wagered,
    SUM(b.payout_amount) as total_paid_out,
    SUM(b.bet_amount - b.payout_amount) as house_profit
FROM users u
LEFT JOIN bets b ON u.id = b.user_id;
