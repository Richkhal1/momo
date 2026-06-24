#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════
# MoMo Global — Database Backup Script
# ═══════════════════════════════════════════════════════════
# Schedule via cron (copy to /etc/cron.d/ or crontab -e):
#   0 2 * * * root /opt/momoglobal/scripts/backup.sh
# ═══════════════════════════════════════════════════════════

# ── Configuration ────────────────────────────────────────
BACKUP_DIR="${BACKUP_DIR:-/opt/momoglobal/backups}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-momoglobal}"
DB_PASSWORD="${DB_PASSWORD:-}"
DB_NAME="${DB_NAME:-momoglobal}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
S3_BUCKET="${S3_BUCKET:-}"
SLACK_WEBHOOK="${SLACK_WEBHOOK:-}"
DATE="$(date +%Y%m%d_%H%M%S)"
FILENAME="${DB_NAME}_${DATE}.dump"
LOG="${BACKUP_DIR}/backup.log"

# ── Prerequisites ────────────────────────────────────────
mkdir -p "${BACKUP_DIR}"
export PGPASSWORD="${DB_PASSWORD}"

# ── Helpers ──────────────────────────────────────────────
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "${LOG}"
}

notify_slack() {
  if [ -n "${SLACK_WEBHOOK}" ]; then
    local color="$1" title="$2" message="$3"
    curl -s -X POST -H 'Content-type: application/json' \
      --data "{\"attachments\":[{\"color\":\"${color}\",\"title\":\"${title}\",\"text\":\"${message}\",\"ts\":$(date +%s)}]}" \
      "${SLACK_WEBHOOK}" > /dev/null 2>&1 || true
  fi
}

cleanup_old() {
  log "Removing backups older than ${RETENTION_DAYS} days..."
  find "${BACKUP_DIR}" -name "${DB_NAME}_*.dump" -mtime "+${RETENTION_DAYS}" -delete
  find "${BACKUP_DIR}" -name "${DB_NAME}_*.dump.gz" -mtime "+${RETENTION_DAYS}" -delete
}

# ── Backup ───────────────────────────────────────────────
log "Starting backup: ${FILENAME}"

if ! pg_dump \
  --host="${DB_HOST}" \
  --port="${DB_PORT}" \
  --username="${DB_USER}" \
  --dbname="${DB_NAME}" \
  --format=custom \
  --compress=9 \
  --verbose \
  --file="${BACKUP_DIR}/${FILENAME}" 2>> "${LOG}"; then

  log "ERROR: Backup failed!"
  notify_slack "danger" "❌ Backup Failed — ${DB_NAME}" \
    "Host: ${DB_HOST}\nDate: ${DATE}\nSee: ${LOG}"
  exit 1
fi

# Compress with gzip (double-compression for archival)
gzip -f "${BACKUP_DIR}/${FILENAME}"
FILE="${BACKUP_DIR}/${FILENAME}.gz"
SIZE="$(du -h "${FILE}" | cut -f1)"

log "Backup completed: ${FILE} (${SIZE})"

# ── Verify integrity ─────────────────────────────────────
log "Verifying backup integrity..."
pg_restore --list "${FILE}" > /dev/null 2>> "${LOG}" || {
  log "ERROR: Backup integrity check failed!"
  notify_slack "danger" "❌ Backup Corrupted — ${DB_NAME}" \
    "File: ${FILE}\nDate: ${DATE}"
  exit 1
}
log "Integrity check passed."

# ── Upload to S3 (optional) ─────────────────────────────
if [ -n "${S3_BUCKET}" ]; then
  log "Uploading to S3: s3://${S3_BUCKET}/database/${FILENAME}.gz"
  if aws s3 cp "${FILE}" "s3://${S3_BUCKET}/database/${FILENAME}.gz" --storage-class STANDARD_IA 2>> "${LOG}"; then
    log "Upload complete."

    # Upload latest marker
    echo "${FILENAME}.gz" | aws s3 cp - "s3://${S3_BUCKET}/database/LATEST" > /dev/null 2>> "${LOG}"
  else
    log "WARNING: S3 upload failed — backup remains on disk."
  fi
fi

# ── Retention cleanup ────────────────────────────────────
cleanup_old

# ── Notification ─────────────────────────────────────────
notify_slack "good" "✅ Backup Successful — ${DB_NAME}" \
  "File: ${FILENAME}.gz (${SIZE})\nHost: ${DB_HOST}\nRetention: ${RETENTION_DAYS} days"

log "Backup process complete."

# ── Restore Command Reference ────────────────────────────
# Latest backup:
#   gunzip -c backups/momoglobal_latest.dump.gz | pg_restore --clean --dbname=momoglobal
#
# Point-in-time:
#   pg_restore --clean --dbname=momoglobal backups/momoglobal_20250401_020000.dump
#
# From S3:
#   aws s3 cp s3://BUCKET/database/$(aws s3 cp s3://BUCKET/database/LATEST -) - | gunzip | pg_restore --clean --dbname=momoglobal
