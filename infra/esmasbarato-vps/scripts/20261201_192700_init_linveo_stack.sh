#!/usr/bin/env bash
# Fecha y hora: 2026-12-01 21:39:00-04:00 (America/Caracas)
# Inicialización completa del Full-Stack esmasbarato.com en VPS Linveo (/opt/esmasbarato/infra/esmasbarato-vps)
# Incluye: Postgres/PostGIS + GoTrue + Bootstrap Roles + 6 Migraciones SQL + Garage S3 + Media WebP

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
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

echo "==> [1/6] Levantando esmasbarato-postgis, esmasbarato-redis y esmasbarato-garage..."
COMPOSE_BAKE=false docker compose -p esmasbarato-stack up -d esmasbarato-postgis esmasbarato-redis esmasbarato-garage

echo "==> Esperando a que PostgreSQL/PostGIS esté listo..."
for i in $(seq 1 40); do
  if docker exec esmasbarato-postgis pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> [2/6] Inicializando esquema auth con GoTrue..."
docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" <<'SQL'
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION postgres;
SQL

COMPOSE_BAKE=false docker compose -p esmasbarato-stack up -d esmasbarato-auth
for i in $(seq 1 30); do
  HAS_USERS="$(docker exec esmasbarato-postgis psql -tAc "SELECT COALESCE(to_regclass('auth.users')::text, '')" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" | tr -d '[:space:]')"
  if [[ "${HAS_USERS}" == "auth.users" || "${HAS_USERS}" == "users" ]]; then
    break
  fi
  sleep 2
done

echo "==> [3/6] Aplicando bootstrap de roles (anon, authenticated, service_role, authenticator) y helpers auth.*..."
docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" < "${STACK_DIR}/init/00_bootstrap_roles_auth.sql"
docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
  -v auth_pass="${AUTHENTICATOR_PASSWORD}" <<'SQL'
ALTER ROLE authenticator WITH PASSWORD :'auth_pass';
ALTER ROLE supabase_auth_admin WITH PASSWORD :'auth_pass';
SQL

echo "==> [4/6] Aplicando migraciones SQL en orden estricto desde ${MIGRATIONS_DIR}..."
for sql_file in \
  "20261129193752_encatia_core_schema.sql" \
  "20261130085000_hub_multizona_v2.sql" \
  "20261201095652_geo_scanner_schema.sql" \
  "20261201180630_engagement_leads_owner_socials.sql" \
  "20261201190300_geo_anchors_landmark_block.sql" \
  "20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql" \
  "20261202004800_admin_registration_rpc.sql" \
  "20261202010000_merchants_table_and_recovery_rpcs.sql" \
  "20261202090500_blocks_100m_and_scan_history.sql" \
  "20261202093000_google_business_reviews_and_full_data.sql" \
  "20261202093500_seo_national_geo_library_and_gbp.sql" \
  "20261202111000_repair_catia_real_coordinates.sql" \
  "20261202112000_repair_all_national_anchors_real_coords.sql" \
  "20261202112100_clear_raw_prospects_rpc.sql" \
  "20261202124500_square_blocks_100x100_and_auto_names.sql" \
  "20261202154346_programmable_messaging_templates_and_logs.sql" \
  "20261202193525_business_metadata_terms_acceptance.sql" \
  "20261202201100_fix_utf8_message_templates.sql" \
  "20261203093600_user_analytics_and_notifications.sql" \
  "20261203095223_dynamic_seo_entities_categories_tags_rpc.sql" \
  "20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql" \
  "20261206121200_push_radar_wallet_merchant_pro.sql" \
  "20261206130849_dynamic_categories_metadata_and_review_taxonomies.sql" \
  "20261206135444_update_official_whatsapp_584147462136.sql"
do
  if [[ -f "${MIGRATIONS_DIR}/${sql_file}" ]]; then
    echo "    -> Aplicando ${sql_file}"
    docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" < "${MIGRATIONS_DIR}/${sql_file}"
  fi
done

docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" <<'SQL'
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
SQL

if [[ -f "${REPO_ROOT}/supabase/seeds/20261201234100_venezuela_geo_tree_seed.sql" ]]; then
  echo "==> [4.5/6] Aplicando Semilla Geográfica Nacional de Venezuela (24 Estados)..."
  docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" < "${REPO_ROOT}/supabase/seeds/20261201234100_venezuela_geo_tree_seed.sql" >/dev/null
fi
if [[ -f "${REPO_ROOT}/supabase/seeds/20261202093600_venezuela_flagship_landmarks_seo_seed.sql" ]]; then
  echo "==> [4.6/6] Aplicando Hitos Flagship SEO y Metadatos Regionales..."
  docker exec -i esmasbarato-postgis psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" < "${REPO_ROOT}/supabase/seeds/20261202093600_venezuela_flagship_landmarks_seo_seed.sql" >/dev/null
fi

echo "==> [5/6] Configurando Garage S3 (bucket ${GARAGE_S3_BUCKET})..."
NODE_ID="$(docker exec esmasbarato-garage /garage status | awk '/^[0-9a-f]{16}/{print $1; exit}')"
if [[ -n "${NODE_ID}" ]]; then
  docker exec esmasbarato-garage /garage layout assign -z linveo -c 40G "${NODE_ID}" || true
  docker exec esmasbarato-garage /garage layout apply --version 1 || true
  docker exec esmasbarato-garage /garage bucket create "${GARAGE_S3_BUCKET}" || true
fi

echo "==> [6/6] Compilando y levantando todo el Full-Stack..."
COMPOSE_BAKE=false docker compose -p esmasbarato-stack up -d --build
