#!/usr/bin/env bash
set -euo pipefail

cd /opt/hotel-saas

run_privileged() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  else
    sudo "$@"
  fi
}

can_write_dir() {
  [ "$(id -u)" -eq 0 ] || [ -w "$1" ]
}

read_file_safe() {
  local file="$1"
  if [ -r "${file}" ]; then
    cat "${file}"
  elif [ "$(id -u)" -ne 0 ]; then
    sudo cat "${file}"
  fi
}

read_env_value() {
  local key="$1"
  local file="${2:-.env}"
  if [ ! -f "${file}" ] && ! sudo test -f "${file}" 2>/dev/null; then
    return 0
  fi
  local line
  line=$(read_file_safe "${file}" | grep -E "^[[:space:]]*(export[[:space:]]+)?${key}=" | tail -n 1 || true)
  if [ -z "${line}" ]; then
    return 0
  fi
  local val="${line#*=}"
  val="${val%$'\r'}"
  val="${val#\"}"
  val="${val%\"}"
  val="${val#\'}"
  val="${val%\'}"
  printf '%s' "${val}"
}

upsert_env_value() {
  local key="$1"
  local val="$2"
  local file="${3:-.env}"
  local tmp
  tmp="$(mktemp)"

  if [ -f "${file}" ] || sudo test -f "${file}" 2>/dev/null; then
    read_file_safe "${file}" | grep -vE "^[[:space:]]*(export[[:space:]]+)?${key}=" > "${tmp}" || true
  fi

  if printf '%s' "${val}" | grep -q '[[:space:]]'; then
    printf '%s="%s"\n' "${key}" "${val}" >> "${tmp}"
  else
    printf '%s=%s\n' "${key}" "${val}" >> "${tmp}"
  fi

  if can_write_dir "$(dirname "${file}")" && { [ ! -e "${file}" ] || [ -w "${file}" ]; }; then
    mv "${tmp}" "${file}"
    chmod 600 "${file}"
  else
    run_privileged mv "${tmp}" "${file}"
    run_privileged chmod 600 "${file}"
    run_privileged chown "$(id -un):$(id -gn)" "${file}" || true
  fi
}

sync_metrics_key_file() {
  local key_file="$1"
  local key_value="$2"
  local key_dir
  key_dir="$(dirname "${key_file}")"

  if can_write_dir "${key_dir}"; then
    mkdir -p "${key_dir}"
    printf '%s' "${key_value}" > "${key_file}"
    chmod 644 "${key_file}"
  else
    sudo mkdir -p "${key_dir}"
    printf '%s' "${key_value}" | sudo tee "${key_file}" >/dev/null
    sudo chmod 644 "${key_file}"
  fi
}

inspect_container_field() {
  local container="$1"
  local format="$2"
  if docker container inspect "${container}" >/dev/null 2>&1; then
    (docker inspect --format="${format}" "${container}" 2>/dev/null || true) | tr -d '\r\n'
  fi
}

LAST_CADDY_BACKUP=""
LAST_CADDY_MODE=""

