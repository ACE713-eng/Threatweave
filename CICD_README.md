# ThreatWeave · CI/CD Pipeline

## Pipeline Overview

```
Push / PR
   ├── backend-lint          (ruff, mypy)
   ├── backend-tests         (pytest + postgres + redis + neo4j + kafka)
   ├── ml-tests              (ML unit tests, model validation)
   ├── frontend-lint         (eslint, tsc)
   ├── frontend-tests        (jest, next build)
   ├── security-scan         (bandit, semgrep, pip-audit, npm audit)
   └── docker-build-*        (3 images, layer cache, no push)

Push to develop → Staging CD
   ├── push-backend / push-ml-worker / push-frontend  (ghcr.io + Trivy scan)
   ├── migrate-postgres      (alembic upgrade head)
   ├── migrate-neo4j         (constraints + indexes)
   └── deploy-staging        (rolling restart → health checks → Slack)

Push to main → Production CD
   ├── push-backend / push-ml-worker / push-frontend
   ├── migrate-postgres + migrate-neo4j
   ├── deploy-production     (blue/green → smoke test → WebSocket check → Slack)
   └── rollback              (auto-triggered on failure)

Weekly (Sunday 03:00 UTC)
   └── ml-retrain            (retrain all models → evaluate metrics → publish → redeploy worker)

Weekly (Monday 02:00 UTC)
   └── maintenance           (dep audit, full Trivy scan, gitleaks, k6 benchmark)
```

## Workflows

| File | Trigger | What it does |
|------|---------|--------------|
| `ci.yml` | Every push / PR | Lint, test, security, build (3 services) |
| `cd.yml` | Push to main/develop | Build+push images, DB migrations, deploy |
| `ml-retrain.yml` | Weekly / manual | Retrain models, evaluate, publish, redeploy |
| `maintenance.yml` | Weekly / manual | Dep updates, full security scan, k6 benchmark |

## Docker Images (3 separate)

| Image | Purpose | Base |
|-------|---------|------|
| `backend` | FastAPI API + WebSocket | python:3.11-slim |
| `ml-worker` | Anomaly/graph workers + PyTorch | python:3.11-slim + torch CPU |
| `frontend` | Next.js dashboard | node:20-alpine |

## Required GitHub Secrets

### All environments
| Secret | Value |
|--------|-------|
| `SLACK_WEBHOOK_URL` | Slack incoming webhook |

### Staging environment
| Secret | Value |
|--------|-------|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEO4J_URI` | Neo4j bolt URI |
| `NEO4J_USER` | Neo4j username |
| `NEO4J_PASSWORD` | Neo4j password |
| `API_URL` | Public API URL (for Next.js build) |
| `WS_URL` | Public WebSocket URL |
| `STAGING_SSH_KEY` | SSH private key |
| `STAGING_HOST` | Staging server hostname |
| `STAGING_USER` | SSH user |
| `STAGING_URL` | Base URL for health checks |
| `SMOKE_TEST_JWT` | Valid JWT for smoke tests |

### Production environment
_(same as staging, plus:)_
| Secret | Value |
|--------|-------|
| `PROD_SSH_KEY` | SSH private key |
| `PROD_HOST` | Production server hostname |
| `PROD_USER` | SSH user |

### ML retraining
| Secret | Value |
|--------|-------|
| `TRAINING_DATABASE_URL` | Read replica for training data |
| `MLFLOW_TRACKING_URI` | MLflow server URL |
| `MODEL_REGISTRY_BUCKET` | S3/GCS bucket name |
| `AWS_ACCESS_KEY_ID` | AWS credentials |
| `AWS_SECRET_ACCESS_KEY` | AWS credentials |

Set at: **Settings → Environments → (staging/production) → Secrets**

## Local Development

```bash
# Start full stack (API + Kafka + Postgres + Neo4j + Redis + Frontend + Nginx)
cd docker
docker compose up -d

# Start with monitoring (Prometheus + Grafana)
docker compose --profile monitoring up -d

# Start with Kafka UI
docker compose --profile tools up -d

# Backend only (faster startup)
docker compose up -d postgres redis neo4j kafka api

# Run tests
cd backend && pytest app/tests/ -v

# Lint
ruff check backend/app && ruff format --check backend/app
```

## Key Design Decisions

**Why 3 Docker images?**
The ML worker needs PyTorch (~1.5GB). Keeping it separate means the API image stays lean (~200MB) and scales independently from the heavy inference workload.

**Why blue/green on production?**
ThreatWeave has a <5s alert latency SLA. Rolling restarts risk brief unavailability. Blue/green ensures zero-downtime switching.

**Why Neo4j migration step?**
Attack path graph schema (node labels, relationship types, indexes) must be versioned alongside PostgreSQL schema changes.

**Why automated ML retraining?**
Anomaly models degrade as log patterns shift. Weekly retraining with metric gates (precision ≥ 0.80, recall ≥ 0.75) prevents silent model regression.
