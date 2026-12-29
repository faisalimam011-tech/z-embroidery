import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import webpush from 'web-push';
import pool from './db.js';
import { buildSelect, buildInsert, buildUpdate, buildDelete } from './query-parser.js';
import { runBackup, getGoogleAccessToken, sheetsReq } from '../api/_backup-engine.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const DIST = join(__dirname, '..', 'dist');

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ ok: true }));

// ── PostgREST-compatible REST layer (/rest/v1/:table) ─────────────────────────
// supabase-js sends requests to <url>/rest/v1/<table>

function rangeFromHeader(req) {
  const r = req.headers['range'];
  if (!r) return { from: null, to: null };
  const [from, to] = r.split('-').map(Number);
  return { from: isNaN(from) ? null : from, to: isNaN(to) ? null : to };
}

function pgErrToPostgrest(err) {
  return { message: err.message, code: err.code, hint: err.hint ?? null, details: err.detail ?? null };
}

// GET /rest/v1/:table — select rows
app.get('/rest/v1/:table', async (req, res) => {
  try {
    const { from, to } = rangeFromHeader(req);
    const q = { ...req.query };
    if (from != null && to != null && q.offset == null && q.limit == null) {
      q.offset = from;
      q.limit  = to - from + 1;
    }

    // count=exact: used by scripts, not the main app
    const prefer = req.headers.prefer || '';
    if (prefer.includes('count=exact')) {
      const { sql: countSql, params } = buildSelect(req.params.table, { ...q, limit: undefined, offset: undefined });
      const wrap = `SELECT COUNT(*) FROM (${countSql}) _c`;
      const { rows } = await pool.query(wrap, params);
      const total = parseInt(rows[0].count);
      const { sql, params: p2 } = buildSelect(req.params.table, q);
      const result = await pool.query(sql, p2);
      res.set('Content-Range', `${from ?? 0}-${(from ?? 0) + result.rows.length - 1}/${total}`);
      return res.status(206).json(result.rows);
    }

    const { sql, params } = buildSelect(req.params.table, q);
    const result = await pool.query(sql, params);

    if (from != null && result.rows.length > 0) {
      res.set('Content-Range', `${from}-${from + result.rows.length - 1}/*`);
      return res.status(206).json(result.rows);
    }
    res.json(result.rows);
  } catch (err) {
    const status = err.status ?? (err.code ? 400 : 500);
    res.status(status).json(pgErrToPostgrest(err));
  }
});

// POST /rest/v1/:table — insert or upsert
app.post('/rest/v1/:table', async (req, res) => {
  try {
    const prefer = req.headers.prefer || '';
    // supabase-js sends on_conflict as a query param (not in Prefer header)
    const onConflictOverride = req.query.on_conflict || null;
    const built = buildInsert(req.params.table, req.body, prefer, onConflictOverride);
    if (!built) return res.status(201).json([]);
    const result = await pool.query(built.sql, built.params);
    const rows = result.rows;
    if (prefer.includes('return=representation') || prefer.includes('return=minimal')) {
      return res.status(201).json(rows);
    }
    res.status(201).json(rows);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json(pgErrToPostgrest(err)); // unique violation
    res.status(err.status ?? 400).json(pgErrToPostgrest(err));
  }
});

// PATCH /rest/v1/:table — update rows
app.patch('/rest/v1/:table', async (req, res) => {
  try {
    const built = buildUpdate(req.params.table, req.query, req.body);
    if (!built) return res.status(200).json([]);
    const result = await pool.query(built.sql, built.params);
    res.json(result.rows);
  } catch (err) {
    res.status(err.status ?? 400).json(pgErrToPostgrest(err));
  }
});

// DELETE /rest/v1/:table — delete rows
app.delete('/rest/v1/:table', async (req, res) => {
  try {
    const prefer = req.headers.prefer || '';
    const built = buildDelete(req.params.table, req.query);
    const result = await pool.query(built.sql, built.params);
    if (prefer.includes('return=representation')) return res.json(result.rows);
    res.json(result.rows);
  } catch (err) {
    res.status(err.status ?? 400).json(pgErrToPostgrest(err));
  }
});

