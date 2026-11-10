import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createClient } from '@supabase/supabase-js';
import { parseSettled, billedAmount, validateSettlement, createReadGate, canOrderBeSettled } from '../src/utils/dataIntegrity.js';
import { createRepository } from '../src/utils/repository.js';
import { tableSpecs, fromDbWorkOrder, toDbWorkOrder, fromDbLabour, toDbLabour } from '../src/utils/supabaseHelper.js';

function harness(handler) {
  const calls = [];
  const client = createClient('https://test.supabase.co', 'test-key', {
    auth: { persistSession: false },
    global: { fetch: async (url, options) => {
      const call = { url: new URL(url), method: options.method, body: options.body ? JSON.parse(options.body) : null, headers: new Headers(options.headers) };
      calls.push(call);
      const result = await handler(call, calls);
      return new Response(JSON.stringify(result.body ?? []), { status: result.status || 200, headers: { 'Content-Type': 'application/json' } });
    } }
  });
  return { db: createRepository(client, tableSpecs), calls };
}
const row = { id: 'a', client_name: 'Client A', settled: false, updated_at: '2026-09-22T01:00:00.000Z', total_price: 100, price: 10, pieces: 10 };
const order = fromDbWorkOrder(row);

test('false/Unsettled imports never become settled; explicit true values do', () => {
  for (const value of [false, 'false', 'FALSE', 'Unsettled', 'unsettled', '', null, undefined, 0, '0']) {
    assert.equal(parseSettled(value), false);
    assert.equal(fromDbWorkOrder({ ...row, settled: value }).settled, false);
    assert.equal(toDbWorkOrder({ ...order, settled: value }).settled, false);
  }
  for (const value of [true, 'true', ' Settled ', 1, '1']) assert.equal(parseSettled(value), true);
});

test('unpriced or zero-price orders can NEVER be marked as settled', () => {
  const zeroRow = { id: 'zero', client_name: 'Client A', price: 0, pieces: 120, total_price: 0, settled: true };
  assert.equal(canOrderBeSettled(zeroRow), false);
  assert.equal(fromDbWorkOrder(zeroRow).settled, false);
  assert.equal(toDbWorkOrder(zeroRow).settled, false);

  const missingPriceRow = { id: 'm', client_name: 'Client A', pieces: 100, settled: true };
  assert.equal(canOrderBeSettled(missingPriceRow), false);
  assert.equal(fromDbWorkOrder(missingPriceRow).settled, false);
  assert.equal(toDbWorkOrder(missingPriceRow).settled, false);

  assert.throws(() => validateSettlement([fromDbWorkOrder(zeroRow)], 'Client A', ['zero']), /₹0 price/);
});

test('actual Apps Script parser uses exact values, and generated copy matches', async () => {
  const source = fs.readFileSync(new URL('../src/google-apps-script/Code.gs', import.meta.url), 'utf8');
  const expression = source.match(/const isSettled = (.*);/)[1];
  for (const value of ['Unsettled', false, 'false', '']) assert.equal(vm.runInNewContext(expression, { settleIdx: 0, row: [value] }), false);
  assert.equal(vm.runInNewContext(expression, { settleIdx: 0, row: ['Settled'] }), true);
  const { APPS_SCRIPT_CODE } = await import('../src/google-apps-script/codeString.js');
  assert.equal(APPS_SCRIPT_CODE, source);
});

test('selection rejects other clients, deleted, already settled, and empty orders', () => {
  const orders = [order, { ...order, id: 'b', clientName: 'Client B' }, { ...order, id: 'c', settled: true }];
  for (const ids of [[], ['b'], ['a', 'b'], ['missing'], ['c']]) assert.throws(() => validateSettlement(orders, 'Client A', ids));
  assert.deepEqual(validateSettlement(orders, 'Client A', ['a']), [order]);
});

test('settlement does not create duplicate revenue; legacy carry-forward is not another invoice', () => {
  const carry = { id: 'carry-123', designNumber: 'BAL-FWD', totalPrice: 30 };
  assert.equal([order, carry].reduce((n, w) => n + billedAmount(w), 0) - 70, 30);
  assert.equal(billedAmount({ ...order, settled: true }), billedAmount(order));
});

