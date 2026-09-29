import { getGoogleAccessToken, sheetsReq } from './_backup-engine.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

  if (!GOOG_JSON || !SHEET_ID) {
    return res.status(200).json({ lastSyncISO: null, triggeredBy: null, status: null });
  }

  let credentials;
  try {
    credentials = JSON.parse(GOOG_JSON);
    if (!credentials.client_email || !credentials.private_key) throw new Error('Missing fields');
  } catch {
    return res.status(200).json({ lastSyncISO: null, triggeredBy: null, status: null });
  }

  try {
    const token = await getGoogleAccessToken(credentials);
    // Read just the Backup Info key-value section (A1:B25 is enough for all rows)
    const data = await sheetsReq(token, 'GET', `/${SHEET_ID}/values/${encodeURIComponent("'Backup Info'!A1:B25")}`);
    const rows = data.values || [];
    const kv = {};
    rows.forEach(row => {
      const k = row[0], v = row[1];
      if (k) kv[k] = v || '';
    });
    return res.status(200).json({
      lastSyncISO: kv['Last Sync ISO'] || null,
      triggeredBy: kv['Triggered By'] || null,
      status: kv['Sync Status'] || null,
    });
  } catch (err) {
    console.error('[backup-status] Failed to read status:', err.message);
    // Return nulls so the UI shows "No backup on record" rather than an error state
    return res.status(200).json({ lastSyncISO: null, triggeredBy: null, status: null });
  }
}
