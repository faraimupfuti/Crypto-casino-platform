# 🚀 Production Deployment Guide

## Pre-Deployment Checklist

### 1. Legal & Licensing
- [ ] Obtain gambling license from jurisdiction (Malta, Curacao, etc.)
- [ ] Register business entity
- [ ] Set up KYC/AML compliance system
- [ ] Consult with gaming attorney
- [ ] Prepare Terms of Service and Privacy Policy
- [ ] Set up responsible gaming policies

### 2. Infrastructure Setup

#### Cloud Provider Selection
Recommended: **AWS**, **Google Cloud**, or **Azure**

**Minimum Production Infrastructure:**
```
- 2x Application Servers (t3.large or equivalent)
- 1x PostgreSQL Primary (db.t3.large)
- 1x PostgreSQL Replica (db.t3.large)
- 1x Redis Cluster (3 nodes, cache.t3.medium)
- 1x Load Balancer (Application Load Balancer)
- 1x CDN (CloudFront/CloudFlare)
- 1x S3/Cloud Storage for backups
```

#### Domain & SSL
```bash
# Purchase domain
yourdomain.com

# Set up SSL with Let's Encrypt
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo crontab -e
0 0 1 * * certbot renew --quiet
```

### 3. Security Hardening

#### Firewall Rules
```bash
# Allow only necessary ports
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw allow 22/tcp    # SSH (restrict to your IP)
ufw enable
```

#### SSH Hardening
```bash
# /etc/ssh/sshd_config
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AllowUsers youruser
```

#### Environment Variables (Never commit!)
```bash
# Production .env
NODE_ENV=production
PORT=3000

# Strong secrets (use: openssl rand -base64 32)
JWT_SECRET=your_256_bit_secret_here
REDIS_PASSWORD=your_redis_password

# Database (use managed service)
DATABASE_URL=postgresql://user:pass@your-db.amazonaws.com:5432/casino

# Crypto RPC (use dedicated nodes or Infura/Alchemy)
ETH_RPC_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
BTC_RPC_URL=https://your-btc-node.com

# Master seeds (CRITICAL - generate offline, never share)
BTC_MASTER_SEED=your_256_bit_seed
ETH_MASTER_PRIVATE_KEY=your_private_key

# Monitoring
SENTRY_DSN=your_sentry_dsn
DATADOG_API_KEY=your_datadog_key
```

## Deployment Steps

### Step 1: Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### Step 2: Application Deployment

```bash
# Clone repository
git clone https://github.com/yourusername/crypto-casino-platform.git
cd crypto-casino-platform

# Set up environment
cp .env.example .env
nano .env  # Edit with production values

# Build and start services
docker-compose -f docker-compose.yml up -d --build

# Check status
docker-compose ps
docker-compose logs -f
```

### Step 3: Database Initialization

```bash
# Run migrations
docker-compose exec app npm run db:setup

# Verify
docker-compose exec db psql -U casino_user -d crypto_casino -c "\dt"
```

### Step 4: SSL Certificate Setup

```bash
# Using Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com

# Update nginx.conf with certificate paths
sudo nano nginx.conf
sudo docker-compose restart nginx
```

### Step 5: Frontend Deployment

```bash
# Build frontend
cd frontend
npm install
REACT_APP_SOCKET_URL=https://yourdomain.com npm run build

# Copy build to nginx
sudo cp -r build/* /var/www/html/

# Or use nginx container volume
docker cp build/. casino-nginx:/usr/share/nginx/html
```

## Post-Deployment Configuration

### 1. Database Backups

```bash
# Automated backups (runs daily)
docker-compose up -d backup

# Manual backup
docker-compose exec backup /backup.sh

# Verify backups
ls -lh backups/
```

### 2. Monitoring Setup

#### Install Monitoring Agents
```bash
# Datadog
DD_API_KEY=your_key bash -c "$(curl -L https://s3.amazonaws.com/dd-agent/scripts/install_script.sh)"

# Configure application monitoring
# Add to docker-compose.yml:
services:
  app:
    environment:
      - DD_AGENT_HOST=datadog-agent
      - DD_TRACE_ENABLED=true
```

#### Set Up Alerts
- Server down
- High error rate
- Database connection failures
- Withdrawal delays
- Unusual betting patterns

### 3. Logging

```bash
# Centralized logging with ELK Stack
docker-compose -f docker-compose.elk.yml up -d

# View logs
docker-compose logs -f app
docker-compose exec app tail -f /app/logs/error.log
```