// ── Google Sheets backup ───────────────────────────────────────────────────────
app.post('/api/sync-google-sheets', async (req, res) => {
  const origin = req.headers.origin;
  const host   = req.headers.host;
  const sameOrigin = !origin || (() => { try { return new URL(origin).host === host; } catch { return false; } })();
  if (!sameOrigin) return res.status(403).json({ error: 'Forbidden' });

  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const APP_URL   = process.env.APP_ORIGIN || `http://localhost:${PORT}`;

  const missing = [
    !GOOG_JSON && 'GOOGLE_SERVICE_ACCOUNT_JSON',
    !SHEET_ID  && 'GOOGLE_SHEETS_SPREADSHEET_ID',
  ].filter(Boolean);
  if (missing.length) return res.status(503).json({ error: `Missing: ${missing.join(', ')}` });

  let credentials;
  try {
    credentials = JSON.parse(GOOG_JSON);
    if (!credentials.client_email || !credentials.private_key) throw new Error('Missing fields');
  } catch (e) {
    return res.status(503).json({ error: `Invalid GOOGLE_SERVICE_ACCOUNT_JSON: ${e.message}` });
  }

  try {
    // The backup engine reads from Supabase-style REST API.
    // We point it at our own server so it reads from Neon.
    const result = await runBackup({
      credentials,
      sheetId: SHEET_ID,
      sbUrl: APP_URL,
      sbKey: process.env.API_KEY || 'internal',
      triggeredBy: 'Manual',
    });
    res.json(result);
  } catch (err) {
    console.error('[backup]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/backup-status', async (req, res) => {
  const GOOG_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const SHEET_ID  = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!GOOG_JSON || !SHEET_ID) return res.json({ lastSyncISO: null, triggeredBy: null, status: null });

  try {
    const credentials = JSON.parse(GOOG_JSON);
    const token = await getGoogleAccessToken(credentials);
    const data  = await sheetsReq(token, 'GET', `/${SHEET_ID}/values/${encodeURIComponent("'Backup Info'!A1:B25")}`);
    const kv = {};
    (data.values || []).forEach(([k, v]) => { if (k) kv[k] = v || ''; });
    res.json({ lastSyncISO: kv['Last Sync ISO'] || null, triggeredBy: kv['Triggered By'] || null, status: kv['Sync Status'] || null });
  } catch (err) {
    console.error('[backup-status]', err.message);
    res.json({ lastSyncISO: null, triggeredBy: null, status: null });
  }
});

// ── Web push notifications ────────────────────────────────────────────────────
app.post('/api/push/subscribe', async (req, res) => {
  const { endpoint, keys } = req.body;
  if (!endpoint || !keys?.p256dh || !keys?.auth) return res.status(400).json({ error: 'Invalid subscription' });
  try {
    await pool.query(
      `INSERT INTO push_subscriptions (endpoint, p256dh, auth) VALUES ($1,$2,$3)
       ON CONFLICT (endpoint) DO UPDATE SET p256dh=EXCLUDED.p256dh, auth=EXCLUDED.auth`,
      [endpoint, keys.p256dh, keys.auth]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/push/subscribe', async (req, res) => {
  const { endpoint } = req.body;
  if (!endpoint) return res.status(400).json({ error: 'Missing endpoint' });
  await pool.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [endpoint]);
  res.json({ ok: true });
});

// Internal push sender (called server-side, not from browser)
export async function sendPushAlert({ title, body, tag = 'app-alert' }) {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, APP_ORIGIN } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return { sent: 0, skipped: true };

  try {
    webpush.setVapidDetails('mailto:admin@z-embroidery.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    const { rows: subs } = await pool.query('SELECT * FROM push_subscriptions');
    if (!subs.length) return { sent: 0, total: 0 };

    const origin = APP_ORIGIN || `http://localhost:${PORT}`;
    const payload = JSON.stringify({ title, body, icon: `${origin}/icons/icon-192.svg`, tag, url: origin, isAlert: true });

    const results = await Promise.allSettled(
      subs.map(s => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload))
    );

    const expired = subs.filter((_, i) => {
      const r = results[i];
      return r.status === 'rejected' && [404, 410].includes(r.reason?.statusCode);
    }).map(s => s.endpoint);

    if (expired.length) {
      await pool.query('DELETE FROM push_subscriptions WHERE endpoint = ANY($1)', [expired]);
    }

    return { sent: results.filter(r => r.status === 'fulfilled').length, total: subs.length };
  } catch (err) {
    console.error('[push]', err.message);
    return { sent: 0, error: err.message };
  }
}

// ── Serve React build (must be last) ─────────────────────────────────────────
import { existsSync } from 'fs';
if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_, res) => res.sendFile(join(DIST, 'index.html')));
} else {
  app.get('/', (_, res) => res.json({ status: 'API running. Build the React app first.' }));
}

app.listen(PORT, () => console.log(`Z. Embroidery server running on port ${PORT}`));