test('older fetches cannot replace later fetches or an in-flight write', () => {
  const gate = createReadGate(); const old = gate.begin(); const recent = gate.begin();
  assert.equal(gate.current(old), false); assert.equal(gate.current(recent), true);
  gate.invalidate(); assert.equal(gate.current(recent), false);
});

test('failed table fetch rejects the whole snapshot instead of clearing data', async () => {
  const { db } = harness(call => call.url.pathname.endsWith('/payments') ? { status: 403, body: { message: 'permission denied' } } : { body: [] });
  await assert.rejects(db.fetchAll(), /permission denied/);
});

test('pagination loads all records, including after server row cap, and accepts empty clients', async () => {
  const rows = Array.from({ length: 1005 }, (_, i) => ({ ...row, id: String(i) }));
  const { db } = harness(call => {
    if (!call.url.pathname.endsWith('/work_orders')) return { body: [] };
    const start = Number(call.url.searchParams.get('offset'));
    return { body: rows.slice(start, start + 83) };
  });
  const result = await db.fetchAll(); assert.equal(result.workData.length, 1005); assert.deepEqual(result.clientList, []);
});

for (const kind of ['work', 'labour', 'expense', 'payment']) {
  test(`${kind}: insert is not upsert, update/delete require original revision, errors propagate`, async () => {
    const { db, calls } = harness(call => ({ body: call.method === 'DELETE' ? [{ id: 'a' }] : [{ ...row, ...call.body }] }));
    await db.save(kind, order, null);
    assert.equal(calls[0].method, 'POST'); assert.ok(!calls[0].headers.get('prefer')?.includes('merge-duplicates'));
    await db.save(kind, order, order);
    assert.equal(calls[1].method, 'PATCH'); assert.equal(calls[1].url.searchParams.get('id'), 'eq.a');
    assert.equal(calls[1].url.searchParams.get('updated_at'), 'eq.' + order.updatedAt);
    if (kind === 'work') assert.equal(calls[1].body.settled, false);
    await db.remove(kind, order); assert.equal(calls[2].method, 'DELETE');
    const failed = harness(() => ({ status: 403, body: { message: 'write rejected' } }));
    await assert.rejects(failed.db.save(kind, order), /write rejected/);
    await assert.rejects(failed.db.remove(kind, order), /write rejected/);
    const stale = harness(() => ({ body: [] }));
    await assert.rejects(stale.db.save(kind, order, order), /another device/);
    await assert.rejects(stale.db.remove(kind, order), /another device/);
  });
}

test('settlement/unsettlement patch only selected IDs/client/version and never upsert or create payments', async () => {
  const { db, calls } = harness(call => ({ body: [{ ...row, ...call.body }] }));
  await db.setSettlement([order], true, '2026-09-22');
  assert.equal(calls.length, 1); assert.equal(calls[0].method, 'PATCH');
  assert.equal(calls[0].url.searchParams.get('client_name'), 'eq.Client A');
  assert.ok(calls[0].url.searchParams.get('or').includes('id.eq."a"'));
  assert.ok(calls[0].url.searchParams.get('or').includes('updated_at.eq.'));
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['settled', 'settled_date', 'settlement_batch_id', 'updated_at']);
  await db.setSettlement([order], false, null);
  assert.equal(calls[1].body.settled, false); assert.equal(calls[1].body.settlement_batch_id, null);
});

test('partial settlement conflicts are reported, not called fully successful', async () => {
  const { db } = harness(() => ({ body: [row] }));
  await assert.rejects(db.setSettlement([order, { ...order, id: 'b' }], true, '2026-09-22'), /1 of 2/);
});

test('work: editing work order to settled=true successfully updates settled field', async () => {
  const { db, calls } = harness(call => ({ body: [{ ...row, ...call.body }] }));
  const updatedOrder = { ...order, settled: true, price: 100, pieces: 5, totalPrice: 500 };
  await db.save('work', updatedOrder, order);
  assert.equal(calls[0].method, 'PATCH');
  assert.equal(calls[0].body.settled, true);
  assert.ok(calls[0].body.settled_date);
});

test('backup import ignores existing IDs rather than overwriting cloud settlements', async () => {
  const { db, calls } = harness(() => ({ body: [] }));
  await db.importMissing({ workData: [order] });
  assert.ok(calls[0].headers.get('prefer').includes('ignore-duplicates'));
});

