import test from 'node:test';
import assert from 'node:assert/strict';
import { computeClientFinance, computeAllClientsFinance, previewSettlement } from '../src/utils/clientFinance.js';

const order = (id, amount, extra = {}) => ({
  id, clientName: 'Guddu Bhai', date: '2026-09-05', pieces: 1, price: amount, totalPrice: amount,
  settled: false, settledDate: null, settlementBatchId: null, ...extra,
});
const settled = (id, amount, batch, date, extra = {}) =>
  order(id, amount, { settled: true, settledDate: date, settlementBatchId: batch, ...extra });
const pay = (id, amount, date) => ({ id, clientName: 'Guddu Bhai', amount, date });
const fin = (orders, payments, range) => computeClientFinance({ orders, payments, range });

test('1. ₹25,000 work, ₹18,000 settled, ₹15,000 received -> ₹3,000 due, ₹7,000 unsettled', () => {
  const f = fin([settled('a', 10000, 'B1', '2026-10-02'), settled('b', 8000, 'B1', '2026-10-02'), order('c', 7000)], [pay('p1', 15000, '2026-10-01')]);
  assert.equal(f.totalWork, 25000);
  assert.equal(f.settledWork, 18000);
  assert.equal(f.received, 15000);
  assert.equal(f.due, 3000);
  assert.equal(f.unsettledWork, 7000);
  assert.equal(f.advance, 0);
});

test('2. ₹12,000 settled, ₹15,000 received -> ₹0 due, ₹3,000 advance, never negative due', () => {
  const f = fin([settled('a', 12000, 'B1', '2026-10-02')], [pay('p1', 15000, '2026-10-01')]);
  assert.equal(f.due, 0);
  assert.equal(f.advance, 3000);
});

test('3. September ₹3,000 due is carried into October as opening, not counted twice', () => {
  const orders = [settled('a', 18000, 'S', '2026-09-20'), settled('b', 10000, 'O', '2026-10-10')];
  const payments = [pay('p1', 15000, '2026-09-25'), pay('p2', 5000, '2026-10-12')];
  const f = fin(orders, payments);
  const sep = f.monthly.find((m) => m.ym === '2026-09');
  const oct = f.monthly.find((m) => m.ym === '2026-10');
  assert.deepEqual([sep.opening, sep.settled, sep.received, sep.closing], [0, 18000, 15000, 3000]);
  assert.deepEqual([oct.opening, oct.settled, oct.received, oct.closing], [3000, 10000, 5000, 8000]);
  assert.equal(f.due, 8000);
});

test('4. October payment clears September due', () => {
  const f = fin([settled('a', 18000, 'S', '2026-09-20')], [pay('p1', 15000, '2026-09-25'), pay('p2', 3000, '2026-10-05')]);
  assert.equal(f.due, 0);
  assert.equal(f.advance, 0);
  assert.equal(f.monthly.find((m) => m.ym === '2026-09').closing, 3000);
  assert.equal(f.monthly.find((m) => m.ym === '2026-10').closing, 0);
});

test('5. three partial payments against one settlement stay separate transactions', () => {
  const f = fin([settled('a', 23000, 'B1', '2026-09-20')], [pay('p1', 10000, '2026-09-21'), pay('p2', 5000, '2026-09-25'), pay('p3', 3000, '2026-10-02')]);
  assert.equal(f.received, 18000);
  assert.equal(f.due, 5000);
  assert.equal(f.settlements[0].status, 'Partially Paid');
  assert.equal(f.settlements[0].applied, 18000);
  assert.equal(f.settlements[0].outstanding, 5000);
});

test('6. multiple settlements share available credit (oldest first)', () => {
  const f = fin(
    [settled('a', 10000, 'B1', '2026-09-10'), settled('b', 8000, 'B2', '2026-09-20')],
    [pay('p1', 15000, '2026-09-05')],
  );
  assert.deepEqual(f.settlements.map((s) => [s.status, s.applied, s.outstanding]), [['Fully Paid', 10000, 0], ['Partially Paid', 5000, 3000]]);
  assert.equal(f.due, 3000);
});

test('7. one payment allocated across multiple settlements without duplication', () => {
  const f = fin(
    [settled('a', 4000, 'B1', '2026-09-10'), settled('b', 4000, 'B2', '2026-09-12'), settled('c', 4000, 'B3', '2026-09-14')],
    [pay('p1', 9000, '2026-09-15')],
  );
  const applied = f.settlements.reduce((s, x) => s + x.applied, 0);
  assert.equal(applied, 9000);
  assert.equal(f.settlements.reduce((s, x) => s + x.outstanding, 0), f.due);
  assert.deepEqual(f.settlements.map((s) => s.status), ['Fully Paid', 'Fully Paid', 'Partially Paid']);
});

test('8. no duplicate allocations: allocated + advance always equals received', () => {
  for (const received of [0, 1, 7999.5, 12000, 12000.01, 99999]) {
    const f = fin([settled('a', 7000, 'B1', '2026-09-10'), settled('b', 5000, 'B2', '2026-09-11')], [pay('p', received, '2026-09-12')]);
    const applied = f.settlements.reduce((s, x) => s + x.applied, 0);
    assert.equal(Math.round((applied + f.advance) * 100), Math.round(received * 100));
  }
});

