#!/usr/bin/env bash
# Sao lưu định kỳ hằng ngày riêng cho CIC NetZero 2050 (schema cic_netzero + DB cic_netzero_auth + config).
# Gợi ý cron lệch giờ ERP2 và các hệ thống khác: 00 03 * * * /opt/cic-web-netzero-current/deploy/viettel/backup-netzero.sh
set -euo pipefail
umask 077

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/cic-web-netzero}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST_DIR="${BACKUP_ROOT}/${STAMP}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "${DEST_DIR}"

docker exec supabase-db pg_dump -U supabase_admin -d postgres \
  --schema=cic_netzero --no-owner --no-privileges \
  | gzip -9 > "${DEST_DIR}/cic_netzero_schema.sql.gz"

docker exec supabase-db pg_dump -U supabase_admin -d cic_netzero_auth \
  --no-owner --no-privileges \
  | gzip -9 > "${DEST_DIR}/cic_netzero_auth.sql.gz"

tar -czf "${DEST_DIR}/config_bundle.tar.gz" \
  -C / \
  opt/cic-web-netzero-config \
  opt/cic-web-netzero-auth 2>/dev/null || true

(
  cd "${DEST_DIR}"
  sha256sum cic_netzero_schema.sql.gz cic_netzero_auth.sql.gz config_bundle.tar.gz > SHA256SUMS
  sha256sum -c SHA256SUMS
)

# Xoay vòng giữ lại 14 ngày gần nhất
find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime +"${RETENTION_DAYS}" -exec rm -rf {} +
echo "[backup-netzero] Hoàn tất sao lưu & xác minh SHA-256 tại ${DEST_DIR}"