test('work order image packing and unpacking preserves notes and order integrity', () => {
  const sampleOrder = {
    ...order,
    notes: 'Front lehenga border with sequins',
    imageUrl: 'data:image/jpeg;base64,abc123mockdata'
  };

  const dbRow = toDbWorkOrder(sampleOrder);
  assert.ok(dbRow.notes.includes('Front lehenga border with sequins'));
  assert.ok(dbRow.notes.includes('[IMG:data:image/jpeg;base64,abc123mockdata]'));

  const restored = fromDbWorkOrder(dbRow);
  assert.equal(restored.notes, 'Front lehenga border with sequins');
  assert.equal(restored.imageUrl, 'data:image/jpeg;base64,abc123mockdata');
  assert.equal(restored.totalPrice, 100);
  assert.equal(restored.settled, false);

  // When image is removed, note remains clean and tag is removed
  const noImageRow = toDbWorkOrder({ ...restored, imageUrl: '' });
  assert.equal(noImageRow.notes, 'Front lehenga border with sequins');
  assert.equal(noImageRow.notes.includes('[IMG:'), false);

  // When note is empty but image exists
  const emptyNoteRow = toDbWorkOrder({ ...restored, notes: '', imageUrl: 'https://example.com/photo.jpg' });
  assert.equal(emptyNoteRow.notes, '[IMG:https://example.com/photo.jpg]');
  const emptyNoteRestored = fromDbWorkOrder(emptyNoteRow);
  assert.equal(emptyNoteRestored.notes, '');
  assert.equal(emptyNoteRestored.imageUrl, 'https://example.com/photo.jpg');
});

test('work submitted date is persisted and decoded from the database row', () => {
  const submitted = { ...order, status: 'Submitted', submittedDate: '2026-10-31' };
  const encoded = toDbWorkOrder(submitted);
  assert.equal(encoded.submitted_date, '2026-10-31');
  assert.equal(fromDbWorkOrder({ ...row, ...encoded }).submittedDate, '2026-10-31');

  const reopened = toDbWorkOrder({ ...submitted, status: 'In Progress', submittedDate: null });
  assert.equal(reopened.submitted_date, null);
});

test('labour: settlement status maps correctly and fallback recognizes [SETTLED] tag', () => {
  const settledItem = {
    id: 'dilshad-1',
    labourName: 'Dilshad',
    date: '2026-09-23',
    kharcha: 800,
    details: 'Daily wage payment',
    settled: true,
    settledDate: '2026-09-23'
  };

  const dbRow = toDbLabour(settledItem);
  assert.equal(dbRow.settled, true);
  assert.equal(dbRow.settled_date, '2026-09-23');

  const restored = fromDbLabour(dbRow);
  assert.equal(restored.settled, true);
  assert.equal(restored.settledDate, '2026-09-23');
  assert.equal(restored.details, 'Daily wage payment');

  // Fallback test: row has [SETTLED] tag in details when column was not present
  const legacyRow = {
    id: 'sahil-1',
    labour_name: 'Sahil',
    date: '2026-09-22',
    kharcha: 500,
    details: 'Weekly payout [SETTLED]'
  };
  const restoredLegacy = fromDbLabour(legacyRow);
  assert.equal(restoredLegacy.settled, true);
  assert.equal(restoredLegacy.details, 'Weekly payout');
});

test('labour: repository save gracefully falls back when column settled is missing (Postgres error 42703)', async () => {
  let attempt = 0;
  const { db, calls } = harness(call => {
    attempt++;
    if (attempt === 1 && call.body.settled !== undefined) {
      return { status: 400, body: { code: '42703', message: 'column "settled" does not exist' } };
    }
    return { body: [{ id: 'dilshad-1', labour_name: 'Dilshad', details: call.body.details }] };
  });

  const saved = await db.save('labour', {
    id: 'dilshad-1',
    labourName: 'Dilshad',
    kharcha: 600,
    settled: true,
    details: 'Advance'
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.settled, true);
  assert.equal(calls[1].body.settled, undefined); // stripped in fallback
  assert.ok(calls[1].body.details.includes('[SETTLED]')); // tagged in details
  assert.equal(saved.settled, true); // correctly decoded back as settled
});


