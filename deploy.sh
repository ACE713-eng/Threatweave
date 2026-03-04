#!/usr/bin/env bash
# scripts/deploy.sh — executed on remote host via SSH pipe
# Required env: SHORT_SHA, REGISTRY, IMAGE_BASE, DEPLOY_ENV

set -euo pipefail

DEPLOY_ENV="${DEPLOY_ENV:-staging}"
COMPOSE_FILE="/opt/threatweave/docker-compose.${DEPLOY_ENV}.yml"
BACKEND_IMAGE="${REGISTRY}/${IMAGE_BASE}/backend:sha-${SHORT_SHA}"
ML_IMAGE="${REGISTRY}/${IMAGE_BASE}/ml-worker:sha-${SHORT_SHA}"
FRONTEND_IMAGE="${REGISTRY}/${IMAGE_BASE}/frontend:sha-${SHORT_SHA}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "ThreatWeave Deploy · ${DEPLOY_ENV}"
echo "SHA: ${SHORT_SHA}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Pull all images in parallel
echo "▶ Pulling images..."
docker pull "${BACKEND_IMAGE}" &
docker pull "${ML_IMAGE}" &
docker pull "${FRONTEND_IMAGE}" &
wait
echo "✅ All images pulled"

export BACKEND_IMAGE ML_IMAGE FRONTEND_IMAGE

if [ "${DEPLOY_ENV}" = "production" ]; then
    # ── Blue/Green for production ──────────────────
    CURRENT=$(docker ps --filter "name=threatweave_api" --format "{{.Names}}" | grep -E "(blue|green)" | head -1 || echo "")

    if [[ "${CURRENT}" == *"blue"* ]]; then
        NEXT="green"; PREV="blue"
    else
        NEXT="blue"; PREV="green"
    fi

    echo "▶ Production blue/green: ${PREV} → ${NEXT}"

    # Start new stack
    SLOT=${NEXT} docker compose -f "${COMPOSE_FILE}" \
        up -d --no-deps \
        "api_${NEXT}" "anomaly-worker_${NEXT}" "frontend_${NEXT}"

    # Wait for health checks to pass
    echo "▶ Waiting for ${NEXT} health checks..."
    for i in $(seq 1 12); do
        STATUS=$(docker inspect --format='{{.State.Health.Status}}' "threatweave_api_${NEXT}" 2>/dev/null || echo "starting")
        if [ "${STATUS}" = "healthy" ]; then
            echo "✅ api_${NEXT} is healthy"
            break
        fi
        echo "   [${i}/12] ${STATUS} — waiting 10s..."
        sleep 10
        if [ "$i" = "12" ]; then
            echo "❌ Health check timeout — aborting deploy"
            docker compose -f "${COMPOSE_FILE}" stop "api_${NEXT}" "frontend_${NEXT}" || true
            exit 1
        fi
    done

    # Swap nginx upstream
    echo "▶ Switching traffic to ${NEXT}..."
    sed -i "s/server api_${PREV}:/server api_${NEXT}:/g" /etc/nginx/conf.d/threatweave.conf
    nginx -t && nginx -s reload

    # Stop old stack
    echo "▶ Stopping ${PREV}..."
    docker compose -f "${COMPOSE_FILE}" stop \
        "api_${PREV}" "anomaly-worker_${PREV}" "frontend_${PREV}" || true

else
    # ── Rolling restart for staging ───────────────
    echo "▶ Rolling restart on staging..."
    docker compose -f "${COMPOSE_FILE}" \
        up -d --no-deps --force-recreate \
        api anomaly-worker graph-worker frontend
    sleep 10
fi

# Graph worker always gets latest (stateless consumer)
docker compose -f "${COMPOSE_FILE}" \
    up -d --no-deps --force-recreate graph-worker || true

# Prune images older than 72h
docker image prune -f --filter "until=72h"

echo "✅ Deploy complete — SHA: ${SHORT_SHA}"
