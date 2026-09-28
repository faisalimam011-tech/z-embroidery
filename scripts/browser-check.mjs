import { chromium } from '/Users/faisal.imam/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const records = {
  work_orders: [
    { id: 'a', client_name: 'Client A', date: '2026-09-22', pieces: 1, price: 100, total_price: 100, status: 'Complete', settled: false, updated_at: '2026-09-22T00:00:00.000Z' },
    { id: 'b', client_name: 'Client B', date: '2026-09-22', pieces: 1, price: 200, total_price: 200, status: 'Complete', settled: false, updated_at: '2026-09-22T00:00:00.000Z' }
  ], payments: [], labour_entries: [], expenses: [], clients: [{ name: 'Client A' }, { name: 'Client B' }]
};
let rejectWrites = false;
const errors = [];
async function newPage(viewport) {
  const context = await browser.newContext({ viewport });
  await context.route('https://*.supabase.co/**', async route => {
    const request = route.request(), url = new URL(request.url());
    const table = url.pathname.split('/').pop();
    if (!records[table]) return route.fulfill({ status: 200, json: [] });
    if (request.method() !== 'GET' && rejectWrites) return route.fulfill({ status: 403, json: { message: 'TEST: Database write rejected' } });
    let data = records[table];
    if (request.method() === 'PATCH') {
      const payload = request.postDataJSON();
      const ids = [...(url.searchParams.get('or') || '').matchAll(/id.eq."([^"]+)"/g)].map(m => m[1]);
      data = data.filter(r => (ids.includes(r.id) || url.searchParams.get('id') === 'eq.' + r.id) && (!url.searchParams.has('updated_at') || url.searchParams.get('updated_at') === 'eq.' + r.updated_at));
      for (const row of data) Object.assign(row, payload);
    } else if (request.method() === 'POST') {
      const payload = request.postDataJSON();
      if (records[table].some(r => r.id === payload.id)) return route.fulfill({ status: 409, json: { message: 'Duplicate ID' } });
      records[table].push(payload); data = [payload];
    } else if (request.method() === 'DELETE') {
      data = data.filter(r => url.searchParams.get('id') === 'eq.' + r.id);
      records[table] = records[table].filter(r => !data.includes(r));
    } else {
      const offset = Number(url.searchParams.get('offset') || 0);
      data = data.slice(offset, offset + Number(url.searchParams.get('limit') || 200));
    }
    return route.fulfill({ status: 200, json: data });
  });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', dialog => dialog.accept());
  await page.goto('http://127.0.0.1:5173');
  await page.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  return page;
}
try {
  const desktop = await newPage({ width: 1440, height: 1000 });
  const mobile = await newPage({ width: 390, height: 844 });
  await desktop.getByRole('button', { name: 'Client A', exact: true }).click();
  await desktop.getByRole('button', { name: 'Settle / Clear Bill' }).click();
  await desktop.getByRole('button', { name: 'Confirm & Settle (1 Orders)' }).click();
  await desktop.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  assert.equal(records.work_orders[0].settled, true); assert.equal(records.work_orders[1].settled, false);
  assert.equal(records.work_orders.length, 2); assert.equal(records.payments.length, 0);
  await desktop.getByRole('button', { name: 'Client B', exact: true }).click();
  await desktop.getByRole('button', { name: 'Settle / Clear Bill' }).click();
  await desktop.getByRole('button', { name: 'Confirm & Settle (1 Orders)' }).waitFor();
  await desktop.getByRole('button', { name: 'Cancel', exact: true }).click();
  await mobile.getByRole('button', { name: 'Sync Now', exact: true }).click();
  await mobile.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  await mobile.getByRole('button', { name: 'Client A', exact: true }).click();
  await mobile.getByRole('button', { name: /^Settled/ }).click();
  await mobile.getByRole('button', { name: 'Unsettle', exact: true }).filter({ visible: true }).click();
  await mobile.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  assert.equal(records.work_orders[0].settled, false);
  await desktop.getByRole('button', { name: 'Add Work', exact: true }).click();
  const form = desktop.locator('form');
  await form.locator('input[type="number"]').nth(0).fill('2');
  await form.locator('input[type="number"]').nth(1).fill('50');
  rejectWrites = true;
  await desktop.getByRole('button', { name: 'Submit Work Order' }).click();
  await desktop.getByRole('alert').filter({ hasText: 'TEST: Database write rejected' }).waitFor();
  assert.equal(records.work_orders.length, 2);
  assert.equal(await form.locator('input[type="number"]').nth(0).inputValue(), '2');
  rejectWrites = false;
  await desktop.getByRole('button', { name: 'Submit Work Order' }).click();
  await desktop.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  await desktop.locator('form').waitFor({ state: 'detached' });
  assert.equal(records.work_orders.length, 3); assert.equal(records.work_orders[0].settled, false);
  await mobile.getByRole('button', { name: 'Sync Now', exact: true }).click();
  await mobile.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  const mobileRows = await mobile.evaluate(() => JSON.parse(localStorage.getItem('embroidery_work_orders_v4')));
  assert.equal(mobileRows.length, 3);
  await desktop.getByRole('button', { name: /^Payments/ }).click();
  await desktop.getByRole('button', { name: /Add Payment|Receive Payment|Record Payment/ }).click();
  await desktop.locator('form input[type="number"]').fill('75');
  await desktop.locator('form button[type="submit"]').click();
  await desktop.locator('form').waitFor({ state: 'detached' });
  assert.equal(records.payments.length, 1);
  assert.equal(records.payments[0].amount, 75);
  await desktop.getByTitle('Edit Payment').click();
  await desktop.locator('form input[type="number"]').fill('50');
  await desktop.locator('form button[type="submit"]').click();
  await desktop.locator('form').waitFor({ state: 'detached' });
  assert.equal(records.payments[0].amount, 50);
  await desktop.getByTitle('Delete Payment').click();
  await desktop.getByText('Cloud Sync Live Connected', { exact: true }).waitFor();
  assert.equal(records.payments.length, 0);
  // A form opened before another device's edit must be rejected.
  await desktop.getByRole('button', { name: /^Orders/ }).click();
  await desktop.getByTitle('Edit / Update Work').filter({ visible: true }).first().click();
  const originalId = records.work_orders.find(r => r.client_name === 'Client B').id;
  // Simulate the other device changing the same row while the form is open.
  for (const r of records.work_orders.filter(r => r.client_name === 'Client B')) r.updated_at = '2026-09-22T23:59:59.999Z';
  await desktop.locator('form input[type="number"]').nth(1).fill('999');
  await desktop.locator('form button[type="submit"]').click();
  await desktop.getByRole('alert').filter({ hasText: 'another device' }).waitFor();
  assert.notEqual(records.work_orders.find(r => r.id === originalId).price, 999);
  await desktop.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.deepEqual(errors, []);
  await desktop.screenshot({ path: '.repair-backup/desktop-verified.png', fullPage: true });
  await mobile.screenshot({ path: '.repair-backup/mobile-verified.png', fullPage: true });
  console.log('PASS: two-device sync, client-scoped settlement, client-switch selection, unsettle, failed save retains form, retry, payment CRUD, stale edit rejected, no duplicate balance, no page errors. No live database writes.');
} finally { await browser.close(); }
