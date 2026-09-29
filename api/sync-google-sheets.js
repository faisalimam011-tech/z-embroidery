import { runBackup } from './_backup-engine.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const SB_URL    = process.env.SUPABASE_URL;
  const SB_KEY    = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const configured = { google: !!GOOG_JSON, sheet: !!SHEET_ID, sbUrl: !!SB_URL, sbKey: !!SB_KEY };
  console.log('[sync-google-sheets] config check:', configured);

  if (!configured.google || !configured.sheet || !configured.sbUrl || !configured.sbKey) {
    return res.status(503).json({ error: 'Google Sheets backup is not configured.' });
  }

  let credentials;
  try {
    credentials = JSON.parse(GOOG_JSON);
    if (!credentials.client_email || !credentials.private_key) throw new Error('Missing fields');
  } catch {
    return res.status(503).json({ error: 'Google service account configuration is invalid.' });
  }

  try {
    const result = await runBackup({ credentials, sheetId: SHEET_ID, sbUrl: SB_URL, sbKey: SB_KEY, triggeredBy: 'Manual' });
    return res.status(200).json(result);
  } catch (err) {
    console.error('[sync-google-sheets] Error:', err.message);
    return res.status(500).json({ error: err.message || 'Unable to complete backup. Please try again.' });
  }
}
