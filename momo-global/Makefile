.PHONY: help build up down logs migrate seed test lint clean backup restore

APP_DIR = apps/api
DOCKER_COMPOSE = docker compose

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ── Build & Deploy ────────────────────────────────────────

build: ## Build production Docker image
	$(DOCKER_COMPOSE) build api

up: ## Start all services (production)
	$(DOCKER_COMPOSE) up -d

down: ## Stop all services
	$(DOCKER_COMPOSE) down

restart: ## Restart API only (zero-downtime)
	$(DOCKER_COMPOSE) up -d --no-deps --scale api=2 api
	sleep 5
	$(DOCKER_COMPOSE) up -d --no-deps --scale api=1 api

logs: ## Tail API logs
	$(DOCKER_COMPOSE) logs -f api

# ── Database ──────────────────────────────────────────────

migrate: ## Run database migrations
	$(DOCKER_COMPOSE) run --rm api-migration

seed: ## Seed the database
	$(DOCKER_COMPOSE) run --rm api npx ts-node prisma/seed.ts

reset: ## Reset database (drop + migrate + seed)
	$(DOCKER_COMPOSE) run --rm api sh -c "npx prisma migrate reset --force"

# ── Development ───────────────────────────────────────────

dev: ## Start dev stack (postgres + redis only)
	$(DOCKER_COMPOSE) up -d postgres redis

install: ## Install npm dependencies
	cd $(APP_DIR) && npm install

test: ## Run tests
	cd $(APP_DIR) && npm test

test-cov: ## Run tests with coverage
	cd $(APP_DIR) && npm run test:cov

lint: ## Run linter
	cd $(APP_DIR) && npm run lint

# ── Backups ───────────────────────────────────────────────

backup: ## Create database backup
	$(DOCKER_COMPOSE) exec postgres pg_dump -U momoglobal --format=custom --compress=9 \
		--file=/tmp/backup-$$(date +%Y%m%d_%H%M%S).dump momoglobal
	$(DOCKER_COMPOSE) cp postgres:/tmp/backup-*.dump ./backups/

restore: ## Restore database (usage: make restore FILE=backups/file.dump)
	cat $(FILE) | $(DOCKER_COMPOSE) exec -T postgres pg_restore --clean --if-exists --dbname=momoglobal

# ── Monitoring ────────────────────────────────────────────

monitor: ## Show Prometheus targets
	curl -s http://localhost:9090/api/v1/targets | jq '.data.activeTargets[] | {job: .labels.job, health: .health}'

grafana: ## Open Grafana
	@echo "Grafana: http://localhost:3001 (admin:admin)"

prometheus: ## Open Prometheus
	@echo "Prometheus: http://localhost:9090"

# ── SSL / Certificates ────────────────────────────────────

ssl-init: ## Initialize Let's Encrypt certificates
	$(DOCKER_COMPOSE) run --rm certbot certonly --webroot \
		--webroot-path=/var/www/certbot \
		-d api.momoglobal.com

ssl-renew: ## Renew certificates (dry-run)
	$(DOCKER_COMPOSE) run --rm certbot renew --dry-run

# ── Cleanup ───────────────────────────────────────────────

clean: ## Remove all containers, volumes, and images
	$(DOCKER_COMPOSE) down -v --rmi all

prune: ## Docker system prune
	docker system prune -af --volumes

# ── Production health ─────────────────────────────────────

health: ## Check API health
	curl -sf http://localhost:4000/health && echo " OK" || echo " FAIL"

status: ## Show service status
	$(DOCKER_COMPOSE) ps