### 4. Performance Optimization

```bash
# Enable Redis caching
# Add to app environment:
ENABLE_CACHE=true
CACHE_TTL=3600

# Database connection pooling
DB_POOL_SIZE=20
DB_MAX_CONNECTIONS=100

# Enable CDN
# Configure CloudFlare or CloudFront for static assets
```

## Security Checklist

### Application Security
- [ ] All passwords hashed with bcrypt
- [ ] JWT tokens with expiration
- [ ] Rate limiting enabled
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS protection headers
- [ ] CSRF tokens

### Wallet Security
- [ ] Master seeds generated offline
- [ ] Hot wallet limit (max 5% of funds)
- [ ] Cold storage for majority of funds
- [ ] Multi-signature for large withdrawals
- [ ] Hardware Security Module (HSM) for key signing
- [ ] Regular security audits
- [ ] Penetration testing

### Network Security
- [ ] WAF (Web Application Firewall)
- [ ] DDoS protection (CloudFlare)
- [ ] VPN for admin access
- [ ] IP whitelist for admin panel
- [ ] Encrypted database connections
- [ ] TLS 1.3 enforced

## Scaling Strategy

### Horizontal Scaling

```yaml
# docker-compose.scale.yml
services:
  app:
    deploy:
      replicas: 4
    
  nginx:
    depends_on:
      - app
```

```bash
# Scale application
docker-compose -f docker-compose.scale.yml up -d --scale app=4
```

### Database Scaling

```sql
-- Read replica setup
-- Configure in DATABASE_REPLICA_URL
-- Route read queries to replica

-- Connection pooling
CREATE EXTENSION pg_stat_statements;
ALTER SYSTEM SET max_connections = '200';
ALTER SYSTEM SET shared_buffers = '4GB';
```

### Caching Strategy

```bash
# Redis cluster for high availability
redis-cli --cluster create \
  host1:6379 host2:6379 host3:6379 \
  --cluster-replicas 1
```

## Disaster Recovery

### Backup Strategy
1. **Database**: Daily full backups, hourly incrementals
2. **Wallet Keys**: Encrypted offline backups in 3 locations
3. **Configuration**: Version controlled in private repository
4. **Transaction Logs**: Retained for 7 years (compliance)

### Recovery Procedure

```bash
# Database restore
gunzip backups/casino_backup_YYYYMMDD.sql.gz
psql $DATABASE_URL < backups/casino_backup_YYYYMMDD.sql

# Application rollback
git checkout previous_version
docker-compose up -d --build

# Wallet recovery (from offline backup)
# Import master seed into HSM
# Regenerate wallet addresses
# Verify against blockchain
```

## Compliance & Auditing

### Required Logs
- All transactions (deposits, withdrawals, bets)
- User authentication events
- Admin actions
- Game outcomes with provably fair data
- Failed login attempts
- Withdrawal approvals

### Compliance Reports
```bash
# Generate monthly reports
npm run reports:monthly

# Audit trail export
npm run audit:export --from=2024-01-01 --to=2024-01-31
```

## Maintenance Schedule

### Daily
- Monitor system health
- Check blockchain confirmations
- Review pending withdrawals
- Check error logs

### Weekly
- Review game fairness statistics
- Analyze user behavior patterns
- Security log review
- Performance optimization

### Monthly
- Rotate server seeds
- Security audit
- Backup verification
- Compliance report generation

### Quarterly
- Penetration testing
- Third-party security audit
- Cold storage verification
- Disaster recovery drill

## Troubleshooting

### Common Issues

#### Database Connection Errors
```bash
# Check connection
docker-compose exec app pg_isready -h db

# Restart database
docker-compose restart db
```

#### WebSocket Connection Drops
```bash
# Check nginx configuration
docker-compose exec nginx nginx -t

# Increase timeout
# In nginx.conf:
proxy_read_timeout 7d;
```

#### Blockchain Sync Issues
```bash
# Check RPC connection
curl $ETH_RPC_URL -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","id":1}'

# Switch to backup RPC
```

## Support & Resources

- **Documentation**: https://docs.yourplatform.com
- **Status Page**: https://status.yourplatform.com
- **Support Email**: support@yourplatform.com
- **Emergency Contact**: +1-XXX-XXX-XXXX

---

**CRITICAL REMINDER**: This platform handles real money. Double-check every step. When in doubt, consult with experts. Test thoroughly before going live.
