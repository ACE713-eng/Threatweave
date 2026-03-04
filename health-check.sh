#!/usr/bin/env bash
# scripts/health-check.sh
# Usage: bash scripts/health-check.sh https://threatweave.io

set -euo pipefail

BASE_URL="${1:-http://localhost:8000}"
RETRIES=10
DELAY=5
FAILURES=0

check() {
    local name="$1"
    local url="$2"
    local expected="${3:-200}"

    for i in $(seq 1 $RETRIES); do
        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "${url}" || echo "000")
        if [ "${HTTP_CODE}" = "${expected}" ]; then
            echo "  ✅ ${name} → ${HTTP_CODE}"
            return 0
        fi
        echo "  ⏳ ${name} [${i}/${RETRIES}] → ${HTTP_CODE}, retrying in ${DELAY}s..."
        sleep $DELAY
    done

    echo "  ❌ ${name} FAILED after ${RETRIES} attempts"
    FAILURES=$((FAILURES + 1))
}

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "ThreatWeave Health Checks"
echo "Target: ${BASE_URL}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# API health
check "API /health"           "${BASE_URL}/health"
check "API /api/v1/auth"      "${BASE_URL}/api/v1/auth"    "405"   # POST only
check "Nginx proxy"           "${BASE_URL}/"

# If checking production API (not just localhost)
if [[ "${BASE_URL}" != "http://localhost"* ]]; then
    check "HTTPS redirect"    "http://${BASE_URL#https://}" "301"
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ "$FAILURES" -gt 0 ]; then
    echo "❌ ${FAILURES} health check(s) FAILED"
    exit 1
else
    echo "✅ All health checks passed"
fi
