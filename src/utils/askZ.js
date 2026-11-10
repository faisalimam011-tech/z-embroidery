/**
 * Ask Z — Free Business Assistant logic.
 * Zero paid AI/API. All calculations are deterministic, using existing app data.
 * Pure JS module — no React, no external dependencies.
 */
import { billedAmount } from './dataIntegrity.js';
import { getMonthRangeFromParts } from './dateHelper.js';
import { canOrderBeSettled, parseSettled } from './dataIntegrity.js';

// ─────────────────────────────────────────────────────────────────────────────
// Formatters
// ─────────────────────────────────────────────────────────────────────────────

export const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtNum = (n) => Number(n || 0).toLocaleString('en-IN');

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad2(n) { return String(n).padStart(2, '0'); }

export function isCompleted(status) {
  if (!status) return false;
  const s = status.toLowerCase();
  return s === 'submitted' || s === 'complete' || s === 'completed' || s === 'done';
}

// ─────────────────────────────────────────────────────────────────────────────
// Normaliser  (lowercase + Hinglish keyword stripping)
// ─────────────────────────────────────────────────────────────────────────────

const HINGLISH_STRIP = [
  // Possessive particles — strip them (order matters: longer first)
  'kitne', 'kitna', 'kitni', 'karo', 'karke', 'batao', 'bata', 'dikhao', 'dikha',
  'kahan', 'tha', 'thi', 'the', 'mila', 'milaye', 'hua', 'hui',
  'mere', 'meri', 'mera', 'unka', 'unki', 'unke',
  'aur', 'toh', 'bhi', 'hi', 'ke', 'ka', 'ki', 'ko', 'ne', 'se', 'pe', 'par',
  'kya', 'jo', 'yeh', 'woh', 'hai', 'hain', 'nahi', 'nhi',
  'abhi', 'pls', 'please',
];

const HINGLISH_REPLACE = [
  // Dates / periods
  [/\baaj\b/g, 'today'],
  [/\bkal\b/g, 'yesterday'],
  [/\bis maheene\b|\bis mahine\b|\bis month\b|\bis mahina\b|\bis mah\b/g, 'this month'],
  [/\bpichle maheene\b|\bpichle mahine\b|\bpichle month\b|\blast month\b|\bpichla month\b/g, 'last month'],
  [/\bpichle\b/g, 'last'],
  [/\bpichhle\b/g, 'last'],
  // Common question words
  [/\bkitna tha\b|\bkitni thi\b|\bkitne the\b/g, ''],
  [/\bkitna\b|\bkitni\b|\bkitne\b/g, ''],
  [/\bkitna hai\b|\bkitni hai\b|\bkitne hain\b/g, ''],
  // Location particle "me/mein"
  [/\bmein\b/g, 'in'],
  [/\bme\b/g, 'in'],
  // Common work words
  [/\bkam\b/g, 'work'],
  [/\bkaam\b/g, 'work'],
  [/\bhisab\b/g, 'account'],
  [/\bkhata\b/g, 'account'],
  [/\bbaaki\b|\bbaki\b/g, 'due'],
  [/\bhisaab\b/g, 'account'],
  [/\bchutti\b|\bchhuti\b|\bchhutti\b/g, 'leave'],
  [/\bsabse zyada\b|\bsabse jyada\b/g, 'top'],
];

