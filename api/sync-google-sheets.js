import { createSign } from 'crypto';

// ── Tab names managed exclusively by this backup function ──────────────────
const MANAGED_SHEETS = [
  'Backup Info',
  'Clients',
  'Work Orders',
  'Client Payments',
  'Labour Workers',
  'Labour Kharcha',
  'Attendance',
  'Labour Stitch',
  'Labour Settlements',
  'Expenses',
  'Deleted Records',
];

// ── Google JWT / OAuth ─────────────────────────────────────────────────────
function createGoogleJWT(credentials) {
  const privateKey = credentials.private_key.replace(/\\n/g, '\n');
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })).toString('base64url');
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  const sig = signer.sign(privateKey, 'base64url');
  return `${header}.${payload}.${sig}`;
}

async function getGoogleAccessToken(credentials) {
  const jwt = createGoogleJWT(credentials);
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(`Google auth failed: ${data.error_description || data.error || resp.status}`);
  return data.access_token;
}

// ── Supabase REST client (no npm package needed) ───────────────────────────
function makeSupabaseClient(url, serviceKey) {
  const cleanUrl = url.replace(/\/+$/, '').replace(/\/rest\/v1\/?$/, '');
  const base = `${cleanUrl}/rest/v1`;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  async function fetchAllRows(table, orderCol = 'id') {
    const rows = [];
    let offset = 0;
    const PAGE = 1000;
    while (true) {
      const qs = `select=*&order=${orderCol}.asc&offset=${offset}&limit=${PAGE}`;
      const resp = await fetch(`${base}/${table}?${qs}`, { headers });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(`Read ${table}: ${err.message || err.hint || resp.status}`);
      }
      const page = await resp.json();
      rows.push(...page);
      if (page.length < PAGE) break;
      offset += PAGE;
    }
    return rows;
  }

  return { fetchAllRows };
}