test('9. unsettled work stays separate from payment due', () => {
  const f = fin([order('a', 9000), order('b', 6000)], []);
  assert.equal(f.unsettledWork, 15000);
  assert.equal(f.due, 0);
  assert.equal(f.workBalance, 15000);
});

test('10. selected-month figures follow the calendar; overall due does not', () => {
  const orders = [settled('a', 18000, 'S', '2026-09-20', { date: '2026-09-01' }), settled('b', 10000, 'O', '2026-10-10', { date: '2026-10-01' })];
  const payments = [pay('p1', 15000, '2026-09-25'), pay('p2', 5000, '2026-10-12')];
  const oct = fin(orders, payments, { startDate: '2026-10-01', endDate: '2026-10-31' });
  const sep = fin(orders, payments, { startDate: '2026-09-01', endDate: '2026-09-30' });
  assert.deepEqual([oct.period.work, oct.period.settled, oct.period.received, oct.period.opening, oct.period.closing], [10000, 10000, 5000, 3000, 8000]);
  assert.deepEqual([sep.period.settled, sep.period.received, sep.period.opening, sep.period.closing], [18000, 15000, 0, 3000]);
  assert.equal(oct.due, 8000);
  assert.equal(sep.due, 8000);
});

test('11. work with no pieces x rate mistakes: order total uses totalPrice / pieces x price, never rate alone', () => {
  const f = fin([settled('a', 0, 'B1', '2026-09-10', { pieces: 120, price: 45, totalPrice: undefined })], []);
  assert.equal(f.settledWork, 5400);
});

test('12. legacy carry-forward rows never count as work', () => {
  const f = fin([order('carry-1', 5000, { designNumber: 'BAL-FWD' }), order('a', 1000)], []);
  assert.equal(f.totalWork, 1000);
});

test('13. paise precision: no floating point drift', () => {
  const f = fin([settled('a', 0.1, 'B1', '2026-09-10'), settled('b', 0.2, 'B1', '2026-09-10')], [pay('p', 0.3, '2026-09-11')]);
  assert.equal(f.settledWork, 0.3);
  assert.equal(f.due, 0);
  assert.equal(f.advance, 0);
});

test('14. unpriced (₹0) orders can never be settled liability', () => {
  const f = fin([settled('a', 0, 'B1', '2026-09-10', { price: 0, totalPrice: 0 })], []);
  assert.equal(f.settledWork, 0);
  assert.equal(f.settlements.length, 0);
});

test('15. settlement without a date is flagged as estimated, not hidden', () => {
  const f = fin([settled('a', 1000, 'B1', null, { date: '2026-08-15' })], []);
  assert.equal(f.settlements[0].dateEstimated, true);
  assert.equal(f.settlements[0].date, '2026-08-15');
  assert.equal(f.due, 1000);
});

test('16. preview: credit covers part of the new settlement', () => {
  const f = fin([order('c', 7000)], [pay('p1', 15000, '2026-10-01')]);
  const p = previewSettlement(f, 18000);
  assert.deepEqual(
    [p.selectedTotal, p.availableCredit, p.creditApplied, p.newDue, p.remainingAdvance, p.existingDue],
    [18000, 15000, 15000, 3000, 0, 0],
  );
});

test('17. preview: credit larger than settlement leaves advance', () => {
  const f = fin([], [pay('p1', 15000, '2026-10-01')]);
  const p = previewSettlement(f, 12000);
  assert.deepEqual([p.newDue, p.remainingAdvance, p.creditApplied], [0, 3000, 12000]);
});

test('18. preview: no credit means the whole amount becomes due; existing due is kept', () => {
  const f = fin([settled('a', 2000, 'B1', '2026-09-10')], []);
  const p = previewSettlement(f, 5000);
  assert.deepEqual([p.existingDue, p.availableCredit, p.creditApplied, p.newDue], [2000, 0, 0, 7000]);
});

test('19. preview matches the real result after settling', () => {
  const orders = [order('a', 10000), order('b', 8000)];
  const payments = [pay('p1', 15000, '2026-10-01')];
  const p = previewSettlement(fin(orders, payments), 18000);
  const after = fin(orders.map((o) => ({ ...o, settled: true, settledDate: '2026-10-02', settlementBatchId: 'NEW' })), payments);
  assert.equal(after.due, p.newDue);
  assert.equal(after.advance, p.remainingAdvance);
});

test('20. overall figures sum per-client dues and never net one client advance against another due', () => {
  const orders = [settled('a', 5000, 'B1', '2026-09-10'), { ...settled('b', 1000, 'B2', '2026-09-10'), clientName: 'Other' }];
  const payments = [{ id: 'p', clientName: 'Other', amount: 4000, date: '2026-09-11' }];
  const { total, byClient } = computeAllClientsFinance({ orders, payments });
  assert.equal(byClient['Guddu Bhai'].due, 5000);
  assert.equal(byClient.Other.advance, 3000);
  assert.equal(total.due, 5000);
  assert.equal(total.advance, 3000);
});
