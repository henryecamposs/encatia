#!/usr/bin/env bash
# Fecha y hora: 2026-12-01 19:28:00-04:00 (America/Caracas)
# Respaldo nocturno de PostgreSQL (esmasbarato) y almacenamiento Garage S3 en VPS Linveo.
# Ejemplo cron (03:00 AM Caracas): 0 3 * * * /opt/esmasbarato-stack/scripts/20261201_192800_backup_linveo.sh

set -euo pipefail

export TZ="America/Caracas"
STAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="/opt/esmasbarato-backups"
RETENTION_DAYS=14

mkdir -p "${BACKUP_DIR}"

echo "[${STAMP}] Iniciando respaldo de PostgreSQL esmasbarato..."
docker exec esmasbarato-postgis pg_dump -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-esmasbarato}" --clean --if-exists \
  | gzip -9 > "${BACKUP_DIR}/${STAMP}_esmasbarato_pg.sql.gz"

echo "[${STAMP}] Iniciando respaldo de Garage S3 (meta + data)..."
docker run --rm \
  -v esmasbarato-vps_esmasbarato_garage_meta:/garage/meta:ro \
  -v esmasbarato-vps_esmasbarato_garage_data:/garage/data:ro \
  -v "${BACKUP_DIR}:/backup" \
  alpine:3.20 tar -czf "/backup/${STAMP}_esmasbarato_garage.tar.gz" -C /garage meta data

echo "[${STAMP}] Limpiando respaldos con más de ${RETENTION_DAYS} días..."
find "${BACKUP_DIR}" -type f -mtime +${RETENTION_DAYS} -delete

echo "[${STAMP}] Respaldo completado correctamente en ${BACKUP_DIR}."
