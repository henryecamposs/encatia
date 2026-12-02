#!/usr/bin/env bash
# Fecha y hora: 2026-12-01 19:27:00-04:00 (America/Caracas)
# Inicialización completa del Full-Stack esmasbarato.com en VPS Linveo (/opt/esmasbarato-stack/)
# Incluye: Postgres/PostGIS + Bootstrap Roles + GoTrue + 6 Migraciones SQL + Garage S3 + Media WebP

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STACK_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_ROOT="$(cd "${STACK_DIR}/../.." && pwd)"
MIGRATIONS_DIR="${MIGRATIONS_DIR:-${REPO_ROOT}/supabase/migrations}"

cd "${STACK_DIR}"

if [[ ! -f ".env" ]]; then
  echo "ERROR: Falta ${STACK_DIR}/.env. Copia .env.example y define contraseñas y JWTs reales."
  exit 1
fi

set -a
# shellcheck disable=SC1091
source ".env"
set +a

POSTGRES_DB="${POSTGRES_DB:-esmasbarato}"
POSTGRES_USER="${POSTGRES_USER:-postgres}"
GARAGE_S3_BUCKET="${GARAGE_S3_BUCKET:-esmasbarato-media}"

echo "==> [1/6] Levantando esmasbarato-postgis y esmasbarato-redis..."
docker compose up -d esmasbarato-postgis esmasbarato-redis

echo "==> Esperando a que PostgreSQL/PostGIS esté listo..."
for i in $(seq 1 30); do
  if docker exec esmasbarato-postgis pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> [2/6] Aplicando bootstrap de roles (anon, authenticated, service_role, authenticator) y helpers auth.*..."
docker exec -i esmasbarato-postgis psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" < "${STACK_DIR}/init/00_bootstrap_roles_auth.sql"
docker exec -i esmasbarato-postgis psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
  -v auth_pass="${AUTHENTICATOR_PASSWORD}" <<'SQL'
ALTER ROLE authenticator WITH PASSWORD :'auth_pass';
ALTER ROLE supabase_auth_admin WITH PASSWORD :'auth_pass';
SQL

echo "==> [3/6] Levantando esmasbarato-auth (GoTrue) para inicializar esquema auth.users..."
docker compose up -d esmasbarato-auth
sleep 6

echo "==> [4/6] Aplicando migraciones SQL en orden estricto desde ${MIGRATIONS_DIR}..."
for sql_file in \
  "20261129193752_encatia_core_schema.sql" \
  "20261130085000_hub_multizona_v2.sql" \
  "20261201095652_geo_scanner_schema.sql" \
  "20261201180630_engagement_leads_owner_socials.sql" \
  "20261201190300_geo_anchors_landmark_block.sql" \
  "20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql"
do
  if [[ -f "${MIGRATIONS_DIR}/${sql_file}" ]]; then
    echo "    -> Aplicando ${sql_file}"
    docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" < "${MIGRATIONS_DIR}/${sql_file}"
  else
    echo "ADVERTENCIA: No se encontró ${MIGRATIONS_DIR}/${sql_file}"
  fi
done

echo "==> [5/6] Levantando y configurando Garage S3 (bucket ${GARAGE_S3_BUCKET})..."
docker compose up -d esmasbarato-garage
sleep 4

NODE_ID="$(docker exec esmasbarato-garage /garage status | awk '/^[0-9a-f]{16}/{print $1; exit}')"
if [[ -n "${NODE_ID}" ]]; then
  echo "    -> Nodo Garage detectado: ${NODE_ID}"
  docker exec esmasbarato-garage /garage layout assign -z linveo -c 40G "${NODE_ID}" || true
  docker exec esmasbarato-garage /garage layout apply --version 1 || true
  docker exec esmasbarato-garage /garage bucket create "${GARAGE_S3_BUCKET}" || true

  if [[ "${GARAGE_S3_ACCESS_KEY_ID:-}" == "CHANGE_ME_GARAGE_ACCESS_KEY" || -z "${GARAGE_S3_ACCESS_KEY_ID:-}" ]]; then
    echo "    -> Creando llave S3 para esmasbarato-media (copia estos valores a .env y reinicia esmasbarato-media):"
    docker exec esmasbarato-garage /garage key create esmasbarato-media-key || true
    docker exec esmasbarato-garage /garage bucket allow --read --write --owner "${GARAGE_S3_BUCKET}" --key esmasbarato-media-key || true
  else
    docker exec esmasbarato-garage /garage bucket allow --read --write --owner "${GARAGE_S3_BUCKET}" --key "${GARAGE_S3_ACCESS_KEY_ID}" || true
  fi
fi

echo "==> [6/6] Compilando y levantando todo el Full-Stack (PostgREST, Media WebP, Workers, Gateway)..."
docker compose up -d --build

echo ""
echo "=================================================================="
echo " Full-Stack esmasbarato.com listo en Linveo"
echo " Health Gateway: curl -s http://localhost:8080/health (vía Traefik: https://api.esmasbarato.com/health)"
echo " Health Media:   curl -s https://api.esmasbarato.com/media/v1/health"
echo "=================================================================="
