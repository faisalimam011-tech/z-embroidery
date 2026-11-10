import { billedAmount, canOrderBeSettled, isCarryForward, parseSettled } from './dataIntegrity.js';

/**
 * Single source of truth for client money figures.
 *
 *   Total Work     = Σ billedAmount(order)                       (existing trusted helper)
 *   Settled Work   = Σ billedAmount(settled order)               (settlement is NOT payment)
 *   Unsettled Work = Total Work − Settled Work
 *   Received       = Σ payment.amount                            (each payment stored once)
 *   Net Settled    = Settled Work − Received
 *   Payment Due    = max(0,  Net Settled)
 *   Advance        = max(0, −Net Settled)
 *   Work Balance   = Total Work − Received                       (informational only)
 *
 * Payments carry no link to a settlement in the database, so allocation is a
 * deterministic FIFO (oldest settlement first) computed from the two ledgers.
 * Nothing is stored; nothing can drift. All arithmetic is integer paise.
 */

const toPaise = (n) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v * 100) : 0;
};
const fromPaise = (p) => p / 100;

const inRange = (date, range) => {
  if (!range || (!range.startDate && !range.endDate)) return true;
  if (!date) return false;
  if (range.startDate && date < range.startDate) return false;
  if (range.endDate && date > range.endDate) return false;
  return true;
};

const monthOf = (date) => (date ? String(date).slice(0, 7) : '');

function buildSettlementEvents(orders) {
  const groups = new Map();
  orders.forEach((o) => {
    if (isCarryForward(o) || !parseSettled(o.settled) || !canOrderBeSettled(o)) return;
    const key = o.settlementBatchId || `nobatch:${o.settledDate || 'undated'}`;
    if (!groups.has(key)) groups.set(key, { id: key, orderIds: [], liability: 0, settledDate: null, firstOrderDate: null });
    const g = groups.get(key);
    g.orderIds.push(o.id);
    g.liability += toPaise(billedAmount(o));
    if (o.settledDate && (!g.settledDate || o.settledDate < g.settledDate)) g.settledDate = o.settledDate;
    if (o.date && (!g.firstOrderDate || o.date < g.firstOrderDate)) g.firstOrderDate = o.date;
  });
  return [...groups.values()]
    .map((g) => ({
      ...g,
      date: g.settledDate || g.firstOrderDate || '',
      dateEstimated: !g.settledDate,
    }))
    .sort((a, b) =>
      (a.date || '').localeCompare(b.date || '')
      || (a.firstOrderDate || '').localeCompare(b.firstOrderDate || '')
      || String(a.id).localeCompare(String(b.id)));
}

