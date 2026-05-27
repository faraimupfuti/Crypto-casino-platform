#!/bin/bash

# Crypto Casino Platform - Quick Setup Script
# This script automates the initial setup process

set -e  # Exit on error

echo "🎰 Crypto Casino Platform - Quick Setup"
echo "========================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
   echo -e "${RED}Please do not run as root${NC}"
   exit 1
fi

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Step 1: Check prerequisites
echo "Step 1: Checking prerequisites..."
echo "--------------------------------"

MISSING_DEPS=0

if ! command_exists node; then
    echo -e "${RED}✗ Node.js not found${NC}"
    echo "  Install from: https://nodejs.org/"
    MISSING_DEPS=1
else
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✓ Node.js $NODE_VERSION${NC}"
fi

if ! command_exists npm; then
    echo -e "${RED}✗ npm not found${NC}"
    MISSING_DEPS=1
else
    NPM_VERSION=$(npm -v)
    echo -e "${GREEN}✓ npm $NPM_VERSION${NC}"
fi

if ! command_exists psql; then
    echo -e "${YELLOW}⚠ PostgreSQL client not found${NC}"
    echo "  Install: sudo apt-get install postgresql-client"
else
    echo -e "${GREEN}✓ PostgreSQL client installed${NC}"
fi

if ! command_exists redis-cli; then
    echo -e "${YELLOW}⚠ Redis client not found${NC}"
    echo "  Install: sudo apt-get install redis-tools"
else
    echo -e "${GREEN}✓ Redis client installed${NC}"
fi

if ! command_exists docker; then
    echo -e "${YELLOW}⚠ Docker not found (optional for production)${NC}"
else
    echo -e "${GREEN}✓ Docker installed${NC}"
fi

if [ $MISSING_DEPS -eq 1 ]; then
    echo ""
    echo -e "${RED}Missing required dependencies. Please install them and try again.${NC}"
    exit 1
fi

echo ""

# Step 2: Environment setup
echo "Step 2: Setting up environment..."
echo "---------------------------------"

if [ -f .env ]; then
    echo -e "${YELLOW}⚠ .env file already exists${NC}"
    read -p "Overwrite? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Keeping existing .env file"
    else
        cp .env.example .env
        echo -e "${GREEN}✓ Created .env from template${NC}"
    fi
else
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env from template${NC}"
fi

# Generate JWT secret
JWT_SECRET=$(openssl rand -base64 32)
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    sed -i '' "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" .env
else
    # Linux
    sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" .env
fi
echo -e "${GREEN}✓ Generated JWT secret${NC}"

echo ""

# Step 3: Install dependencies
echo "Step 3: Installing dependencies..."
echo "-----------------------------------"

echo "Installing backend dependencies..."
npm install --silent
echo -e "${GREEN}✓ Backend dependencies installed${NC}"

echo "Installing frontend dependencies..."
cd frontend
npm install --silent
cd ..
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"

echo ""

# Step 4: Database setup
echo "Step 4: Database setup..."
echo "-------------------------"

read -p "Do you want to set up the database now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    read -p "Enter PostgreSQL connection string: " DB_URL
    
    # Update .env with database URL
    if [[ "$OSTYPE" == "darwin"* ]]; then
        sed -i '' "s|DATABASE_URL=.*|DATABASE_URL=$DB_URL|" .env
    else
        sed -i "s|DATABASE_URL=.*|DATABASE_URL=$DB_URL|" .env
    fi
    
    echo "Running database migrations..."
    psql "$DB_URL" -f schema.sql
    echo -e "${GREEN}✓ Database schema created${NC}"
else
    echo -e "${YELLOW}⚠ Skipping database setup${NC}"
    echo "  Run manually: psql \$DATABASE_URL -f schema.sql"
fi

echo ""

# Step 5: Configuration reminder
echo "Step 5: Configuration reminders..."
echo "-----------------------------------"

echo -e "${YELLOW}⚠ IMPORTANT: Update these in .env before production:${NC}"
echo "  - DATABASE_URL (PostgreSQL connection)"
echo "  - REDIS_URL (Redis connection)"
echo "  - ETH_RPC_URL (Ethereum node)"
echo "  - BTC_RPC_URL (Bitcoin node)"
echo "  - USDT_CONTRACT_ADDRESS"
echo "  - Master wallet seeds (NEVER commit these!)"
echo ""

# Step 6: Run tests
echo "Step 6: Running tests..."
echo "------------------------"

read -p "Run test suite now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    npm run test
    echo -e "${GREEN}✓ Tests completed${NC}"
else
    echo -e "${YELLOW}⚠ Skipping tests${NC}"
    echo "  Run manually: npm run test"
fi

echo ""

# Step 7: Setup complete
echo "========================================"
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo "========================================"
echo ""
echo "Next steps:"
echo ""
echo "1. Development mode:"
echo "   Terminal 1: npm run dev           (backend)"
echo "   Terminal 2: cd frontend && npm start  (frontend)"
echo ""
echo "2. Production deployment:"
echo "   docker-compose up -d"
echo ""
echo "3. Access the platform:"
echo "   Frontend: http://localhost:3000"
echo "   Backend: http://localhost:3000/health"
echo ""
echo "4. Read the documentation:"
echo "   - README.md - Getting started"
echo "   - DEPLOYMENT.md - Production setup"
echo "   - API_DOCUMENTATION.md - API reference"
echo "   - SECURITY_AUDIT.md - Security checklist"
echo ""
echo -e "${RED}⚠ IMPORTANT SECURITY REMINDERS:${NC}"
echo "  - Never commit .env file to git"
echo "  - Generate master seeds offline"
echo "  - Use HSM for production key management"
echo "  - Obtain proper gambling license before going live"
echo "  - Complete security audit checklist"
echo ""
echo "Happy building! 🎰"
