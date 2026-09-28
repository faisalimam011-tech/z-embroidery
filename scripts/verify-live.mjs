import { chromium } from '/Users/faisal.imam/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const url = 'https://z-embroidery.vercel.app';
const html = await (await fetch(url + '/?verify=' + Date.now())).text();
const localHtml = readFileSync('dist/index.html', 'utf8');
const asset = localHtml.match(/src="(\/assets\/[^\"]+\.js)"/)[1];
assert.ok(html.includes(asset), 'Production must serve the tested build asset ' + asset);
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
try {
  const snapshots = [];
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    // Guard live verification: never send mutation requests to the real ledger.
    await context.route('https://*.supabase.co/**', route => {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) return route.abort();
      return route.continue();
    });
    await context.addInitScript(() => {
      localStorage.setItem('embroidery_supabase_config_v1', JSON.stringify({ url: 'https://obsolete-project.supabase.co', anonKey: 'obsolete' }));
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByText('Cloud Sync Live Connected', { exact: true }).waitFor({ timeout: 45000 });
    assert.equal(await page.getByText('Ledger fix v2', { exact: false }).count(), 0);
    snapshots.push(await page.evaluate(() => ({
      work: JSON.parse(localStorage.getItem('embroidery_work_orders_v4')),
      payments: JSON.parse(localStorage.getItem('embroidery_client_payments_v4')),
      clients: JSON.parse(localStorage.getItem('embroidery_client_list_v4')),
      labour: JSON.parse(localStorage.getItem('embroidery_labour_expenses_v4')),
      expenses: JSON.parse(localStorage.getItem('embroidery_material_expenses_v4'))
    })));
    assert.deepEqual(errors, []);
    await context.close();
  }
  assert.deepEqual(snapshots[0], snapshots[1]);
  console.log(JSON.stringify({ url, asset, desktopMobileMatch: true, workOrders: snapshots[0].work.length, payments: snapshots[0].payments.length, clients: snapshots[0].clients.length, obsoleteDeviceConfigIgnored: true, databaseWrites: 0 }));
} finally { await browser.close(); }
