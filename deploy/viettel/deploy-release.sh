#!/usr/bin/env bash
# Kịch bản phát hành zero-guesswork cho CIC NetZero 2050 (/opt/cic-web-netzero-current, cổng 127.0.0.1:3011).
# Hỗ trợ rollback tức thì (--rollback) và tuyệt đối không tác động Docker daemon hay dịch vụ khác.
set -euo pipefail

RELEASES_DIR="/opt/cic-web-netzero-releases"
CURRENT_LINK="/opt/cic-web-netzero-current"
CONFIG_ENV="/opt/cic-web-netzero-config/.env.production"
SERVICE_NAME="cic-web-netzero.service"
SERVICE_USER="netzeroweb"
HEALTH_URL="http://127.0.0.1:3011/api/health"

usage() {
  cat <<'EOF'
Dùng:
  sudo bash deploy-release.sh --source /path/to/cic-netzero-web
  sudo bash deploy-release.sh --rollback /opt/cic-web-netzero-releases/<timestamp>
EOF
}

if [[ "${EUID}" -ne 0 ]]; then
  echo "[deploy-netzero] Cần chạy bằng quyền root (sudo)." >&2
  exit 1
fi

if [[ "${1:-}" == "--rollback" ]]; then
  TARGET_DIR="${2:-}"
  [[ -d "${TARGET_DIR}" && -d "${TARGET_DIR}/.next" ]] || {
    echo "[deploy-netzero] Release rollback không hợp lệ: ${TARGET_DIR}" >&2
    exit 1
  }
  ln -sfn "${TARGET_DIR}" "${CURRENT_LINK}"
  systemctl restart "${SERVICE_NAME}"
  sleep 2
  curl --fail --silent --show-error "${HEALTH_URL}" >/dev/null
  echo "[deploy-netzero] Rollback thành công về ${TARGET_DIR}"
  exit 0
fi

if [[ "${1:-}" != "--source" || -z "${2:-}" ]]; then
  usage
  exit 1
fi

SOURCE_DIR="$(cd -- "${2}" && pwd -P)"
[[ -f "${SOURCE_DIR}/package.json" && -f "${SOURCE_DIR}/package-lock.json" ]] || {
  echo "[deploy-netzero] Thư mục source không hợp lệ: ${SOURCE_DIR}" >&2
  exit 1
}
[[ -s "${CONFIG_ENV}" ]] || {
  echo "[deploy-netzero] Thiếu tệp biến môi trường production: ${CONFIG_ENV}" >&2
  exit 1
}

# Kiểm tra biến môi trường bắt buộc trước khi build/migrate
set -a
# shellcheck source=/dev/null
source "${CONFIG_ENV}"
set +a

for req_var in DATA_SOURCE SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY DATABASE_URL ADMIN_SESSION_SECRET CUSTOMER_SESSION_SECRET; do
  if [[ -z "${!req_var:-}" ]]; then
    echo "[deploy-netzero] Thiếu biến môi trường bắt buộc: ${req_var}" >&2
    exit 1
  fi
done

if [[ "${DATA_SOURCE}" != "db" ]]; then
  echo "[deploy-netzero] Production bắt buộc DATA_SOURCE=db (hiện tại: ${DATA_SOURCE})." >&2
  exit 1
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET_DIR="${RELEASES_DIR}/${STAMP}"
PREVIOUS_TARGET="$(readlink -f "${CURRENT_LINK}" 2>/dev/null || true)"

mkdir -p "${RELEASES_DIR}" "${TARGET_DIR}"
rsync -a --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude '.env' \
  --exclude '.env.*' \
  --exclude 'supabase/backups' \
  "${SOURCE_DIR}/" "${TARGET_DIR}/"

cd "${TARGET_DIR}"
npm ci --no-audit --no-fund
npm run db:migrate
npm run build

chown -R root:"${SERVICE_USER}" "${TARGET_DIR}"
chmod -R u+rwX,g+rX,o-rwx "${TARGET_DIR}"

ln -sfn "${TARGET_DIR}" "${CURRENT_LINK}"
systemctl restart "${SERVICE_NAME}"

for i in $(seq 1 15); do
  if curl --fail --silent "${HEALTH_URL}" >/dev/null 2>&1; then
    echo "[deploy-netzero] Triển khai thành công: ${TARGET_DIR} (trước đó: ${PREVIOUS_TARGET:-none})"
    exit 0
  fi
  sleep 2
done

echo "[deploy-netzero] Healthcheck ${HEALTH_URL} thất bại! Đang tự động rollback..." >&2
if [[ -n "${PREVIOUS_TARGET}" && -d "${PREVIOUS_TARGET}" ]]; then
  ln -sfn "${PREVIOUS_TARGET}" "${CURRENT_LINK}"
  systemctl restart "${SERVICE_NAME}" || true
fi
exit 1
