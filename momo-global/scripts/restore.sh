#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════
# MoMo Global — Database Restore Script
# ═══════════════════════════════════════════════════════════
# Usage:
#   ./scripts/restore.sh <backup-file>          # local file
#   ./scripts/restore.sh s3://bucket/path.dump   # from S3
#   ./scripts/restore.sh latest                  # latest from S3
# ═══════════════════════════════════════════════════════════

BACKUP_SRC="${1:?Usage: restore.sh <backup-file|s3://path|latest>}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-momoglobal}"
DB_PASSWORD="${DB_PASSWORD:-}"
DB_NAME="${DB_NAME:-momoglobal}"
S3_BUCKET="${S3_BUCKET:-}"

export PGPASSWORD="${DB_PASSWORD}"

# Resolve source
if [ "${BACKUP_SRC}" = "latest" ]; then
  if [ -z "${S3_BUCKET}" ]; then
    echo "ERROR: S3_BUCKET must be set for 'latest' restore"
    exit 1
  fi
  LATEST=$(aws s3 cp "s3://${S3_BUCKET}/database/LATEST" -)
  BACKUP_SRC="s3://${S3_BUCKET}/database/${LATEST}"
fi

if [[ "${BACKUP_SRC}" == s3://* ]]; then
  echo "Downloading from S3: ${BACKUP_SRC}"
  TMPFILE=$(mktemp)
  aws s3 cp "${BACKUP_SRC}" "${TMPFILE}"
  RESTORE_FILE="${TMPFILE}"
else
  RESTORE_FILE="${BACKUP_SRC}"
fi

echo "Restoring ${RESTORE_FILE} → ${DB_HOST}:${DB_PORT}/${DB_NAME}"

if [[ "${RESTORE_FILE}" == *.gz ]]; then
  gunzip -c "${RESTORE_FILE}" | pg_restore --clean --if-exists --dbname="postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"
else
  pg_restore --clean --if-exists --dbname="postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}" "${RESTORE_FILE}"
fi

echo "Restore complete."

# Clean up temp file
if [[ "${BACKUP_SRC}" == s3://* ]]; then
  rm -f "${TMPFILE}"
fi
