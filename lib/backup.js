// Backup helper (used by scripts/backup.js CLI, the in-process scheduler, and POST /internal/cron {backup:true}).
import { DatabaseSync } from 'node:sqlite';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export function runBackup() {
  const dataDir = process.env.DATA_DIR || join(ROOT, 'data');
  const dbPath = process.env.DB_PATH || join(dataDir, 'marketplace.db');
  const dest = join(ROOT, 'backups', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(dest, { recursive: true });
  if (existsSync(dbPath)) {
    const db = new DatabaseSync(dbPath);
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE);'); } finally { db.close(); }
    cpSync(dbPath, join(dest, 'marketplace.db'));
  }
  for (const d of ['uploads-public', 'uploads-private']) { const src = join(dataDir, d); if (existsSync(src)) cpSync(src, join(dest, d), { recursive: true }); }
  const keepDays = +(process.env.BACKUP_KEEP_DAYS || 30); const cutoff = Date.now() - keepDays * 864e5;
  try { for (const name of readdirSync(join(ROOT, 'backups'))) { const fp = join(ROOT, 'backups', name); if (statSync(fp).isDirectory() && statSync(fp).mtimeMs < cutoff) rmSync(fp, { recursive: true, force: true }); } } catch {}
  return dest;
}
