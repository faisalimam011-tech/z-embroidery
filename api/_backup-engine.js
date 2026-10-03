import { createSign } from 'crypto';

// Tabs fully managed (cleared + rewritten) on every sync
export const MANAGED_SHEETS = [
  'Backup Info',
  'Clients',
  'Work Orders',
  'Client Payments',
  'Labour Workers',
  'Labour Kharcha',
  'Attendance',
  'Labour Stitch',
  'Labour Settlements',
  'Worker Idle Sessions',
  'Expenses',
  'Deleted Records',
];

const HISTORY_SHEET = 'Backup History';
const HISTORY_HEADERS = [
  'Sync Time (IST)', 'Trigger', 'Status',
  'Clients', 'Work Orders', 'Payments', 'Stitch Records', 'Expenses', 'Total Records',
];

// ── Google JWT / OAuth ─────────────────────────────────────────────────────────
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

export async function getGoogleAccessToken(credentials) {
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

// ── Supabase REST client ───────────────────────────────────────────────────────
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

// ── Google Sheets API helpers ──────────────────────────────────────────────────
export async function sheetsReq(token, method, path, body) {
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
async function valuesAppend(token, id, range, values) {
  return sheetsReq(
    token, 'POST',
    `/${id}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    { values },
  );
}

// ── Data helpers ───────────────────────────────────────────────────────────────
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
  const holidayM = raw.match(/^\[HOLIDAY\]\s*/);
  const bonusM = raw.match(/^\[BONUS\]\s*/);
  const isAbsent = Boolean(absentM);
  const isHalfDay = isAbsent && absentM[1] === 'HALF';
  const isHoliday = !isAbsent && Boolean(holidayM);
  const isBonus = !isAbsent && !isHoliday && Boolean(bonusM);
  const isSettled = Boolean(
    row.settled === true || row.settled === 'true' ||
    (!isAbsent && !isHoliday && !isBonus && raw.includes('[SETTLED]'))
  );
  const cleanDetails = isAbsent
    ? raw.slice(absentM[0].length).trim()
    : isHoliday
      ? raw.slice(holidayM[0].length).trim()
      : isBonus
        ? raw.slice(bonusM[0].length).trim()
        : raw.replace(/\s*\[SETTLED\]\s*/g, ' ').trim();
  return { isAbsent, isHalfDay, isHoliday, isBonus, isSettled, cleanDetails };
}

function istTimestamp() {
  return new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }).replace(',', '');
}

// ── Shared backup engine ───────────────────────────────────────────────────────
// triggeredBy: 'Manual' | 'Automatic'
export async function runBackup({ credentials, sheetId, sbUrl, sbKey, triggeredBy }) {
  const tag = `[backup-engine][${triggeredBy}]`;

  // STEP 1: Read all Supabase tables in parallel
  const db = makeSupabaseClient(sbUrl, sbKey);
  console.log(`${tag} Step 1: Reading Supabase tables…`);
  let allWorkOrders, allLabourEntries, allExpenses, allPayments, stitchRecords, clients, labourSettlements, idleSessions;
  try {
    [
      allWorkOrders,
      allLabourEntries,
      allExpenses,
      allPayments,
      stitchRecords,
      clients,
      labourSettlements,
      idleSessions,
    ] = await Promise.all([
      db.fetchAllRows('work_orders', 'date'),
      db.fetchAllRows('labour_entries', 'date'),
      db.fetchAllRows('expenses', 'date'),
      db.fetchAllRows('payments', 'date'),
      db.fetchAllRows('stitch_records', 'date'),
      db.fetchAllRows('clients', 'name'),
      db.fetchAllRows('labour_settlements', 'settled_date').catch(() => []),
      db.fetchAllRows('worker_idle_sessions', 'idle_start').catch(() => []),
    ]);
  } catch (err) {
    throw new Error(`Supabase backup read failed — ${err.message}`);
  }
  console.log(`${tag} Step 1 done. work_orders=${allWorkOrders.length}, payments=${allPayments.length}, clients=${clients.length}`);

  // STEP 2: Partition active vs soft-deleted
  const activeWork    = allWorkOrders.filter(r => !r.deleted_at);
  const deletedWork   = allWorkOrders.filter(r => r.deleted_at);
  const activeLabour  = allLabourEntries.filter(r => !r.deleted_at);
  const deletedLabour = allLabourEntries.filter(r => r.deleted_at);
  const activeExp     = allExpenses.filter(r => !r.deleted_at);
  const deletedExp    = allExpenses.filter(r => r.deleted_at);
  const activePay     = allPayments.filter(r => !r.deleted_at);
  const deletedPay    = allPayments.filter(r => r.deleted_at);
  const kharchaEntries    = activeLabour.filter(r => { const p = parseLabourEntry(r); return !p.isAbsent && !p.isHoliday; });
  const attendanceEntries = activeLabour.filter(r => { const p = parseLabourEntry(r); return p.isAbsent || p.isHoliday; });
  const workerNames = [...new Set([
    ...allLabourEntries.map(r => r.labour_name),
    ...stitchRecords.map(r => r.labour_name),
  ].filter(Boolean))].sort();

  // STEP 3: Build snapshot row arrays
  const TAB_DEFS = {
    'Clients': {
      headers: ['Client Name', 'Photo URL', 'Created At'],
      rows: clients.map(r => [
        r.name,
        r.photo_url?.startsWith('data:') ? '[base64 image — not stored in sheet]' : (r.photo_url || ''),
        r.created_at || '',
      ]),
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
      headers: ['Worker Name', 'Kharcha/Advance Entries', 'Bonus Entries', 'Attendance Entries', 'Stitch Entries'],
      rows: workerNames.map(name => {
        const workerActive = allLabourEntries.filter(r => r.labour_name === name && !r.deleted_at);
        return [
          name,
          workerActive.filter(r => { const p = parseLabourEntry(r); return !p.isAbsent && !p.isHoliday && !p.isBonus; }).length,
          workerActive.filter(r => parseLabourEntry(r).isBonus).length,
          workerActive.filter(r => { const p = parseLabourEntry(r); return p.isAbsent || p.isHoliday; }).length,
          stitchRecords.filter(r => r.labour_name === name).length,
        ];
      }),
    },
    'Labour Kharcha': {
      headers: ['Record ID', 'Worker Name', 'Date', 'Amount (INR)', 'Type', 'Details/Reason', 'Settled', 'Settlement Date', 'Updated At'],
      rows: kharchaEntries.map(r => {
        const { cleanDetails, isSettled, isBonus } = parseLabourEntry(r);
        return [r.id, r.labour_name, r.date, r.kharcha || 0, isBonus ? 'Bonus/Incentive' : 'Advance/Kharcha', cap(cleanDetails), isSettled ? 'Yes' : 'No', r.settled_date || '', r.updated_at || ''];
      }),
    },
    'Attendance': {
      headers: ['Record ID', 'Worker Name', 'Date', 'Absence Type', 'Reason', 'Settled', 'Settlement Date', 'Updated At'],
      rows: attendanceEntries.map(r => {
        const { isHalfDay, isHoliday, cleanDetails, isSettled } = parseLabourEntry(r);
        const absType = isHoliday ? 'Holiday' : isHalfDay ? 'Half Day Absent' : 'Full Day Absent';
        return [r.id, r.labour_name, r.date, absType, cap(cleanDetails), isSettled ? 'Yes' : 'No', r.settled_date || '', r.updated_at || ''];
      }),
    },
    'Labour Stitch': {
      headers: ['Record ID', 'Worker Name', 'Date', 'Stitch Count', 'Notes/Reason', 'Updated At'],
      rows: stitchRecords.map(r => [r.id, r.labour_name, r.date, r.stitch_count || 0, cap(r.reason), r.updated_at || '']),
    },
    'Labour Settlements': {
      headers: ['Settlement ID', 'Worker Name', 'Settlement Date', 'From Date', 'To Date', 'Description', 'Salary (INR)', 'Total Kharcha (INR)', 'Absent Deduction (INR)', 'Paid Amount (INR)', 'Carry Forward (INR)', 'Kharcha Entry Count', 'Absent Entry Count', 'Updated At'],
      rows: labourSettlements.map(r => [
        r.id, r.labour_name, r.settled_date,
        r.from_date || '', r.to_date || '', r.description || '',
        r.salary || 0, r.total_kharcha || 0, r.absent_deduction || 0,
        r.paid_amount != null ? r.paid_amount : (r.net_paid || 0),
        r.carry_forward || 0,
        Array.isArray(r.kharcha_entries) ? r.kharcha_entries.length : 0,
        Array.isArray(r.absent_entries) ? r.absent_entries.length : 0,
        r.updated_at || '',
      ]),
    },
    'Worker Idle Sessions': {
      headers: ['Session ID', 'Worker Name', 'Business Date', 'Idle Start', 'Idle End', 'Duration (mins)', 'Note', 'Created At'],
      rows: idleSessions.map(r => {
        const durationMins = r.idle_end
          ? Math.round((new Date(r.idle_end) - new Date(r.idle_start)) / 60000)
          : '';
        return [r.id, r.labour_name, r.business_date, r.idle_start, r.idle_end || '', durationMins, r.note || '', r.created_at || ''];
      }),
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

  // STEP 4: Google auth
  console.log(`${tag} Step 4: Google auth…`);
  let token;
  try {
    token = await getGoogleAccessToken(credentials);
  } catch (err) {
    throw new Error(`Google Sheets authentication failed — ${err.message}`);
  }

  // STEP 5: Get spreadsheet, create any missing tabs
  console.log(`${tag} Step 5: Accessing spreadsheet ${sheetId}…`);
  let ss;
  try {
    ss = await getSpreadsheet(token, sheetId);
  } catch (err) {
    throw new Error(`Spreadsheet access denied — verify the service account has Editor access to the spreadsheet. (${err.message})`);
  }
  const existingTitles = new Set(ss.sheets.map(s => s.properties.title));
  const allTabs = [...MANAGED_SHEETS, HISTORY_SHEET];
  const missing = allTabs.filter(t => !existingTitles.has(t));
  const historyIsNew = missing.includes(HISTORY_SHEET);
  if (missing.length > 0) {
    await sheetsBatchUpdate(token, sheetId, missing.map(title => ({ addSheet: { properties: { title } } })));
  }

  const ssFresh = await getSpreadsheet(token, sheetId);
  const sheetIdMap = {};
  ssFresh.sheets.forEach(s => { sheetIdMap[s.properties.title] = s.properties.sheetId; });

  // STEP 6: Clear snapshot tabs and rewrite (Backup History is NOT cleared)
  console.log(`${tag} Step 6: Writing ${MANAGED_SHEETS.length} sheets…`);
  const clearRanges = MANAGED_SHEETS.map(t => `'${t}'!A1:Z10000`);
  try {
    await valuesBatchClear(token, sheetId, clearRanges);
  } catch (err) {
    throw new Error(`Google Sheets write failed (clear) — ${err.message}`);
  }

  const sanitizeRow = row => row.map(v =>
    typeof v === 'string' && v.length > 48000 ? v.slice(0, 48000) + '…' : v
  );
  const valueUpdates = Object.entries(TAB_DEFS).map(([tabName, def]) => ({
    range: `'${tabName}'!A1`,
    values: [def.headers, ...def.rows.map(sanitizeRow)],
  }));
  try {
    await valuesBatchUpdate(token, sheetId, valueUpdates);
  } catch (err) {
    throw new Error(`Google Sheets write failed (data) — ${err.message}`);
  }

  // STEP 7: Format snapshot tabs (bold header, freeze row 1, filter)
  const fmtRequests = [];
  for (const [tabName, def] of Object.entries(TAB_DEFS)) {
    const sid = sheetIdMap[tabName];
    if (sid == null) continue;
    const colCount = def.headers.length;
    fmtRequests.push(
      { repeatCell: { range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: colCount }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
      { updateSheetProperties: { properties: { sheetId: sid, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
      { setBasicFilter: { filter: { range: { sheetId: sid, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: colCount } } } },
    );
  }
  if (fmtRequests.length > 0) await sheetsBatchUpdate(token, sheetId, fmtRequests);

  // STEP 8: Write Backup Info tab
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
  const syncTimeIST = istTimestamp();
  const syncTimeISO = new Date().toISOString();

  const infoRows = [
    ['Key', 'Value'],
    ['Application', 'Z. Embroidery'],
    ['Backup Type', 'Full Database Snapshot'],
    ['Schema Version', '1'],
    ['Last Successful Sync (IST)', syncTimeIST],
    ['Last Sync ISO', syncTimeISO],
    ['Triggered By', triggeredBy],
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
  await valuesBatchClear(token, sheetId, ["'Backup Info'!A1:Z100"]);
  await valuesBatchUpdate(token, sheetId, [{ range: "'Backup Info'!A1", values: infoRows }]);
  if (biId != null) {
    await sheetsBatchUpdate(token, sheetId, [
      { repeatCell: { range: { sheetId: biId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 2 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
      { repeatCell: { range: { sheetId: biId, startRowIndex: 9, endRowIndex: 10, startColumnIndex: 0, endColumnIndex: 2 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
      { updateSheetProperties: { properties: { sheetId: biId, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
    ]);
  }

  // STEP 9: Append to Backup History (append-only, never cleared)
  const historyHid = sheetIdMap[HISTORY_SHEET];
  if (historyIsNew && historyHid != null) {
    await valuesBatchUpdate(token, sheetId, [{
      range: `'${HISTORY_SHEET}'!A1`,
      values: [HISTORY_HEADERS],
    }]);
    await sheetsBatchUpdate(token, sheetId, [
      { repeatCell: { range: { sheetId: historyHid, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: HISTORY_HEADERS.length }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
      { updateSheetProperties: { properties: { sheetId: historyHid, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
    ]);
  }
  const historyRow = [
    syncTimeIST, triggeredBy, 'Completed',
    counts.clients, counts.workOrdersActive, counts.payments,
    counts.stitch, counts.expenses,
    counts.clients + counts.workOrdersActive + counts.payments + counts.stitch + counts.expenses,
  ];
  await valuesAppend(token, sheetId, `'${HISTORY_SHEET}'!A:I`, [historyRow]);

  console.log(`${tag} Completed. Counts:`, JSON.stringify(counts));
  return { success: true, spreadsheetId: sheetId, counts, syncedAt: syncTimeIST, syncedAtISO: syncTimeISO, triggeredBy };
}
