# MoMo Global — Deployment Guide

## Prerequisites

- Docker & Docker Compose v2
- GitHub account with GHCR access
- A domain name pointing to your server
- Cloud provider account (AWS / DigitalOcean / Hetzner)

## Quick Start (Local)

```bash
# 1. Configure environment
cp .env.production .env
# Edit .env with your secrets

# 2. Start stack
make up

# 3. Run migrations
make migrate

# 4. Verify
make health
```

## Target: AWS ECS (Fargate)

### Setup

1. Push image to GHCR (automatic via GitHub Actions)
2. Create ECS cluster: `momoglobal-prod`
3. Create ECS service from task definition in `deploy/aws/task-definition.json`
4. Store secrets in AWS SSM Parameter Store
5. Set up Application Load Balancer with HTTPS listener
6. Configure Route53 → ALB DNS

### Secrets (SSM Parameter Store)

```
/momoglobal/DATABASE_URL
/momoglobal/REDIS_HOST
/momoglobal/REDIS_PASSWORD
/momoglobal/JWT_SECRET
/momoglobal/CARD_ENCRYPTION_KEY
/momoglobal/SMTP_HOST
/momoglobal/SMTP_USER
/momoglobal/SMTP_PASS
/momoglobal/TWILIO_ACCOUNT_SID
/momoglobal/TWILIO_AUTH_TOKEN
/momoglobal/MTN_MOMO_API_KEY
/momoglobal/MTN_MOMO_API_SECRET
```

## Target: DigitalOcean App Platform

### Setup

1. Push image to GHCR (automatic via GitHub Actions)
2. Create app from `deploy/digitalocean/app.yaml`
3. Link GitHub repo → DO App Platform
4. Set environment variables in DO dashboard
5. Enable HTTPS via DO load balancer

## Target: Hetzner (Manual Docker)

### Initial Setup

```bash
# SSH into server
ssh root@YOUR_HETZNER_IP

# Run security hardening
sudo bash /opt/momoglobal/scripts/security-hardening.sh

# Reboot
sudo reboot
```

### Deploy

```bash
# Clone (first time only)
git clone https://github.com/ORGANIZATION/momo-global /opt/momoglobal
cd /opt/momoglobal

# Configure
cp .env.production .env
# Edit .env with production secrets
# Set DATABASE_URL to Hetzner managed DB or local Docker Postgres

# Start
docker compose up -d

# Watch logs
make logs
```

### Zero-downtime deploy

```bash
make restart
```

## SSL Certificate (Let's Encrypt)

```bash
# Initial issue (DNS must point to server)
make ssl-init

# Auto-renewal runs via certbot container (every 12h)
# Manual dry-run:
make ssl-renew
```

## Backup & Restore

### Automated (daily via docker-compose)

Automated backups run daily at midnight via `pgbackup` service.
Backups stored in `./backups/` with 30-day retention.

### Manual

```bash
# Create backup
make backup

# Restore from file
make restore FILE=backups/momoglobal_20250401_020000.dump

# Or use scripts for remote targets:
#   ./scripts/backup.sh
#   ./scripts/restore.sh s3://bucket/path.dump
```

## Monitoring

| Service     | URL                         | Credentials         |
|-------------|-----------------------------|---------------------|
| Grafana     | http://localhost:3001        | admin / (from .env) |
| Prometheus  | http://localhost:9090        | —                   |

Pre-built dashboards:
- **MoMo Global — API Overview**: HTTP requests, response times, BullMQ queues, system resources, DB connections, business metrics

### Alert Rules (Prometheus)

Configured in `monitoring/alerts.yml`:
- 5xx error rate > 5% → critical
- P95 response time > 2s → warning
- PostgreSQL/Redis down → critical
- Disk < 15% → critical
- BullMQ dead letters > 50 → critical

## Security

1. **SSH**: Key-only auth, root login with key only, fail2ban
2. **Firewall**: UFW — only 22, 80, 443 open
3. **Network**: Docker containers on isolated bridge, services on localhost only
4. **API**: Helmet headers (CSP, HSTS, XSS), rate limiting (100r/s general, 10r/m auth)
5. **Secrets**: AWS SSM / .env (never committed), encryption at rest
6. **Dependencies**: Automatic security updates via unattended-upgrades

Run initial hardening on bare metal / VPS:

```bash
sudo bash scripts/security-hardening.sh
```

## Git Workflow

```mermaid
gitGraph
  commit
  branch staging
  commit
  checkout main
  merge staging
  commit tag: "v1.0.0"
```

- Push to `staging` → test + build
- Push to `main` → test + build + deploy (all targets)
- Tags → semver releases
