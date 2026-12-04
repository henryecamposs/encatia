// Fecha y hora: 2026-12-04 13:37:00-04:00 (America/Caracas)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const BACKUPS_ROOT = path.join(ROOT_DIR, 'backups');

function getCaracasStamp() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    folderStamp: `${map.year}${map.month}${map.day}_${map.hour}${map.minute}${map.second}`,
    isoCaracas: `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}-04:00`,
  };
}

function getGitInfo() {
  try {
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
    }).trim();
    const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
    }).trim();
    return { branch, commit };
  } catch {
    return { branch: 'unknown', commit: 'unknown' };
  }
}

function main() {
  const { folderStamp, isoCaracas } = getCaracasStamp();
  const targetDir = path.join(BACKUPS_ROOT, folderStamp);
  fs.mkdirSync(targetDir, { recursive: true });

  const gitInfo = getGitInfo();
  const archiveName = `encatia_code_${folderStamp}.zip`;
  const archivePath = path.join(targetDir, archiveName);

  console.log(`==> [1/3] Respaldando código del proyecto en ${targetDir}...`);
  if (process.platform === 'win32') {
    const psScript = `
      $items = Get-ChildItem -LiteralPath "${ROOT_DIR}" -Force | Where-Object {
        $_.Name -notin @('node_modules', 'dist', 'dist-ssr', '.git', 'backups', 'coverage', 'scratch', '__pycache__')
      } | Select-Object -ExpandProperty FullName
      Compress-Archive -Path $items -DestinationPath "${archivePath}" -CompressionLevel Optimal -Force
    `;
    execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });
  } else {
    const tarPath = path.join(targetDir, `encatia_code_${folderStamp}.tar.gz`);
    execFileSync(
      'tar',
      [
        '--exclude=node_modules',
        '--exclude=dist',
        '--exclude=dist-ssr',
        '--exclude=.git',
        '--exclude=backups',
        '--exclude=coverage',
        '--exclude=scratch',
        '-czf',
        tarPath,
        '-C',
        ROOT_DIR,
        '.',
      ],
      { stdio: 'inherit' },
    );
  }

  console.log('==> [2/3] Intentando respaldo de PostgreSQL Linveo (esmasbarato-postgis)...');
  const dbDumpPath = path.join(targetDir, `esmasbarato_db_${folderStamp}.sql`);
  let dbBackupOk = false;
  try {
    const dumpSql = execFileSync(
      'ssh',
      [
        '-o',
        'BatchMode=yes',
        '-o',
        'ConnectTimeout=8',
        'root@50.114.206.105',
        'docker exec esmasbarato-postgis pg_dump -U postgres -d esmasbarato',
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    fs.writeFileSync(dbDumpPath, dumpSql);
    dbBackupOk = true;
    console.log(`    -> BD respaldada: ${dbDumpPath}`);
  } catch (err) {
    console.warn(
      `    -> Aviso: no se pudo conectar por SSH a Linveo para pg_dump (${err instanceof Error ? err.message : 'sin conexión'}).`,
    );
  }

  console.log('==> [3/3] Generando manifiesto de respaldo...');
  const manifest = {
    created_at_caracas: isoCaracas,
    git: gitInfo,
    code_archive: fs.existsSync(archivePath) ? archiveName : `encatia_code_${folderStamp}.tar.gz`,
    db_dump: dbBackupOk ? path.basename(dbDumpPath) : null,
  };
  fs.writeFileSync(
    path.join(targetDir, 'backup_manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );

  console.log(`Backup completado en: ${targetDir}`);
}

main();
