// Fecha y hora: 2026-12-06 01:39:11-04:00 (America/Caracas)
// Script de respaldo de la base de datos PostgreSQL/PostGIS (esmasbarato) hacia /backups/data

import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');
const backupsDir = resolve(projectRoot, 'backups', 'data');

function getCaracasTimestamp() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const get = (type) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}${get('month')}${get('day')}_${get('hour')}${get('minute')}${get('second')}`;
}

async function runBackup() {
  mkdirSync(backupsDir, { recursive: true });

  const stamp = getCaracasTimestamp();
  const fileName = `esmasbarato_${stamp}.sql`;
  const outputPath = resolve(backupsDir, fileName);

  const sshHost = process.env.BACKUP_SSH_HOST || 'root@50.114.206.105';
  const container = process.env.BACKUP_PG_CONTAINER || 'esmasbarato-postgis';
  const pgUser = process.env.BACKUP_PG_USER || 'postgres';
  const pgDb = process.env.BACKUP_PG_DB || 'esmasbarato';

  console.log(`Iniciando respaldo de ${pgDb} (${sshHost} -> ${container})...`);

  const outStream = createWriteStream(outputPath, { encoding: 'utf8' });
  const child = spawn(
    'ssh',
    [
      sshHost,
      `docker exec ${container} pg_dump -U ${pgUser} -d ${pgDb} --no-owner --no-acl`,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  let stderrData = '';
  child.stdout.pipe(outStream);
  child.stderr.on('data', (chunk) => {
    stderrData += chunk.toString();
  });

  const exitCode = await new Promise((resolveCode, reject) => {
    child.on('error', reject);
    child.on('close', resolveCode);
  });

  await new Promise((resolveFinish) => outStream.end(resolveFinish));

  if (exitCode !== 0) {
    try {
      unlinkSync(outputPath);
    } catch {
      // ignore cleanup error
    }
    console.error(`Error al generar respaldo (exit ${exitCode}): ${stderrData}`);
    process.exit(1);
  }

  const stats = statSync(outputPath);
  const sizeKb = (stats.size / 1024).toFixed(1);
  console.log(`Respaldo completado: ${outputPath} (${sizeKb} KB)`);
}

runBackup().catch((err) => {
  console.error('Fallo inesperado en backup:db:', err);
  process.exit(1);
});