patch_caddyfile_luxustay() {
  local f="$1"
  LAST_CADDY_BACKUP=""
  LAST_CADDY_MODE=""

  if [ ! -f "${f}" ] && ! sudo test -f "${f}" 2>/dev/null; then
    return 1
  fi
  if ! read_file_safe "${f}" | grep -q 'luxustay\.duckdns\.org'; then
    return 1
  fi

  local need_geo=0 need_block=0
  if read_file_safe "${f}" | grep -qi 'geolocation=()'; then
    need_geo=1
  fi
  if ! read_file_safe "${f}" | awk '
    /luxustay\.duckdns\.org/ && /\{/ { in_lux=1; depth=0 }
    in_lux {
      line=$0
      if (line ~ /handle[[:space:]]+@blocked(_internal)?/) { found=1 }
      o=gsub(/\{/, "{", line)
      c=gsub(/\}/, "}", line)
      depth += o - c
      if (depth <= 0) { in_lux=0 }
    }
    END { exit(found ? 0 : 1) }
  '; then
    need_block=1
  fi

  if [ "${need_geo}" -eq 0 ] && [ "${need_block}" -eq 0 ]; then
    return 1
  fi

  local orig_mode backup_dir backup_file tmp ts
  orig_mode="$(stat -c '%a' "${f}" 2>/dev/null || sudo stat -c '%a' "${f}" 2>/dev/null || echo 644)"
  ts="$(date +%Y%m%d%H%M%S)"
  backup_dir="/opt/hotel-saas/caddy-backups"
  backup_file="${backup_dir}/$(basename "${f}").bak-${ts}"

  if can_write_dir "/opt/hotel-saas"; then
    mkdir -p "${backup_dir}"
  else
    run_privileged mkdir -p "${backup_dir}"
  fi

  tmp="$(mktemp)"
  read_file_safe "${f}" | awk -v inject_block="${need_block}" '
    BEGIN { injected=0 }
    {
      if (inject_block == 1 && ($0 ~ /^[[:space:]]*@blocked_internal[[:space:]]+path \/metrics/ || $0 ~ /^[[:space:]]*respond[[:space:]]+@blocked_internal[[:space:]]+403/)) {
        next
      }
      gsub(/[Gg][Ee][Oo][Ll][Oo][Cc][Aa][Tt][Ii][Oo][Nn]=\(\)/, "geolocation=(self)")
      print $0
      if (inject_block == 1 && !injected && $0 ~ /luxustay\.duckdns\.org/ && $0 ~ /\{/) {
        print "    @blocked_internal path /metrics /metrics/* /swagger*"
        print "    handle @blocked_internal {"
        print "        respond 403"
        print "    }"
        injected=1
      }
    }
  ' > "${tmp}"

  if [ -w "${f}" ] && can_write_dir "${backup_dir}"; then
    cp -p "${f}" "${backup_file}"
    cat "${tmp}" > "${f}"
    chmod "${orig_mode}" "${f}"
  else
    run_privileged cp -p "${f}" "${backup_file}"
    run_privileged tee "${f}" < "${tmp}" >/dev/null
    run_privileged chmod "${orig_mode}" "${f}"
  fi

  rm -f "${tmp}"
  LAST_CADDY_BACKUP="${backup_file}"
  LAST_CADDY_MODE="${orig_mode}"
  return 0
}

restore_caddyfile_backup() {
  local f="$1"
  local backup_file="$2"
  local orig_mode="${3:-644}"
  if [ -z "${backup_file}" ]; then
    return 0
  fi
  if [ -f "${backup_file}" ] || sudo test -f "${backup_file}" 2>/dev/null; then
    if [ -w "${f}" ] && [ -r "${backup_file}" ]; then
      cat "${backup_file}" > "${f}"
      chmod "${orig_mode}" "${f}"
    else
      read_file_safe "${backup_file}" | run_privileged tee "${f}" >/dev/null
      run_privileged chmod "${orig_mode}" "${f}"
    fi
  fi
}

if [ -z "${IMAGE_TAG:-}" ]; then
  echo "❌ IMAGE_TAG is empty; refusing to deploy bare :latest!"
  exit 1
fi

echo "[0/6] Ensuring VPS .env hygiene (JWT secret & SePay/SMTP sync)..."
if can_write_dir "/opt/hotel-saas"; then
  touch .env
  cp .env .env.bak
  chmod 600 .env .env.bak
else
  run_privileged touch .env
  run_privileged cp .env .env.bak
  run_privileged chmod 600 .env .env.bak
  run_privileged chown "$(id -un):$(id -gn)" .env .env.bak || true
fi

CURRENT_JWT="$(read_env_value JWT_SECRET_KEY .env)"
LOWER_JWT="$(printf '%s' "${CURRENT_JWT}" | tr '[:upper:]' '[:lower:]')"
NEED_JWT_ROTATE=0
if [ -z "${CURRENT_JWT}" ] || [ "${#CURRENT_JWT}" -lt 32 ]; then
  NEED_JWT_ROTATE=1
fi
if [ "${CURRENT_JWT}" = "DevOnly_SuperSecretKey_ChangeInProduction_AtLeast32Chars!" ] || \
   [ "${CURRENT_JWT}" = "HotelSaasPlatform2026EnterpriseSuperSecretKey32BytesLong!" ] || \
   [ "${CURRENT_JWT}" = "YourSuperSecretKeyMustBeAtLeast32CharactersLongForJwt!" ]; then
  NEED_JWT_ROTATE=1
fi
if printf '%s' "${LOWER_JWT}" | grep -qE 'devonly|changeinproduction'; then
  NEED_JWT_ROTATE=1
fi
if [ "${NEED_JWT_ROTATE}" -eq 1 ]; then
  NEW_JWT="$(openssl rand -base64 48 | tr -d '\n')"
  upsert_env_value JWT_SECRET_KEY "${NEW_JWT}" .env
  echo "✔ Rotated placeholder JWT_SECRET_KEY on VPS (.env backed up to .env.bak)"
else
  echo "✔ Existing JWT_SECRET_KEY passed production guard."
fi

export JWT_SECRET_KEY="$(read_env_value JWT_SECRET_KEY .env)"
echo "✔ Effective JWT_SECRET_KEY length: ${#JWT_SECRET_KEY} chars"

LEGACY_JWT_SECRET="$(read_env_value JWT_SECRET .env)"
if [ -n "${LEGACY_JWT_SECRET}" ]; then
  upsert_env_value JWT_SECRET "${JWT_SECRET_KEY}" .env
  export JWT_SECRET="${JWT_SECRET_KEY}"
fi

SYNCED_COUNT=0
if [ -n "${SEPAY_API_KEY:-}" ]; then
  upsert_env_value SEPAY_API_KEY "${SEPAY_API_KEY}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
if [ -n "${SEPAY_PLATFORM_BANK_NAME:-}" ]; then
  upsert_env_value SEPAY_PLATFORM_BANK_NAME "${SEPAY_PLATFORM_BANK_NAME}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
if [ -n "${SEPAY_PLATFORM_ACCOUNT:-}" ]; then
  upsert_env_value SEPAY_PLATFORM_ACCOUNT "${SEPAY_PLATFORM_ACCOUNT}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
if [ -n "${SEPAY_PLATFORM_ACCOUNT_HOLDER:-}" ]; then
  upsert_env_value SEPAY_PLATFORM_ACCOUNT_HOLDER "${SEPAY_PLATFORM_ACCOUNT_HOLDER}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
if [ -n "${SEPAY_OVERRIDE_AMOUNT_VND:-}" ]; then
  upsert_env_value SEPAY_OVERRIDE_AMOUNT_VND "${SEPAY_OVERRIDE_AMOUNT_VND}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
if [ -n "${SMTP_USERNAME:-}" ]; then
  upsert_env_value SMTP_USERNAME "${SMTP_USERNAME}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
if [ -n "${SMTP_PASSWORD:-}" ]; then
  upsert_env_value SMTP_PASSWORD "${SMTP_PASSWORD}" .env
  SYNCED_COUNT=$((SYNCED_COUNT + 1))
fi
echo "✔ Synced ${SYNCED_COUNT} SePay/SMTP environment variable(s) into VPS .env."

# Sync optional Gemini AI runtime configuration without overwriting an existing VPS key when secret is unset
if [ -n "${GEMINI_API_KEY:-}" ]; then
  upsert_env_value GEMINI_API_KEY "${GEMINI_API_KEY}" .env
  echo "✔ Updated GEMINI_API_KEY in VPS .env (value redacted)."
fi
if [ -n "${GEMINI_MODEL:-}" ]; then
  upsert_env_value GEMINI_MODEL "${GEMINI_MODEL}" .env
fi
EFFECTIVE_GEMINI_KEY="$(read_env_value GEMINI_API_KEY .env)"
export GEMINI_API_KEY="${EFFECTIVE_GEMINI_KEY}"
EFFECTIVE_GEMINI_MODEL="$(read_env_value GEMINI_MODEL .env)"
export GEMINI_MODEL="${EFFECTIVE_GEMINI_MODEL:-gemini-3.5-flash-lite}"
if [ -n "${EFFECTIVE_GEMINI_KEY}" ]; then
  echo "✔ Gemini AI key configured in VPS .env (model=${GEMINI_MODEL})."
else
  echo "ℹ️ GEMINI_API_KEY not set in VPS .env; AI endpoints will run in rule-fallback mode."
fi

EFFECTIVE_METRICS_KEY="${METRICS_API_KEY:-$(read_env_value METRICS_API_KEY .env)}"
if [ -z "${EFFECTIVE_METRICS_KEY}" ]; then
  EFFECTIVE_METRICS_KEY="$(openssl rand -hex 24)"
  upsert_env_value METRICS_API_KEY "${EFFECTIVE_METRICS_KEY}" .env
  echo "✔ Generated METRICS_API_KEY in VPS .env (len=${#EFFECTIVE_METRICS_KEY})."
else
  echo "✔ Existing METRICS_API_KEY preserved (len=${#EFFECTIVE_METRICS_KEY})."
fi
export METRICS_API_KEY="${EFFECTIVE_METRICS_KEY}"

echo "[1/6] Authenticating Docker with GHCR on VPS..."
printf '%s' "${GHCR_TOKEN}" | docker login ghcr.io -u "${GHCR_USERNAME}" --password-stdin

ROLLBACK_FILE="/opt/hotel-saas/.rollback_state"
PREV_BACKEND_IMG="$(inspect_container_field hotelsaas-backend-api '{{.Image}}')"
PREV_FRONTEND_IMG="$(inspect_container_field hotelsaas-frontend-app '{{.Image}}')"
if [ -z "${PREV_FRONTEND_IMG}" ]; then
  PREV_FRONTEND_IMG="$(inspect_container_field hotelsaas-frontend-spa '{{.Image}}')"
fi
PREV_BACKEND_REF="$(inspect_container_field hotelsaas-backend-api '{{.Config.Image}}')"
if { [ -z "${PREV_BACKEND_REF}" ] || [ "${PREV_BACKEND_REF}" = "<no value>" ]; } && [ -n "${PREV_BACKEND_IMG}" ]; then
  PREV_BACKEND_REF="$( (docker inspect --format='{{index .RepoTags 0}}' "${PREV_BACKEND_IMG}" 2>/dev/null || true) | tr -d '\r\n' )"
fi
PREV_IMAGE_TAG="$(printf '%s' "${PREV_BACKEND_REF##*:}" | tr -d '\r\n')"
if [ -z "${PREV_IMAGE_TAG}" ] || [ "${PREV_IMAGE_TAG}" = "${PREV_BACKEND_REF}" ] || [ "${PREV_IMAGE_TAG}" = "<no value>" ]; then
  PREV_IMAGE_TAG="latest"
fi

if { [ -n "${PREV_BACKEND_IMG}" ] || [ -n "${PREV_FRONTEND_IMG}" ]; } && { [ ! -f "${ROLLBACK_FILE}" ] || [ "${PREV_IMAGE_TAG}" != "${IMAGE_TAG}" ]; }; then
  TMP_ROLLBACK="$(mktemp)"
  {
    echo "PREV_BACKEND_IMG=${PREV_BACKEND_IMG}"
    echo "PREV_FRONTEND_IMG=${PREV_FRONTEND_IMG}"
    echo "PREV_IMAGE_TAG=${PREV_IMAGE_TAG}"
  } > "${TMP_ROLLBACK}"
  if can_write_dir "/opt/hotel-saas" && { [ ! -e "${ROLLBACK_FILE}" ] || [ -w "${ROLLBACK_FILE}" ]; }; then
    mv "${TMP_ROLLBACK}" "${ROLLBACK_FILE}"
    chmod 600 "${ROLLBACK_FILE}"
  else
    run_privileged mv "${TMP_ROLLBACK}" "${ROLLBACK_FILE}"
    run_privileged chmod 600 "${ROLLBACK_FILE}"
    run_privileged chown "$(id -un):$(id -gn)" "${ROLLBACK_FILE}" || true
  fi
  echo "✔ Saved rollback snapshot to ${ROLLBACK_FILE} (tag=${PREV_IMAGE_TAG})"
fi

echo "[2/6] Pulling immutable images (${IMAGE_TAG}) from GHCR..."
if [ -f deploy/docker-compose.staging.override.yml ]; then
  IMAGE_TAG="${IMAGE_TAG}" docker compose --env-file .env -f docker-compose.staging.yml -f deploy/docker-compose.staging.override.yml pull
else
  IMAGE_TAG="${IMAGE_TAG}" docker compose --env-file .env -f docker-compose.staging.yml pull
fi

echo "[3/6] Gracefully rolling update backend & frontend containers (${IMAGE_TAG})..."
if [ -f deploy/docker-compose.staging.override.yml ]; then
  IMAGE_TAG="${IMAGE_TAG}" docker compose --env-file .env -f docker-compose.staging.yml -f deploy/docker-compose.staging.override.yml up -d --no-deps backend frontend
else
  IMAGE_TAG="${IMAGE_TAG}" docker compose --env-file .env -f docker-compose.staging.yml up -d --no-deps backend frontend
fi

echo "[4/6] Syncing Prometheus metrics key & deploying observability stack..."
if [ -f docker/docker-compose.observability.yml ]; then
  EFFECTIVE_GF_PASSWORD="${GF_SECURITY_ADMIN_PASSWORD:-$(read_env_value GF_SECURITY_ADMIN_PASSWORD .env)}"
  EFFECTIVE_METRICS_KEY="${METRICS_API_KEY:-$(read_env_value METRICS_API_KEY .env)}"
  METRICS_KEY_FILE="${PROMETHEUS_METRICS_KEY_FILE:-$(read_env_value PROMETHEUS_METRICS_KEY_FILE .env)}"
  METRICS_KEY_FILE="${METRICS_KEY_FILE:-/etc/hotelsaas/metrics_api_key}"

  if [ -n "${EFFECTIVE_METRICS_KEY}" ]; then
    sync_metrics_key_file "${METRICS_KEY_FILE}" "${EFFECTIVE_METRICS_KEY}"
    echo "✔ Synced Prometheus metrics key file: ${METRICS_KEY_FILE} (mode 644)"
  elif [ ! -f "${METRICS_KEY_FILE}" ]; then
    sync_metrics_key_file "${METRICS_KEY_FILE}" ""
    echo "⚠️ METRICS_API_KEY not set in .env; initialized empty ${METRICS_KEY_FILE} so Prometheus can start."
  fi

  OBSERVABILITY_NETWORK="${OBSERVABILITY_NETWORK:-$(read_env_value OBSERVABILITY_NETWORK .env)}"
  if [ -z "${OBSERVABILITY_NETWORK}" ]; then
    if docker network inspect treeseo-production_edge >/dev/null 2>&1; then
      OBSERVABILITY_NETWORK="treeseo-production_edge"
    else
      OBSERVABILITY_NETWORK="hotelsaas-staging-network"
    fi
  fi
  export OBSERVABILITY_NETWORK
  echo "✔ Observability shared network: ${OBSERVABILITY_NETWORK}"

  if [ -n "${EFFECTIVE_GF_PASSWORD}" ]; then
    OBSERVABILITY_NETWORK="${OBSERVABILITY_NETWORK}" docker compose -p docker --env-file .env -f docker/docker-compose.observability.yml up -d
  else
    echo "ℹ️ GF_SECURITY_ADMIN_PASSWORD not set in .env; updating Prometheus/Loki/Promtail without recreating Grafana."
    OBSERVABILITY_NETWORK="${OBSERVABILITY_NETWORK}" GF_SECURITY_ADMIN_PASSWORD="__unused_prometheus_only__" docker compose -p docker --env-file .env -f docker/docker-compose.observability.yml up -d --no-deps prometheus loki promtail
  fi
fi

echo "[5/6] Auto-discovering Caddy & patching geolocation=(self) + /metrics,/swagger 403 block for luxustay.duckdns.org..."
CADDY_HANDLED=0

CADDY_CONTAINER="$(docker ps --format '{{.Names}}\t{{.Image}}' | awk 'tolower($1) ~ /caddy/ || tolower($2) ~ /caddy/ {print $1; exit}' || true)"
if [ -n "${CADDY_CONTAINER}" ]; then
  CADDY_HANDLED=1
  echo "✔ Found Caddy Docker container: ${CADDY_CONTAINER}"
  CANDIDATE_FILES=()
  while IFS= read -r mount_src; do
    [ -n "${mount_src}" ] || continue
    if [ -f "${mount_src}" ] || sudo test -f "${mount_src}" 2>/dev/null; then
      case "$(basename "${mount_src}")" in
        *.bak*) ;;
        *) CANDIDATE_FILES+=("${mount_src}") ;;
      esac
    elif [ -d "${mount_src}" ] || sudo test -d "${mount_src}" 2>/dev/null; then
      while IFS= read -r found_file; do
        [ -n "${found_file}" ] || continue
        CANDIDATE_FILES+=("${found_file}")
      done < <( (find "${mount_src}" -maxdepth 2 -type f \( -name '*.caddy' -o -name 'Caddyfile*' \) ! -name '*.bak*' 2>/dev/null || run_privileged find "${mount_src}" -maxdepth 2 -type f \( -name '*.caddy' -o -name 'Caddyfile*' \) ! -name '*.bak*' 2>/dev/null || true) | sort -u )
    fi
  done < <(docker inspect --format '{{range .Mounts}}{{.Source}}{{"\n"}}{{end}}' "${CADDY_CONTAINER}" 2>/dev/null || true)

  PATCHED_RECORDS=()
  if [ "${#CANDIDATE_FILES[@]}" -gt 0 ]; then
    for f in "${CANDIDATE_FILES[@]}"; do
      if read_file_safe "${f}" | grep -q 'luxustay\.duckdns\.org'; then
        if patch_caddyfile_luxustay "${f}"; then
          PATCHED_RECORDS+=("${f}|${LAST_CADDY_BACKUP}|${LAST_CADDY_MODE}")
          echo "✔ Patched luxustay.duckdns.org Caddy rules (geolocation + 403 /metrics,/swagger) in ${f} (backup: ${LAST_CADDY_BACKUP})"
        fi
      fi
    done
  fi

  if [ "${#PATCHED_RECORDS[@]}" -gt 0 ]; then
    if ! docker exec "${CADDY_CONTAINER}" caddy validate --config /etc/caddy/Caddyfile; then
      echo "❌ Patched Caddy config failed validation; restoring backups..." >&2
      for rec in "${PATCHED_RECORDS[@]}"; do
        IFS='|' read -r orig_f bak_f orig_m <<< "${rec}"
        restore_caddyfile_backup "${orig_f}" "${bak_f}" "${orig_m}"
      done
      exit 1
    fi
    docker exec "${CADDY_CONTAINER}" caddy reload --config /etc/caddy/Caddyfile
    echo "✔ Validated and reloaded ${CADDY_CONTAINER}."
  else
    docker exec "${CADDY_CONTAINER}" caddy reload --config /etc/caddy/Caddyfile || echo "⚠️ Caddy reload returned non-zero (continuing)"
  fi
fi

if [ -f /etc/caddy/Caddyfile ] || sudo test -f /etc/caddy/Caddyfile 2>/dev/null; then
  CADDY_HANDLED=1
  echo "✔ Found host Caddyfile: /etc/caddy/Caddyfile"
  if patch_caddyfile_luxustay "/etc/caddy/Caddyfile"; then
    HOST_CADDY_BACKUP="${LAST_CADDY_BACKUP}"
    HOST_CADDY_MODE="${LAST_CADDY_MODE}"
    if command -v caddy >/dev/null 2>&1; then
      if ! run_privileged caddy validate --config /etc/caddy/Caddyfile; then
        echo "❌ Patched /etc/caddy/Caddyfile failed validation; restoring backup..." >&2
        restore_caddyfile_backup "/etc/caddy/Caddyfile" "${HOST_CADDY_BACKUP}" "${HOST_CADDY_MODE}"
        exit 1
      fi
    fi
    if command -v systemctl >/dev/null 2>&1 && systemctl is-active --quiet caddy 2>/dev/null; then
      run_privileged systemctl reload caddy
      echo "✔ Patched luxustay.duckdns.org Caddy rules in /etc/caddy/Caddyfile and reloaded systemd caddy."
    elif command -v caddy >/dev/null 2>&1; then
      run_privileged caddy reload --config /etc/caddy/Caddyfile
      echo "✔ Patched luxustay.duckdns.org Caddy rules in /etc/caddy/Caddyfile and reloaded host caddy."
    fi
  fi
fi

if [ "${CADDY_HANDLED}" -eq 0 ]; then
  echo "ℹ️ No Caddy container or host /etc/caddy/Caddyfile found in standard locations."
fi

echo "[6/6] Verifying health probes..."
HEALTHY=0
for i in $(seq 1 20); do
  if curl -sk https://luxustay.duckdns.org/health | grep -q '"status":"healthy"'; then
    READY_CODE=$(curl -sk -o /dev/null -w "%{http_code}" https://luxustay.duckdns.org/health/ready || echo "000")
    if [ "$READY_CODE" = "200" ]; then
      HEALTHY=1
      break
    fi
  fi
  echo "Waiting for health check probe ($i/20)..."
  sleep 3
done

if [ "$HEALTHY" -ne 1 ]; then
  echo "❌ Health check (/health & /health/ready) failed after 60 seconds!"
  echo "--- Compose JWT lines (values redacted) ---"
  grep -iE 'jwt|env_file' docker-compose.staging.yml | sed 's/=.*/=<REDACTED>/' || true
  docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' hotelsaas-backend-api | grep -i jwt | awk -F= '{print $1 " (len=" length($2) ")"}' || true
  docker logs --tail 80 hotelsaas-backend-api || true
  exit 1
fi

PERM_HEADER="$(curl -skI https://luxustay.duckdns.org/booking | grep -i '^permissions-policy:' | tr -d '\r' || true)"
echo "✔ Live header: ${PERM_HEADER:-<none>}"
if printf '%s' "${PERM_HEADER}" | grep -qi 'geolocation=()'; then
  echo "⚠️ WARNING: Live Permissions-Policy still blocks geolocation=(): ${PERM_HEADER} (non-fatal; continuing smoke checks)" >&2
  echo "--- Diagnostics ---" >&2
  docker ps --format '{{.Names}} ({{.Image}})' >&2 || true
  systemctl is-active caddy >&2 || true
  grep -rli 'Permissions-Policy' /etc/caddy /opt/hotel-saas 2>/dev/null >&2 || sudo grep -rli 'Permissions-Policy' /etc/caddy /opt/hotel-saas 2>/dev/null >&2 || true
fi

FIRST_PROP_ID="$(curl -sk "https://luxustay.duckdns.org/api/public/properties?pageSize=1" | grep -oE '"id":"[0-9a-f-]{36}"' | head -n 1 | cut -d'"' -f4 || true)"
if [ -n "${FIRST_PROP_ID}" ]; then
  # A confirmation code must identify a real reservation. Probe only the public
  # property configuration, without creating a booking or initiating a payment.
  VIETQR_RESP="$(curl -sS --max-time 20 -w "\n%{http_code}" -X POST "https://luxustay.duckdns.org/api/public/payments/vietqr/generate" \
    -H "Content-Type: application/json" \
    -d "{\"propertyId\":\"${FIRST_PROP_ID}\",\"amount\":500000}")"
  VIETQR_CODE="${VIETQR_RESP##*$'\n'}"
  VIETQR_BODY="${VIETQR_RESP%$'\n'*}"
  if [ "${VIETQR_CODE}" = "200" ] && grep -Eq '"qrImageUrl"[[:space:]]*:[[:space:]]*"[^"]+"' <<<"${VIETQR_BODY}"; then
    echo "✔ Live VietQR property probe returned a QR image URL (HTTP 200)."
  elif [ "${VIETQR_CODE}" = "422" ] && grep -Eq '"errorCode"[[:space:]]*:[[:space:]]*"ERR_BANK_ACCOUNT_NOT_CONFIGURED"' <<<"${VIETQR_BODY}"; then
    echo "⚠️ Live VietQR endpoint available, selected property has no bank account configured (HTTP 422)."
  else
    echo "❌ Live VietQR property probe failed (HTTP ${VIETQR_CODE})." >&2
    exit 1
  fi
else
  echo "⚠️ Could not parse a property ID for live VietQR smoke probe."
fi

METRICS_ROOT_CODE="$(curl -sk -o /dev/null -w "%{http_code}" https://luxustay.duckdns.org/metrics || echo "000")"
SWAGGER_ROOT_CODE="$(curl -sk -o /dev/null -w "%{http_code}" https://luxustay.duckdns.org/swagger || echo "000")"
echo "✔ Live internal block check: /metrics=${METRICS_ROOT_CODE}, /swagger=${SWAGGER_ROOT_CODE}"
if [ "${METRICS_ROOT_CODE}" != "403" ] || [ "${SWAGGER_ROOT_CODE}" != "403" ]; then
  echo "❌ Live /metrics or /swagger did not return HTTP 403 (got metrics=${METRICS_ROOT_CODE}, swagger=${SWAGGER_ROOT_CODE})!" >&2
  docker ps --format '{{.Names}} ({{.Image}})' >&2 || true
  if [ -n "${CADDY_CONTAINER:-}" ]; then
    docker exec "${CADDY_CONTAINER}" caddy adapt --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null | grep -nE 'luxustay|metrics|swagger|respond|403|reverse_proxy' | head -n 40 >&2 || true
  fi
  exit 1
fi

echo "✅ Hotel SaaS Platform deployment verified (/health & /health/ready == 200, /metrics & /swagger == 403, public probes finished)!"