// ── Google Sheets API helpers ──────────────────────────────────────────────
async function sheetsReq(token, method, path, body) {
  const resp = await fetch(`https://sheets.googleapis.com/v4/spreadsheets${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error?.message || `Sheets API ${resp.status}`);
  return data;
}

async function getSpreadsheet(token, id) {
  return sheetsReq(token, 'GET', `/${id}?fields=sheets.properties`);
}
async function sheetsBatchUpdate(token, id, requests) {
  return sheetsReq(token, 'POST', `/${id}:batchUpdate`, { requests });
}
async function valuesBatchClear(token, id, ranges) {
  return sheetsReq(token, 'POST', `/${id}/values:batchClear`, { ranges });
}
async function valuesBatchUpdate(token, id, data) {
  return sheetsReq(token, 'POST', `/${id}/values:batchUpdate`, { valueInputOption: 'USER_ENTERED', data });
}

// ── Data helpers ───────────────────────────────────────────────────────────
function unpackImages(notes, legacyImageUrl) {
  const raw = String(notes || '');
  const imgs = [];
  let thumbIdx = 0;
  const thumbM = raw.match(/\[THUMB_IDX:(\d+)\]/);
  if (thumbM) thumbIdx = parseInt(thumbM[1], 10);
  const re = /\[IMG\d*:([^\]]+)\]/g;
  let m;
  while ((m = re.exec(raw)) !== null) imgs.push(m[1]);
  if (!imgs.length && legacyImageUrl) imgs.push(legacyImageUrl);
  const cleanNotes = raw.replace(/\[IMG\d*:[^\]]+\]/g, '').replace(/\[THUMB_IDX:\d+\]/g, '').trim();
  return { cleanNotes, imageUrls: imgs, thumbnailIndex: thumbIdx };
}

// Google Sheets cell hard limit is 50,000 chars; stay safely under it
function cap(val, limit = 48000) {
  if (val == null) return '';
  const s = String(val);
  return s.length > limit ? s.slice(0, limit) + '…[truncated]' : s;
}

function describeImages(imageUrls, thumbnailIndex) {
  if (!imageUrls.length) return { count: 0, type: '', urlsSummary: '', coverIndex: '' };
  const hasBase64 = imageUrls.some(u => u.startsWith('data:'));
  const storageUrls = imageUrls.filter(u => !u.startsWith('data:')).join('\n');
  return {
    count: imageUrls.length,
    type: hasBase64 ? (imageUrls.every(u => u.startsWith('data:')) ? 'base64' : 'mixed') : 'storage',
    urlsSummary: hasBase64
      ? `${imageUrls.length} image(s) compressed — base64 in notes field`
      : cap(storageUrls),
    coverIndex: thumbnailIndex,
  };
}

function parseLabourEntry(row) {
  const raw = String(row.details || '');
  const absentM = raw.match(/^\[ABSENT(?::(FULL|HALF))?\]\s*/);
  const isAbsent = Boolean(absentM);
  const isHalfDay = isAbsent && absentM[1] === 'HALF';
  const isSettled = row.settled === true || row.settled === 'true' || (!isAbsent && raw.includes('[SETTLED]'));
  const cleanDetails = isAbsent
    ? raw.slice(absentM[0].length).trim()
    : raw.replace(/\s*\[SETTLED\]\s*/g, ' ').trim();
  return { isAbsent, isHalfDay, isSettled, cleanDetails };
}

function istTimestamp() {
  return new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }).replace(',', '');
}

// ── Main handler ───────────────────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // Read secrets inside handler — never at module level
  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const SB_URL    = process.env.SUPABASE_URL;
  const SB_KEY    = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // Verify all four are present (log only safe diagnostics, never secret values)
  const configured = { google: !!GOOG_JSON, sheet: !!SHEET_ID, sbUrl: !!SB_URL, sbKey: !!SB_KEY };
  console.log('[sync-google-sheets] config check:', configured);
  if (SB_URL) {
    const urlSuffix = SB_URL.slice(-12); // last 12 chars — safe, reveals no secrets
    console.log('[sync-google-sheets] SB_URL suffix:', urlSuffix, '| length:', SB_URL.length);
  }

  if (!configured.google || !configured.sheet || !configured.sbUrl || !configured.sbKey) {
    return res.status(503).json({ error: 'Google Sheets backup is not configured.' });
  }

  // Parse service account JSON
  let credentials;
  try {
    credentials = JSON.parse(GOOG_JSON);
    if (!credentials.client_email || !credentials.private_key) throw new Error('Missing fields');
  } catch {
    return res.status(503).json({ error: 'Google service account configuration is invalid.' });
  }

  try {
    // ── STEP 1: Read all Supabase data in parallel ─────────────────────
    const db = makeSupabaseClient(SB_URL, SB_KEY);
    const [
      allWorkOrders,
      allLabourEntries,
      allExpenses,
      allPayments,
      stitchRecords,
      clients,
      labourSettlements,
    ] = await Promise.all([
      db.fetchAllRows('work_orders', 'date'),
      db.fetchAllRows('labour_entries', 'date'),
      db.fetchAllRows('expenses', 'date'),
      db.fetchAllRows('payments', 'date'),
      db.fetchAllRows('stitch_records', 'date'),
      db.fetchAllRows('clients', 'name'),
      db.fetchAllRows('labour_settlements', 'settled_date').catch(() => []),
    ]);

    // ── STEP 2: Partition active vs deleted ────────────────────────────
    const activeWork    = allWorkOrders.filter(r => !r.deleted_at);
    const deletedWork   = allWorkOrders.filter(r => r.deleted_at);
    const activeLabour  = allLabourEntries.filter(r => !r.deleted_at);
    const deletedLabour = allLabourEntries.filter(r => r.deleted_at);
    const activeExp     = allExpenses.filter(r => !r.deleted_at);
    const deletedExp    = allExpenses.filter(r => r.deleted_at);
    const activePay     = allPayments.filter(r => !r.deleted_at);
    const deletedPay    = allPayments.filter(r => r.deleted_at);

    // Labour: separate kharcha vs absence
    const kharchaEntries    = activeLabour.filter(r => !parseLabourEntry(r).isAbsent);
    const attendanceEntries = activeLabour.filter(r =>  parseLabourEntry(r).isAbsent);

    // Unique workers derived from labour + stitch data
    const workerNames = [...new Set([
      ...allLabourEntries.map(r => r.labour_name),
      ...stitchRecords.map(r => r.labour_name),
    ].filter(Boolean))].sort();

    // ── STEP 3: Build row arrays per tab ───────────────────────────────

    const TAB_DEFS = {
      'Clients': {
        headers: ['Client Name', 'Photo URL', 'Created At'],
        rows: clients.map(r => [r.name, r.photo_url?.startsWith('data:') ? '[base64 image — not stored in sheet]' : (r.photo_url || ''), r.created_at || '']),
      },
      'Work Orders': {
        headers: [
          'Order ID', 'Client Name', 'Date', 'Adda Number',
          'Pieces', 'Rate (INR)', 'Total Amount (INR)',
          'Status', 'Settled', 'Settlement Date', 'Settlement Batch ID',
          'Design Number', 'Comp Design Number', 'Completed Pieces',
          'Image Count', 'Image Type', 'Image URLs / Storage Paths', 'Cover Image Index',
          'Notes (clean)', 'Updated At',
        ],
        rows: activeWork.map(r => {
          const { cleanNotes, imageUrls, thumbnailIndex } = unpackImages(r.notes, r.image_url);
          const imgs = describeImages(imageUrls, thumbnailIndex);
          return [
            r.id, r.client_name, r.date, r.adda_number || '',
            r.pieces || 0, r.price || 0, r.total_price || 0,
            r.status || 'Pending',
            r.settled ? 'Yes' : 'No',
            r.settled_date || '', r.settlement_batch_id || '',
            r.design_number || '', r.comp_design_number || '',
            r.completed_pieces ?? '',
            imgs.count, imgs.type, imgs.urlsSummary, imgs.coverIndex,
            cap(cleanNotes), r.updated_at || '',
          ];
        }),
      },
      'Client Payments': {
        headers: ['Payment ID', 'Client Name', 'Date', 'Amount (INR)', 'Payment Mode', 'Notes', 'Updated At'],
        rows: activePay.map(r => [
          r.id, r.client_name, r.date, r.amount || 0,
          r.payment_mode || 'Cash', cap(r.notes), r.updated_at || '',
        ]),
      },
      'Labour Workers': {
        headers: ['Worker Name', 'Kharcha/Advance Entries', 'Attendance Entries', 'Stitch Entries'],
        rows: workerNames.map(name => [
          name,
          allLabourEntries.filter(r => r.labour_name === name && !r.deleted_at && !parseLabourEntry(r).isAbsent).length,
          allLabourEntries.filter(r => r.labour_name === name && !r.deleted_at &&  parseLabourEntry(r).isAbsent).length,
          stitchRecords.filter(r => r.labour_name === name).length,
        ]),
      },
      'Labour Kharcha': {
        headers: ['Record ID', 'Worker Name', 'Date', 'Amount (INR)', 'Details/Reason', 'Settled', 'Settlement Date', 'Updated At'],
        rows: kharchaEntries.map(r => {
          const { cleanDetails, isSettled } = parseLabourEntry(r);
          return [r.id, r.labour_name, r.date, r.kharcha || 0, cap(cleanDetails), isSettled ? 'Yes' : 'No', r.settled_date || '', r.updated_at || ''];
        }),
      },
      'Attendance': {
        headers: ['Record ID', 'Worker Name', 'Date', 'Absence Type', 'Reason', 'Settled', 'Settlement Date', 'Updated At'],
        rows: attendanceEntries.map(r => {
          const { isHalfDay, cleanDetails, isSettled } = parseLabourEntry(r);
          return [r.id, r.labour_name, r.date, isHalfDay ? 'Half Day' : 'Full Day', cap(cleanDetails), isSettled ? 'Yes' : 'No', r.settled_date || '', r.updated_at || ''];
        }),
      },
      'Labour Stitch': {
        headers: ['Record ID', 'Worker Name', 'Date', 'Stitch Count', 'Notes/Reason', 'Updated At'],
        rows: stitchRecords.map(r => [r.id, r.labour_name, r.date, r.stitch_count || 0, cap(r.reason), r.updated_at || '']),
      },
      'Labour Settlements': {
        headers: ['Settlement ID', 'Worker Name', 'Settlement Date', 'Salary (INR)', 'Total Kharcha (INR)', 'Absent Deduction (INR)', 'Net Paid (INR)', 'Kharcha Entry Count', 'Absent Entry Count', 'Created At'],
        rows: labourSettlements.map(r => [
          r.id, r.labour_name, r.settled_date,
          r.salary || 0, r.total_kharcha || 0, r.absent_deduction || 0, r.net_paid || 0,
          Array.isArray(r.kharcha_entries) ? r.kharcha_entries.length : 0,
          Array.isArray(r.absent_entries) ? r.absent_entries.length : 0,
          r.created_at || '',
        ]),
      },
      'Expenses': {
        headers: ['Expense ID', 'Date', 'Category', 'Product/Item Name', 'Quantity', 'Unit Price (INR)', 'Total (INR)', 'Updated At'],
        rows: activeExp.map(r => [r.id, r.date, r.category || '', r.product_name || '', r.quantity || 0, r.price || 0, r.total || 0, r.updated_at || '']),
      },
      'Deleted Records': {
        headers: ['Record Type', 'Record ID', 'Client / Worker Name', 'Date', 'Amount / Total', 'Deleted At', 'Updated At'],
        rows: [
          ...deletedWork.map(r => ['Work Order', r.id, r.client_name, r.date, r.total_price || 0, r.deleted_at, r.updated_at]),
          ...deletedLabour.map(r => ['Labour Entry', r.id, r.labour_name, r.date, r.kharcha || 0, r.deleted_at, r.updated_at]),
          ...deletedExp.map(r => ['Expense', r.id, r.product_name || '', r.date, r.total || 0, r.deleted_at, r.updated_at]),
          ...deletedPay.map(r => ['Payment', r.id, r.client_name, r.date, r.amount || 0, r.deleted_at, r.updated_at]),
        ].sort((a, b) => (b[5] || '').localeCompare(a[5] || '')),
      },
    };

    // ── STEP 4: Authenticate with Google ──────────────────────────────
    let token;
    try {
      token = await getGoogleAccessToken(credentials);
    } catch (e) {
      console.error('[sync-google-sheets] Google auth error (message only):', e.message);
      return res.status(502).json({ error: 'Unable to authenticate with Google Sheets.' });
    }

    // ── STEP 5: Verify spreadsheet access + collect sheet metadata ─────
    let ss;
    try {
      ss = await getSpreadsheet(token, SHEET_ID);
    } catch (e) {
      console.error('[sync-google-sheets] Spreadsheet access error:', e.message);
      return res.status(502).json({ error: 'Backup spreadsheet could not be accessed. Check service account sharing.' });
    }

    const existingTitles = new Set(ss.sheets.map(s => s.properties.title));

    // Create any missing managed tabs
    const missing = MANAGED_SHEETS.filter(t => !existingTitles.has(t));
    if (missing.length > 0) {
      await sheetsBatchUpdate(token, SHEET_ID, missing.map(title => ({ addSheet: { properties: { title } } })));
    }

    // Refresh sheet list to get sheetIds
    const ssFresh = await getSpreadsheet(token, SHEET_ID);
    const sheetIdMap = {};
    ssFresh.sheets.forEach(s => { sheetIdMap[s.properties.title] = s.properties.sheetId; });

    // ── STEP 6: Clear managed tabs, then write snapshot data ───────────
    const clearRanges = MANAGED_SHEETS.map(t => `'${t}'!A1:Z10000`);
    await valuesBatchClear(token, SHEET_ID, clearRanges);

    // Sanitize every cell — enforce Google Sheets 50k char/cell limit globally
    const sanitizeRow = row => row.map(v =>
      typeof v === 'string' && v.length > 48000 ? v.slice(0, 48000) + '…' : v
    );
    const valueUpdates = Object.entries(TAB_DEFS).map(([tabName, def]) => ({
      range: `'${tabName}'!A1`,
      values: [def.headers, ...def.rows.map(sanitizeRow)],
    }));
    await valuesBatchUpdate(token, SHEET_ID, valueUpdates);

    // ── STEP 7: Formatting — bold headers, freeze row 1, basic filter ──
    const fmtRequests = [];
    for (const [tabName, def] of Object.entries(TAB_DEFS)) {
      const sheetId = sheetIdMap[tabName];
      if (sheetId == null) continue;
      const colCount = def.headers.length;
      fmtRequests.push(
        // Bold the header row
        {
          repeatCell: {
            range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: colCount },
            cell: { userEnteredFormat: { textFormat: { bold: true } } },
            fields: 'userEnteredFormat.textFormat.bold',
          },
        },
        // Freeze row 1
        {
          updateSheetProperties: {
            properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
            fields: 'gridProperties.frozenRowCount',
          },
        },
        // Add filter on header row
        {
          setBasicFilter: {
            filter: { range: { sheetId, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: colCount } },
          },
        },
      );
    }
    if (fmtRequests.length > 0) await sheetsBatchUpdate(token, SHEET_ID, fmtRequests);

    // ── STEP 8: Write Backup Info tab ──────────────────────────────────
    const counts = {
      clients: clients.length,
      workOrdersActive: activeWork.length,
      workOrdersDeleted: deletedWork.length,
      payments: activePay.length,
      workers: workerNames.length,
      kharcha: kharchaEntries.length,
      attendance: attendanceEntries.length,
      stitch: stitchRecords.length,
      settlements: labourSettlements.length,
      expenses: activeExp.length,
      deleted: deletedWork.length + deletedLabour.length + deletedExp.length + deletedPay.length,
    };

    const syncTime = istTimestamp();
    const infoRows = [
      ['Key', 'Value'],
      ['Application', 'Z. Embroidery'],
      ['Backup Type', 'Full Database Snapshot'],
      ['Schema Version', '1'],
      ['Last Sync (IST)', syncTime],
      ['Sync Status', 'Completed'],
      ['', ''],
      ['Table', 'Record Count'],
      ['Clients', counts.clients],
      ['Work Orders (Active)', counts.workOrdersActive],
      ['Work Orders (Deleted)', counts.workOrdersDeleted],
      ['Client Payments', counts.payments],
      ['Labour Workers', counts.workers],
      ['Labour Kharcha Entries', counts.kharcha],
      ['Attendance Entries', counts.attendance],
      ['Stitch Records', counts.stitch],
      ['Labour Settlements', counts.settlements],
      ['Expenses (Active)', counts.expenses],
      ['Deleted Records (All Tables)', counts.deleted],
    ];

    const biId = sheetIdMap['Backup Info'];
    await valuesBatchClear(token, SHEET_ID, ["'Backup Info'!A1:Z100"]);
    await valuesBatchUpdate(token, SHEET_ID, [{ range: "'Backup Info'!A1", values: infoRows }]);

    if (biId != null) {
      await sheetsBatchUpdate(token, SHEET_ID, [
        { repeatCell: { range: { sheetId: biId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 2 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
        { repeatCell: { range: { sheetId: biId, startRowIndex: 7, endRowIndex: 8, startColumnIndex: 0, endColumnIndex: 2 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
        { updateSheetProperties: { properties: { sheetId: biId, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
      ]);
    }

    console.log('[sync-google-sheets] Completed. Counts:', JSON.stringify(counts));

    return res.status(200).json({
      success: true,
      spreadsheetId: SHEET_ID,
      counts,
      syncedAt: syncTime,
    });

  } catch (err) {
    console.error('[sync-google-sheets] Error:', err.message);
    return res.status(500).json({ error: err.message || 'Unable to complete backup. Please try again.' });
  }
}
