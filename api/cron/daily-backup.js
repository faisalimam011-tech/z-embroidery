import { runBackup } from '../_backup-engine.js';
import { sendPushAlert } from '../_push-alert.js';

async function failWithAlert(res, status, error, reason) {
  await sendPushAlert({
    title: 'Auto-backup failed',
    body: `${reason}. Open the app and tap Sync Now to retry.`.slice(0, 200),
    tag: 'backup-failed',
  });
  return res.status(status).json({ error });
}

export default async function handler(req, res) {
  // Vercel sends Authorization: Bearer <CRON_SECRET> when invoking cron jobs.
  // If CRON_SECRET is set, all other callers are rejected.
  const CRON_SECRET = process.env.CRON_SECRET;
  if (CRON_SECRET) {
    if (req.headers['authorization'] !== `Bearer ${CRON_SECRET}`) {
      console.warn('[daily-backup] Rejected — invalid authorization header');
      return res.status(401).json({ error: 'Unauthorized' });
    }
  } else {
    console.warn('[daily-backup] CRON_SECRET not set — endpoint is unprotected');
  }

  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const SB_URL    = process.env.SUPABASE_URL;
  const SB_KEY    = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!GOOG_JSON || !SHEET_ID || !SB_URL || !SB_KEY) {
    console.error('[daily-backup] Missing required environment variables — skipping');
    return failWithAlert(res, 503, 'Backup not configured', 'Backup settings are missing on the server');
  }

  let credentials;
  try {
    credentials = JSON.parse(GOOG_JSON);
    if (!credentials.client_email || !credentials.private_key) throw new Error('Missing fields');
  } catch {
    console.error('[daily-backup] GOOGLE_SERVICE_ACCOUNT_JSON is invalid');
    return failWithAlert(res, 503, 'Invalid service account configuration', 'Google service account key is invalid');
  }

  try {
    const result = await runBackup({
      credentials,
      sheetId: SHEET_ID,
      sbUrl: SB_URL,
      sbKey: SB_KEY,
      triggeredBy: 'Automatic',
    });
    console.log('[daily-backup] Completed. Counts:', JSON.stringify(result.counts));
    return res.status(200).json(result);
  } catch (err) {
    // Log the error but do not update Google Sheets — previous snapshot remains intact.
    console.error('[daily-backup] Failed (previous snapshot preserved):', err.message);
    return failWithAlert(res, 500, err.message, err.message || 'Unknown error');
  }
}