export function computeClientFinance({ orders = [], payments = [], range = null }) {
  const realOrders = orders.filter((o) => !isCarryForward(o));
  const events = buildSettlementEvents(realOrders);
  const pays = payments
    .map((p) => ({ id: p.id, date: p.date || '', amount: toPaise(p.amount) }))
    .filter((p) => p.amount !== 0);

  const totalWork = realOrders.reduce((s, o) => s + toPaise(billedAmount(o)), 0);
  const settledWork = events.reduce((s, e) => s + e.liability, 0);
  const received = pays.reduce((s, p) => s + p.amount, 0);
  const net = settledWork - received;

  // FIFO allocation of the payment pool across settlements, oldest first.
  let pool = Math.max(0, received);
  const settlements = events.map((e) => {
    const applied = Math.min(e.liability, pool);
    pool -= applied;
    const outstanding = e.liability - applied;
    return {
      id: e.id,
      orderIds: e.orderIds,
      orderCount: e.orderIds.length,
      date: e.date,
      dateEstimated: e.dateEstimated,
      amount: fromPaise(e.liability),
      applied: fromPaise(applied),
      outstanding: fromPaise(outstanding),
      status: outstanding === 0 ? 'Fully Paid' : applied > 0 ? 'Partially Paid' : 'Unpaid',
    };
  });

  // Month-by-month ledger. Carried-forward amounts appear only as the next opening balance.
  const monthKeys = new Set();
  events.forEach((e) => monthOf(e.date) && monthKeys.add(monthOf(e.date)));
  pays.forEach((p) => monthOf(p.date) && monthKeys.add(monthOf(p.date)));
  let running = 0;
  const monthly = [...monthKeys].sort().map((ym) => {
    const settled = events.filter((e) => monthOf(e.date) === ym).reduce((s, e) => s + e.liability, 0);
    const recv = pays.filter((p) => monthOf(p.date) === ym).reduce((s, p) => s + p.amount, 0);
    const opening = running;
    running = opening + settled - recv;
    return {
      ym,
      opening: fromPaise(opening),
      settled: fromPaise(settled),
      received: fromPaise(recv),
      closing: fromPaise(running),
    };
  });
  const undatedPayments = pays.filter((p) => !monthOf(p.date)).length;

  // Selected period (global calendar). Opening = ledger before the period starts.
  const before = (date, list, pick) =>
    list.filter((x) => x.date && x.date < date).reduce((s, x) => s + pick(x), 0);
  const periodOpening = range?.startDate
    ? before(range.startDate, events, (e) => e.liability) - before(range.startDate, pays, (p) => p.amount)
    : 0;
  const periodSettled = events.filter((e) => inRange(e.date, range)).reduce((s, e) => s + e.liability, 0);
  const periodReceived = pays.filter((p) => inRange(p.date, range)).reduce((s, p) => s + p.amount, 0);
  const periodWork = realOrders.filter((o) => inRange(o.date, range)).reduce((s, o) => s + toPaise(billedAmount(o)), 0);

  return {
    // overall / lifetime — NOT affected by the calendar
    totalWork: fromPaise(totalWork),
    settledWork: fromPaise(settledWork),
    unsettledWork: fromPaise(totalWork - settledWork),
    received: fromPaise(received),
    due: fromPaise(Math.max(0, net)),
    advance: fromPaise(Math.max(0, -net)),
    workBalance: fromPaise(totalWork - received),
    // selected calendar period
    period: {
      work: fromPaise(periodWork),
      settled: fromPaise(periodSettled),
      received: fromPaise(periodReceived),
      opening: fromPaise(periodOpening),
      closing: fromPaise(periodOpening + periodSettled - periodReceived),
    },
    settlements,
    monthly: monthly.reverse(),
    undatedPayments,
    p: { net, totalWork, settledWork, received },
  };
}

/** Per-client figures plus overall sums (advances are never netted against other clients' dues). */
export function computeAllClientsFinance({ orders = [], payments = [], range = null }) {
  const names = new Set([...orders.map((o) => o.clientName), ...payments.map((p) => p.clientName)].filter(Boolean));
  const byClient = {};
  const sum = { totalWork: 0, settledWork: 0, unsettledWork: 0, received: 0, due: 0, advance: 0, workBalance: 0, period: { work: 0, settled: 0, received: 0 } };
  names.forEach((name) => {
    const f = computeClientFinance({
      orders: orders.filter((o) => o.clientName === name),
      payments: payments.filter((p) => p.clientName === name),
      range,
    });
    byClient[name] = f;
    ['totalWork', 'settledWork', 'unsettledWork', 'received', 'due', 'advance', 'workBalance'].forEach((k) => { sum[k] += toPaise(f[k]); });
    ['work', 'settled', 'received'].forEach((k) => { sum.period[k] += toPaise(f.period[k]); });
  });
  ['totalWork', 'settledWork', 'unsettledWork', 'received', 'due', 'advance', 'workBalance'].forEach((k) => { sum[k] = fromPaise(sum[k]); });
  ['work', 'settled', 'received'].forEach((k) => { sum.period[k] = fromPaise(sum.period[k]); });
  return { byClient, total: sum };
}

/**
 * What would happen if `selectedTotal` of work were settled now.
 * Existing credit is applied first; existing due stays due.
 */
export function previewSettlement(finance, selectedTotal) {
  const sel = toPaise(selectedTotal);
  const before = finance.p.net;
  const existingDue = Math.max(0, before);
  const credit = Math.max(0, -before);
  const after = before + sel;
  return {
    selectedTotal: fromPaise(sel),
    existingDue: fromPaise(existingDue),
    availableCredit: fromPaise(credit),
    creditApplied: fromPaise(Math.min(credit, sel)),
    newDue: fromPaise(Math.max(0, after)),
    remainingAdvance: fromPaise(Math.max(0, -after)),
  };
}
