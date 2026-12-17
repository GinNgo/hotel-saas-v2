#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# Hotel SaaS Platform v2 — VPS Staging Health, Deployment & Rollback Script
# ═══════════════════════════════════════════════════════════════════════════
set -euo pipefail

TARGET_DIR="/opt/hotel-saas"
DOMAIN="https://luxustay.duckdns.org"
ROLLBACK_FILE="${TARGET_DIR}/.rollback_state"
IMAGE_TAG_EXPLICIT=0
if [ -n "${IMAGE_TAG:-}" ]; then
  IMAGE_TAG_EXPLICIT=1
else
  IMAGE_TAG="latest"
fi
export IMAGE_TAG

ROLLBACK_MODE=0
for arg in "$@"; do
  case "$arg" in
    --rollback)
      ROLLBACK_MODE=1
      ;;
    *)
      echo "Unknown argument: ${arg}" >&2
      echo "Usage: $0 [--rollback]" >&2
      exit 2
      ;;
  esac
done

read_env_value() {
  local key="$1"
  local file="${2:-.env}"
  if [ ! -f "${file}" ]; then
    return 0
  fi
  local line
  line=$(grep -E "^[[:space:]]*(export[[:space:]]+)?${key}=" "${file}" | tail -n 1 || true)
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

inspect_container_field() {
  local container="$1"
  local format="$2"
  if docker container inspect "${container}" >/dev/null 2>&1; then
    (docker inspect --format="${format}" "${container}" 2>/dev/null || true) | tr -d '\r\n'
  fi
}

sync_metrics_key_file() {
  local key_file="$1"
  local key_value="$2"
  local key_dir
  key_dir="$(dirname "${key_file}")"

  if [ "$(id -u)" -eq 0 ] || [ -w "${key_dir}" ]; then
    mkdir -p "${key_dir}"
    printf '%s' "${key_value}" > "${key_file}"
    chmod 644 "${key_file}"
  else
    sudo mkdir -p "${key_dir}"
    printf '%s' "${key_value}" | sudo tee "${key_file}" >/dev/null
    sudo chmod 644 "${key_file}"
  fi
}

verify_health_probes() {
  local healthy=0
  for i in {1..20}; do
    local health_res ready_res
    health_res=$(curl -sk "${DOMAIN}/health" || echo "")
    ready_res=$(curl -sk "${DOMAIN}/health/ready" || echo "")
    if echo "${health_res}" | grep -q '"status":"healthy"' && echo "${ready_res}" | grep -q '"status":"ready"'; then
      echo "✔ Probes verified: /health (${health_res}) | /health/ready (${ready_res})"
      healthy=1
      break
    fi
    echo "  Waiting for health & readiness probes... (${i}/20)"
    sleep 3
  done
  [ "${healthy}" -eq 1 ]
}

restore_previous_images() {
  local backend_img="${1:-}"
  local frontend_img="${2:-}"
  if [ -z "${backend_img}" ] && [ -z "${frontend_img}" ]; then
    echo "⚠️ No previous container image IDs available for rollback." >&2
    return 1
  fi
  echo "⏪ Rolling back containers using IMAGE_TAG=${IMAGE_TAG} (${COMPOSE_FILES[*]})..."
  if [ -n "${backend_img}" ]; then
    docker tag "${backend_img}" "ghcr.io/ginngo/hotel-saas-backend:${IMAGE_TAG}"
  fi
  if [ -n "${frontend_img}" ]; then
    docker tag "${frontend_img}" "ghcr.io/ginngo/hotel-saas-frontend:${IMAGE_TAG}"
  fi
  docker compose "${COMPOSE_ENV_ARGS[@]}" "${COMPOSE_FILES[@]}" up -d --no-deps backend frontend
}

echo "=== [1/5] Navigating to deployment directory: ${TARGET_DIR} ==="
cd "${TARGET_DIR}"

COMPOSE_FILES=(-f docker-compose.staging.yml)
if [ -f deploy/docker-compose.staging.override.yml ]; then
  COMPOSE_FILES+=(-f deploy/docker-compose.staging.override.yml)
fi

COMPOSE_ENV_ARGS=()
if [ -f .env ]; then
  COMPOSE_ENV_ARGS+=(--env-file .env)
fi

echo "--- Container inventory BEFORE deploy/rollback ---"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

if [ "${ROLLBACK_MODE}" -eq 1 ]; then
  echo "=== [2/5] Manual rollback mode enabled ==="
  if [ ! -f "${ROLLBACK_FILE}" ]; then
    echo "❌ Rollback state file not found: ${ROLLBACK_FILE}" >&2
    exit 1
  fi

  PREV_BACKEND_IMG=""
  PREV_FRONTEND_IMG=""
  PREV_IMAGE_TAG=""
  # shellcheck disable=SC1090
  source "${ROLLBACK_FILE}"

  if [ -z "${PREV_BACKEND_IMG}" ] && [ -z "${PREV_FRONTEND_IMG}" ]; then
    echo "❌ Rollback state file contains no previous container images: ${ROLLBACK_FILE}" >&2
    exit 1
  fi

  if [ "${IMAGE_TAG_EXPLICIT}" -eq 0 ] && [ -n "${PREV_IMAGE_TAG:-}" ]; then
    IMAGE_TAG="${PREV_IMAGE_TAG}"
    export IMAGE_TAG
  fi

  echo "=== [3/5] Restoring previous images (recorded tag=${PREV_IMAGE_TAG:-unknown}) onto IMAGE_TAG=${IMAGE_TAG} ==="
  restore_previous_images "${PREV_BACKEND_IMG}" "${PREV_FRONTEND_IMG}"

  echo "=== [4/5] Verifying /health and /health/ready probes after rollback at ${DOMAIN} ==="
  if ! verify_health_probes; then
    echo "❌ Rollback health or readiness check FAILED after 60s!" >&2
    docker logs --tail 80 hotelsaas-backend-api || true
    exit 1
  fi

  echo "--- Container inventory AFTER rollback ---"
  docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
  echo "✅ Manual rollback successfully verified on ${DOMAIN}!"
  exit 0
fi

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
  {
    echo "PREV_BACKEND_IMG=${PREV_BACKEND_IMG}"
    echo "PREV_FRONTEND_IMG=${PREV_FRONTEND_IMG}"
    echo "PREV_IMAGE_TAG=${PREV_IMAGE_TAG}"
  } > "${ROLLBACK_FILE}"
  chmod 600 "${ROLLBACK_FILE}"
  echo "Saved rollback snapshot to ${ROLLBACK_FILE} (tag=${PREV_IMAGE_TAG})"
fi

echo "=== [2/5] Pulling production images from GHCR (IMAGE_TAG=${IMAGE_TAG}) ==="
docker compose "${COMPOSE_ENV_ARGS[@]}" "${COMPOSE_FILES[@]}" pull

echo "=== [3/5] Rolling update backend & frontend containers ==="
docker compose "${COMPOSE_ENV_ARGS[@]}" "${COMPOSE_FILES[@]}" up -d --no-deps backend frontend

echo "=== [4/5] Deploying observability stack (if configured) ==="
if [ -f docker/docker-compose.observability.yml ]; then
  EFFECTIVE_GF_PASSWORD="${GF_SECURITY_ADMIN_PASSWORD:-$(read_env_value GF_SECURITY_ADMIN_PASSWORD .env)}"
  EFFECTIVE_METRICS_KEY="${METRICS_API_KEY:-$(read_env_value METRICS_API_KEY .env)}"
  METRICS_KEY_FILE="${PROMETHEUS_METRICS_KEY_FILE:-$(read_env_value PROMETHEUS_METRICS_KEY_FILE .env)}"
  METRICS_KEY_FILE="${METRICS_KEY_FILE:-/etc/hotelsaas/metrics_api_key}"

  if [ -z "${EFFECTIVE_GF_PASSWORD}" ]; then
    echo "ℹ️ Skipping observability stack: GF_SECURITY_ADMIN_PASSWORD is not set in .env or environment."
  else
    if [ -n "${EFFECTIVE_METRICS_KEY}" ]; then
      sync_metrics_key_file "${METRICS_KEY_FILE}" "${EFFECTIVE_METRICS_KEY}"
      echo "✔ Synced Prometheus metrics key file: ${METRICS_KEY_FILE} (mode 644)"
    elif [ ! -f "${METRICS_KEY_FILE}" ]; then
      sync_metrics_key_file "${METRICS_KEY_FILE}" ""
      echo "⚠️ METRICS_API_KEY not set in .env; created empty placeholder ${METRICS_KEY_FILE} so Prometheus starts cleanly."
    fi

    if [ -f .env ]; then
      docker compose --env-file .env -f docker/docker-compose.observability.yml up -d
    else
      docker compose -f docker/docker-compose.observability.yml up -d
    fi

    if docker ps --format '{{.Names}}' | grep -qx 'hotelsaas-caddy'; then
      docker exec hotelsaas-caddy caddy reload --config /etc/caddy/Caddyfile || true
    fi
  fi
fi

echo "=== [5/5] Verifying /health and /health/ready probes at ${DOMAIN} ==="
if ! verify_health_probes; then
  echo "❌ Health or readiness check FAILED after 60s!" >&2
  docker logs --tail 80 hotelsaas-backend-api || true
  if [ -n "${PREV_BACKEND_IMG}" ] || [ -n "${PREV_FRONTEND_IMG}" ]; then
    echo "⚠️ Triggering automatic rollback to previous container images..." >&2
    if [ -n "${PREV_IMAGE_TAG:-}" ]; then
      IMAGE_TAG="${PREV_IMAGE_TAG}"
      export IMAGE_TAG
    fi
    restore_previous_images "${PREV_BACKEND_IMG}" "${PREV_FRONTEND_IMG}" || true
  fi
  echo "--- Container inventory AFTER failed deploy / rollback ---"
  docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
  exit 1
fi

echo "--- Container inventory AFTER deploy ---"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo "✅ Deployment successfully verified on ${DOMAIN} (IMAGE_TAG=${IMAGE_TAG})!"