export function normalize(text) {
  if (!text) return '';
  let s = text.toLowerCase().trim();
  // Apply replacements first (before stripping, since replacements are context-sensitive)
  for (const [pattern, replacement] of HINGLISH_REPLACE) {
    s = s.replace(pattern, replacement);
  }
  // Strip punctuation
  s = s.replace(/[?.!,;:'"()]/g, ' ');
  // Collapse whitespace
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

// ─────────────────────────────────────────────────────────────────────────────
// Period parsing
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_ALIASES = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parsePeriod(normalizedText) {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth(); // 0-indexed

  // Today
  if (/\btoday\b|\baaj\b/.test(normalizedText)) {
    const t = todayStr();
    return { type: 'today', startDate: t, endDate: t, label: 'Today' };
  }

  // Yesterday
  if (/\byesterday\b|\bkal\b/.test(normalizedText)) {
    const d = new Date(now); d.setDate(d.getDate() - 1);
    const t = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    return { type: 'today', startDate: t, endDate: t, label: 'Yesterday' };
  }

  // Last month
  if (/\blast month\b/.test(normalizedText)) {
    const lm = curMonth === 0 ? 11 : curMonth - 1;
    const ly = curMonth === 0 ? curYear - 1 : curYear;
    const r = getMonthRangeFromParts(lm, ly);
    return { type: 'month', startDate: r.startDate, endDate: r.endDate, label: `${r.monthName} ${r.year}` };
  }

  // This month
  if (/\bthis month\b/.test(normalizedText)) {
    const r = getMonthRangeFromParts(curMonth, curYear);
    return { type: 'month', startDate: r.startDate, endDate: r.endDate, label: `${r.monthName} ${r.year}` };
  }

  // Named month (with optional year)
  for (const [alias, monthIdx] of Object.entries(MONTH_ALIASES)) {
    const re = new RegExp(`\\b${alias}\\b`, 'i');
    if (re.test(normalizedText)) {
      // Try to find a year in the text (4 digits)
      const yearMatch = normalizedText.match(/\b(20\d{2})\b/);
      const year = yearMatch ? Number(yearMatch[1]) : curYear;
      const r = getMonthRangeFromParts(monthIdx, year);
      return { type: 'month', startDate: r.startDate, endDate: r.endDate, label: `${r.monthName} ${year}` };
    }
  }

  // No period found
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Client matching
// ─────────────────────────────────────────────────────────────────────────────

export function matchClient(normalizedText, clientList) {
  if (!clientList?.length) return null;
  const text = normalizedText.toLowerCase();
  const matches = new Set();

  for (const client of clientList) {
    const clo = client.toLowerCase();
    // Try each word of the client name (≥3 chars)
    const tokens = clo.split(/\s+/).filter(t => t.length >= 3);
    for (const token of tokens) {
      if (text.includes(token)) {
        matches.add(client);
        break;
      }
    }
    // Also try full client name (lowercased)
    if (text.includes(clo)) {
      matches.add(client);
    }
  }

  const results = [...matches];
  if (results.length === 0) return null;
  if (results.length === 1) return results[0];
  return results; // ambiguous → caller shows disambiguation chips
}

// ─────────────────────────────────────────────────────────────────────────────
// Worker matching
// ─────────────────────────────────────────────────────────────────────────────

export function matchWorker(normalizedText, workers) {
  if (!workers?.length) return null;
  const text = normalizedText.toLowerCase();
  for (const w of workers) {
    const wlo = w.name.toLowerCase();
    const tokens = wlo.split(/\s+/).filter(t => t.length >= 3);
    if (tokens.some(t => text.includes(t)) || text.includes(wlo)) {
      return w.name;
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Intent detection
// ─────────────────────────────────────────────────────────────────────────────

export function detectIntent(normalizedText, hasClient, hasWorker) {
  const t = normalizedText;

  // Priority order matters
  if (/\bleave\b|\babsent\b|\battendance\b|\bholiday\b|\bholidays\b/.test(t)) return 'attendance';
  if (/\bstitch\b|\bstitches\b/.test(t)) return 'labour_stitches';
  if (/\bkharcha\b/.test(t) && hasWorker) return 'labour_kharcha';
  if (/\bexpense\b|\bexpenses\b|\bkharcha\b/.test(t)) return 'general_expense';
  if (/\bsettle\b|\bsettled\b|\bunsettled\b|\bsettlement\b/.test(t)) return hasClient ? 'client_account' : 'settlement_summary';
  if (/\bdue\b|\baccount\b|\bbalance\b|\bpayment in\b|\badvance\b/.test(t) && hasClient) return 'client_account';
  if (/\badvance\b/.test(t) && !hasClient) return 'settlement_summary';
  if (/\bpayment\b|\breceived\b|\bpaid\b/.test(t)) return 'payment_received';
  if (/\brunning\b|\bin progress\b/.test(t)) return 'running_orders';
  if (/\bcomplete\b|\bcompleted\b|\bsubmitted\b|\bdone\b/.test(t)) return 'completed_orders';
  if (/\bpending\b/.test(t) && !hasClient) return 'pending_dues';
  if (/\btop\b|\bbest\b/.test(t)) return 'top_client';
  if (/\bsummary\b/.test(t)) return 'business_summary';

  // Work / orders
  if (/\bwork\b|\border\b|\borders\b/.test(t)) {
    return hasClient ? 'client_work' : 'business_summary';
  }

  // Default with client → client account
  if (hasClient && !hasWorker) return 'client_account';
  // Default with worker → stitches
  if (hasWorker && !hasClient) return 'labour_stitches';

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Period filter
// ─────────────────────────────────────────────────────────────────────────────

export function inPeriod(dateStr, period) {
  if (!period) return true; // no filter → all records
  if (!dateStr) return false;
  if (period.startDate && dateStr < period.startDate) return false;
  if (period.endDate && dateStr > period.endDate) return false;
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// Business query functions (pure, deterministic)
// ─────────────────────────────────────────────────────────────────────────────

// A. Client work summary
export function queryClientWork(workData, clientName, period) {
  const orders = workData.filter(w => w.clientName === clientName && inPeriod(w.date, period));
  if (orders.length === 0) return { type: 'no_data', entity: clientName, period };
  const billed = orders.reduce((s, w) => s + billedAmount(w), 0);
  const pieces = orders.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  const completed = orders.filter(w => isCompleted(w.status)).length;
  const inProgress = orders.filter(w => w.status === 'In Progress').length;
  return {
    type: 'client_work',
    clientName, period,
    count: orders.length, pieces, billed, completed, inProgress,
  };
}

// Settled work = priced orders flagged settled (information only; it never changes Due).
const settledAmount = (orders) => orders
  .filter(w => parseSettled(w.settled) && canOrderBeSettled(w))
  .reduce((sum, w) => sum + billedAmount(w), 0);

// B. Client account (ALL-TIME): Due = Work − Received, same as the dashboard
export function queryClientAccount(workData, paymentData, clientName) {
  const orders = workData.filter(w => w.clientName === clientName);
  const payments = paymentData.filter(p => p.clientName === clientName);
  if (orders.length === 0 && payments.length === 0) {
    return { type: 'no_data', entity: clientName, period: null };
  }
  const billed = orders.reduce((s, w) => s + billedAmount(w), 0);
  const paid = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const balance = billed - paid; // positive = due, negative = advance
  const settled = settledAmount(orders);
  const lastPayment = [...payments].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0] || null;
  return {
    type: 'client_account', clientName,
    billed, paid, balance,
    due: Math.max(0, balance), advance: Math.max(0, -balance),
    settled, settleBalance: paid - settled,
    lastPayment,
  };
}

// B2. Overall settlement picture across all clients (information)
export function queryOverallSettlement(workData, paymentData) {
  const billed = workData.reduce((s, w) => s + billedAmount(w), 0);
  const received = paymentData.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const settled = settledAmount(workData);
  return {
    type: 'settlement_summary',
    totalWork: billed, settled, unsettled: billed - settled,
    received, balance: billed - received,
  };
}

// C. Payments received (filterable by period + optional client)
export function queryPaymentReceived(paymentData, period, clientName) {
  const payments = paymentData.filter(p =>
    inPeriod(p.date, period) && (!clientName || p.clientName === clientName)
  );
  const total = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  // Group by payment mode
  const byMode = {};
  payments.forEach(p => {
    const mode = p.paymentMode || 'Cash';
    byMode[mode] = (byMode[mode] || 0) + (Number(p.amount) || 0);
  });
  if (payments.length === 0) return { type: 'no_data', entity: clientName || null, period };
  return { type: 'payment_received', period, clientName: clientName || null, total, count: payments.length, byMode };
}

// D. Labour stitches
export function queryLabourStitches(stitchData, workerName, period) {
  const records = stitchData.filter(r => r.labourName === workerName && inPeriod(r.date, period));
  if (records.length === 0) return { type: 'no_data', entity: workerName, period };
  const total = records.reduce((s, r) => s + (Number(r.stitchCount) || 0), 0);
  return { type: 'labour_stitches', workerName, period, total, entryCount: records.length };
}

// E. Attendance — correctly filtered to period (avoids the all-time UI bug)
export function queryAttendance(labourData, workerName, period) {
  if (!period) {
    return { type: 'unknown', message: 'Please specify a month for attendance — e.g. "Dilshad ki September attendance".' };
  }
  const absentMap = {};
  const holidayMap = {};
  labourData
    .filter(l => l.labourName === workerName && l.isAbsent && inPeriod(l.date, period))
    .forEach(l => { absentMap[l.date] = { halfDay: l.isHalfDay, reason: l.absenceReason || '' }; });
  labourData
    .filter(l => l.labourName === workerName && l.isHoliday && inPeriod(l.date, period))
    .forEach(l => { holidayMap[l.date] = { reason: l.holidayReason || '' }; });

  const fullAbsents = Object.values(absentMap).filter(v => !v.halfDay).length;
  const halfAbsents = Object.values(absentMap).filter(v => v.halfDay).length;
  const holidays = Object.keys(holidayMap).length;
  const absentDates = Object.keys(absentMap).sort();

  let totalDays = 0;
  if (period.startDate && period.endDate) {
    const s = new Date(period.startDate), e = new Date(period.endDate);
    totalDays = Math.round((e - s) / 86400000) + 1;
  }

  return {
    type: 'attendance',
    workerName, period, totalDays,
    fullAbsents, halfAbsents, holidays, absentDates,
  };
}

// F. Labour kharcha (advances/expenses paid to a worker)
export function queryLabourKharcha(labourData, workerName, period) {
  const entries = labourData.filter(l =>
    (!workerName || l.labourName === workerName) && inPeriod(l.date, period) && !l.isAbsent && !l.isHoliday
  );
  const total = entries.reduce((s, l) => s + (Number(l.kharcha) || 0), 0);
  if (entries.length === 0) return { type: 'no_data', entity: workerName, period };
  // Group by worker if no specific worker was asked
  const byWorker = {};
  entries.forEach(l => {
    byWorker[l.labourName] = (byWorker[l.labourName] || 0) + (Number(l.kharcha) || 0);
  });
  return { type: 'labour_kharcha', workerName: workerName || null, period, total, count: entries.length, byWorker };
}

// G. General expenses
export function queryGeneralExpense(expenseData, period) {
  const entries = expenseData.filter(e => inPeriod(e.date, period));
  const total = entries.reduce((s, e) => s + (Number(e.total) || Number(e.price) || 0), 0);
  if (entries.length === 0) return { type: 'no_data', entity: null, period };
  // Group by category
  const byCategory = {};
  entries.forEach(e => {
    const cat = e.category || 'Other';
    byCategory[cat] = (byCategory[cat] || 0) + (Number(e.total) || Number(e.price) || 0);
  });
  const topCategories = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return { type: 'general_expense', period, total, count: entries.length, topCategories };
}

// H. Running (In Progress) orders
export function queryRunningOrders(workData) {
  const orders = workData.filter(w => w.status === 'In Progress');
  if (orders.length === 0) return { type: 'no_data', entity: null, period: null };
  const totalPieces = orders.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  return {
    type: 'running_orders',
    count: orders.length,
    totalPieces,
    orders: orders
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 10) // top 10
      .map(w => ({ id: w.id, clientName: w.clientName, addaNumber: w.addaNumber, pieces: w.pieces, date: w.date })),
  };
}

// I. Completed orders in period
export function queryCompletedOrders(workData, period) {
  const orders = workData.filter(w => isCompleted(w.status) && inPeriod(w.date, period));
  if (orders.length === 0) return { type: 'no_data', entity: null, period };
  const totalBilled = orders.reduce((s, w) => s + billedAmount(w), 0);
  const totalPieces = orders.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  return { type: 'completed_orders', period, count: orders.length, totalBilled, totalPieces };
}

// J. Pending client dues (all-time, sorted desc)
export function queryPendingDues(workData, paymentData) {
  const clientNames = [...new Set(workData.map(w => w.clientName).filter(Boolean))];
  const dues = clientNames
    .map(c => {
      const r = queryClientAccount(workData, paymentData, c);
      return { clientName: c, balance: r.balance || 0 };
    })
    .filter(r => r.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  if (dues.length === 0) return { type: 'no_data', entity: null, period: null };
  return { type: 'pending_dues', dues };
}

// K. Top client by work value in period
export function queryTopClient(workData, period) {
  const byClient = {};
  workData.filter(w => inPeriod(w.date, period)).forEach(w => {
    if (!w.clientName) return;
    if (!byClient[w.clientName]) byClient[w.clientName] = { billed: 0, pieces: 0, orders: 0 };
    byClient[w.clientName].billed += billedAmount(w);
    byClient[w.clientName].pieces += Number(w.pieces) || 0;
    byClient[w.clientName].orders += 1;
  });
  const sorted = Object.entries(byClient)
    .map(([clientName, v]) => ({ clientName, ...v }))
    .sort((a, b) => b.billed - a.billed)
    .slice(0, 5);
  if (sorted.length === 0) return { type: 'no_data', entity: null, period };
  return { type: 'top_client', period, clients: sorted };
}

// L. Business summary (combines key metrics)
export function queryBusinessSummary(workData, paymentData, labourData, expenseData, period) {
  const wOrders = workData.filter(w => inPeriod(w.date, period));
  const payments = paymentData.filter(p => inPeriod(p.date, period));
  const expenses = expenseData.filter(e => inPeriod(e.date, period));

  const totalBilled = wOrders.reduce((s, w) => s + billedAmount(w), 0);
  const totalPaid = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalExpense = expenses.reduce((s, e) => s + (Number(e.total) || Number(e.price) || 0), 0);
  const totalPieces = wOrders.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  const running = workData.filter(w => w.status === 'In Progress').length;
  const completed = wOrders.filter(w => isCompleted(w.status)).length;

  return {
    type: 'business_summary',
    period,
    totalBilled, totalPaid, totalExpense,
    totalPieces,
    orderCount: wOrders.length,
    running, completed,
    outstanding: totalBilled - totalPaid,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main dispatcher
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Process a natural-language question and return a typed result.
 * @param {string} text — raw user input
 * @param {object} data — { workData, paymentData, labourData, expenseData, stitchData, clientList, workers }
 * @param {object} ctx  — session context { client, worker, period, lastIntent }
 * @returns {{ result: object, updatedContext: object }}
 */
export function processQuestion(text, data, ctx = {}) {
  const { workData = [], paymentData = [], labourData = [], expenseData = [], stitchData = [], clientList = [], workers = [] } = data;

  const norm = normalize(text);

  // Extract entities
  const extractedPeriod = parsePeriod(norm);
  const extractedClient = matchClient(norm, clientList);
  const extractedWorker = matchWorker(norm, workers);

  // Merge with session context — extracted values override, else inherit
  const period = extractedPeriod ?? ctx.period ?? null;
  const worker = typeof extractedWorker === 'string' ? extractedWorker : (ctx.worker ?? null);

  // Client may be ambiguous
  let client = ctx.client ?? null;
  let ambiguousClients = null;
  if (Array.isArray(extractedClient)) {
    ambiguousClients = extractedClient;
  } else if (typeof extractedClient === 'string') {
    client = extractedClient;
  }

  const hasClient = !!client;
  const hasWorker = !!worker;

  // Intent
  const intent = detectIntent(norm, hasClient || !!ambiguousClients, hasWorker);

  // Updated context for follow-up
  const updatedContext = {
    client,
    worker,
    period,
    lastIntent: intent,
  };

  // Ambiguous client — ask user to disambiguate
  if (ambiguousClients && !client) {
    return {
      result: { type: 'ambiguous_client', matches: ambiguousClients, originalText: text },
      updatedContext,
    };
  }

  // Execute intent
  let result;
  switch (intent) {
    case 'client_work':
      result = queryClientWork(workData, client, period);
      break;

    case 'client_account':
      result = queryClientAccount(workData, paymentData, client);
      break;

    case 'payment_received':
      result = queryPaymentReceived(paymentData, period, client);
      break;

    case 'labour_stitches':
      if (!worker) {
        result = { type: 'need_worker', message: 'Which worker? e.g. "Dilshad ke stitches"', suggestions: workers.map(w => `${w.name} ke stitches`) };
      } else {
        result = queryLabourStitches(stitchData, worker, period);
      }
      break;

    case 'attendance':
      if (!worker) {
        result = { type: 'need_worker', message: 'Which worker? e.g. "Dilshad ki attendance"', suggestions: workers.map(w => `${w.name} ki attendance`) };
      } else {
        result = queryAttendance(labourData, worker, period);
      }
      break;

    case 'labour_kharcha':
      result = queryLabourKharcha(labourData, worker, period);
      break;

    case 'general_expense':
      result = queryGeneralExpense(expenseData, period);
      break;

    case 'running_orders':
      result = queryRunningOrders(workData);
      break;

    case 'completed_orders':
      result = queryCompletedOrders(workData, period);
      break;

    case 'pending_dues':
      result = queryPendingDues(workData, paymentData);
      break;

    case 'settlement_summary':
      result = queryOverallSettlement(workData, paymentData);
      break;

    case 'top_client':
      result = queryTopClient(workData, period);
      break;

    case 'business_summary':
      result = queryBusinessSummary(workData, paymentData, labourData, expenseData, period);
      break;

    default:
      result = { type: 'unknown' };
  }

  return { result, updatedContext };
}
