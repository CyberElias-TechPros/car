// CLI backup: npm run backup  (same code path as the server scheduler / cron trigger)
import { runBackup } from '../server/backup.js';
console.log('Backup written to', runBackup());
