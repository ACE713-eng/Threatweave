#!/usr/bin/env bash
# scripts/rollback.sh — executed on remote host via SSH

set -euo pipefail

COMPOSE_FILE="/opt/threatweave/docker-compose.production.yml"

echo "⚠️  ThreatWeave Production Rollback"
echo "Time: $(date -u)"

# Find what was running before the current deployment
PREV_BACKEND=$(docker ps -a \
    --filter "name=threatweave_api" \
    --format "{{.Image}}" \
    | sed -n '2p')

if [ -z "${PREV_BACKEND}" ]; then
    echo "❌ Cannot find previous backend image. Manual rollback required."
    exit 1
fi

echo "▶ Rolling back to: ${PREV_BACKEND}"

export BACKEND_IMAGE="${PREV_BACKEND}"
export ML_IMAGE=$(docker ps -a --filter "name=threatweave_anomaly" --format "{{.Image}}" | sed -n '2p' || echo "${PREV_BACKEND/backend/ml-worker}")
export FRONTEND_IMAGE=$(docker ps -a --filter "name=threatweave_frontend" --format "{{.Image}}" | sed -n '2p' || echo "${PREV_BACKEND/backend/frontend}")

docker compose -f "${COMPOSE_FILE}" \
    up -d --no-deps --force-recreate \
    api anomaly-worker graph-worker frontend

sleep 20

# Quick health check
HTTP=$(curl -s -o /dev/null -w "%{http_code}" http://localhost/health || echo "000")
if [ "${HTTP}" = "200" ]; then
    echo "✅ Rollback successful — /health returned 200"
else
    echo "❌ Rollback health check failed — HTTP ${HTTP}"
    exit 1
fi
