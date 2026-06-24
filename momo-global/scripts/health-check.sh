#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════
# MoMo Global — Health Check Script
# ═══════════════════════════════════════════════════════════
# Run periodically from monitoring / cron.
# ═══════════════════════════════════════════════════════════

API_URL="${API_URL:-http://localhost:4000}"
SLACK_WEBHOOK="${SLACK_WEBHOOK:-}"

check_endpoint() {
  local name="$1" url="$2"
  local status
  status=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "${url}" 2>/dev/null || echo "000")

  if [ "${status}" = "200" ]; then
    echo "✅ ${name}: up (${status})"
    return 0
  else
    echo "❌ ${name}: down (${status})"
    return 1
  fi
}

FAILED=0

echo "════════════════════════════════════════"
echo "  MoMo Global — Health Check"
echo "  $(date '+%Y-%m-%d %H:%M:%S')"
echo "════════════════════════════════════════"

check_endpoint "API"        "${API_URL}/health"       || FAILED=1
check_endpoint "Swagger"    "${API_URL}/api/docs"     || FAILED=1

echo "────────────────────────────────────────"
if [ "${FAILED}" -eq 0 ]; then
  echo "✅ All checks passed."
else
  echo "❌ Some checks failed."
  if [ -n "${SLACK_WEBHOOK}" ]; then
    curl -s -X POST -H 'Content-type: application/json' \
      --data "{\"attachments\":[{\"color\":\"danger\",\"title\":\"🔴 Health Check Failed — MoMo Global\",\"text\":\"API_URL: ${API_URL}\\nDate: $(date -u '+%Y-%m-%dT%H:%M:%SZ')\",\"ts\":$(date +%s)}]}" \
      "${SLACK_WEBHOOK}" > /dev/null 2>&1 || true
  fi
fi

exit "${FAILED}"
