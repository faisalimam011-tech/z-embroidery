import { runBackup } from './_backup-engine.js';

// The app has no login, so this only blocks other websites and casual hits; it is not real authentication.
function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Forbidden' });

  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const SB_URL    = process.env.SUPABASE_URL;
  const SB_KEY    = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const configured = {
    GOOGLE_SERVICE_ACCOUNT_JSON: !!GOOG_JSON,
    GOOGLE_SHEETS_SPREADSHEET_ID: !!SHEET_ID,
    SUPABASE_URL: !!SB_URL,
    SUPABASE_SERVICE_ROLE_KEY: !!SB_KEY,
  };
  console.log('[sync-google-sheets] env vars configured:', configured);

  const missing = Object.entries(configured).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length > 0) {
    const msg = `Backup configuration missing: ${missing.join(', ')}`;
    console.error('[sync-google-sheets]', msg);
    return res.status(503).json({ error: msg, configured });
  }

  let credentials;
  try {
    credentials = JSON.parse(GOOG_JSON);
    if (!credentials.client_email || !credentials.private_key || !credentials.project_id) {
      throw new Error('JSON parsed but missing client_email, private_key, or project_id');
    }
  } catch (parseErr) {
    const msg = `Google service account JSON is invalid — ${parseErr.message}`;
    console.error('[sync-google-sheets]', msg);
    return res.status(503).json({ error: msg });
  }

  console.log(`[sync-google-sheets] Starting backup. service_account=${credentials.client_email}, sheet=${SHEET_ID}`);

  try {
    const result = await runBackup({ credentials, sheetId: SHEET_ID, sbUrl: SB_URL, sbKey: SB_KEY, triggeredBy: 'Manual' });
    console.log('[sync-google-sheets] Backup completed successfully.');
    return res.status(200).json(result);
  } catch (err) {
    console.error('[sync-google-sheets] Backup failed:', err.message);
    return res.status(500).json({ error: err.message || 'Unable to complete backup. Please try again.' });
  }
}
