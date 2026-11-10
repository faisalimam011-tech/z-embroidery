import fs from 'fs';
import path from 'path';
import https from 'https';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The token comes from the VERCEL_TOKEN environment variable or a git-ignored .env.deploy file.
function readToken() {
  if (process.env.VERCEL_TOKEN) return process.env.VERCEL_TOKEN.trim();
  const envFile = path.resolve(__dirname, '../.env.deploy');
  if (fs.existsSync(envFile)) {
    const m = fs.readFileSync(envFile, 'utf8').match(/^\s*VERCEL_TOKEN\s*=\s*(.+?)\s*$/m);
    if (m) return m[1].replace(/^["']|["']$/g, '');
  }
  console.error('VERCEL_TOKEN is missing. Create a file named .env.deploy in the project root containing:\n  VERCEL_TOKEN=your_token_here\n(or export VERCEL_TOKEN in your shell). Create tokens at vercel.com/account/tokens.');
  process.exit(1);
}

const TOKEN = readToken();
const TEAM_ID = 'team_kaFYNlpebPLlzpLy6X1tXhq3';
const PROJECT_NAME = 'z.-embroidery';
const DIST_DIR = path.resolve(__dirname, '../dist');

const ROOT_DIR = path.resolve(__dirname, '..');
const API_DIR = path.join(ROOT_DIR, 'api');

function makeEntry(relPath, data) {
  return { file: relPath, sha: crypto.createHash('sha1').update(data).digest('hex'), size: data.length, data };
}

// Serverless functions need a manifest, but it must not carry the app's build script
// (the deployment contains only built files, so a build would fail).
function functionPackageJson() {
  const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  const range = { ...rootPkg.dependencies, ...rootPkg.devDependencies };
  const pin = name => {
    try {
      return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'node_modules', name, 'package.json'), 'utf8')).version;
    } catch {
      return range[name];
    }
  };
  const dependencies = {};
  for (const name of ['@supabase/supabase-js', 'web-push']) dependencies[name] = pin(name);
  return JSON.stringify({ name: rootPkg.name, private: true, type: 'module', dependencies }, null, 2);
}

function getAllFiles(dir, base = '') {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const relPath = base ? `${base}/${file}` : file;
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      results = results.concat(getAllFiles(filePath, relPath));
    } else {
      const data = fs.readFileSync(filePath);
      const sha = crypto.createHash('sha1').update(data).digest('hex');
      results.push({
        file: relPath,
        sha: sha,
        size: stat.size,
        data: data
      });
    }
  }
  return results;
}

function request(options, postData) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch(e) {
          resolve({ status: res.statusCode, text: body });
        }
      });
    });
    req.on('error', reject);
    if (postData) {
      if (Buffer.isBuffer(postData)) req.write(postData);
      else req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function uploadFile(item) {
  const options = {
    hostname: 'api.vercel.com',
    path: `/v2/files?teamId=${TEAM_ID}`,
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/octet-stream',
      'Content-Length': item.size,
      'x-vercel-digest': item.sha
    }
  };
  return request(options, item.data);
}

const PROD_HOST = 'z-embroidery.vercel.app';

function prodGet(pathname) {
  return request({ hostname: PROD_HOST, path: pathname, method: 'GET', headers: { 'Cache-Control': 'no-cache' } });
}

// Verifies the live production alias serves this build and that every serverless function exists.
// GET on the sync endpoint is harmless: it answers 405 without running a backup.
async function smokeTest(files) {
  const indexHtml = files.find(f => f.file === 'index.html')?.data.toString('utf8') || '';
  const asset = indexHtml.match(/\/assets\/index-[^"']+\.js/)?.[0];
  const hasApi = files.some(f => f.file.startsWith('api/'));
  console.log('🔎 Smoke test on https://' + PROD_HOST + ' ...');

  let lastProblem = 'not checked';
  for (let attempt = 0; attempt < 15; attempt++) {
    const problems = [];
    const home = await prodGet('/');
    if (home.status !== 200) problems.push(`app root returned HTTP ${home.status}`);
    else if (asset && !String(home.text || '').includes(asset)) problems.push('production still serves the previous build');

    if (hasApi) {
      const status = await prodGet('/api/backup-status');
      if (status.status !== 200) problems.push(`/api/backup-status returned HTTP ${status.status} (functions missing?)`);
      const sync = await prodGet('/api/sync-google-sheets');
      if (sync.status !== 405) problems.push(`/api/sync-google-sheets returned HTTP ${sync.status}, expected 405 (function missing?)`);
    }

    if (problems.length === 0) {
      console.log('✅ Smoke test passed: app + serverless functions are live.');
      return true;
    }
    lastProblem = problems.join('; ');
    await new Promise(resolve => setTimeout(resolve, 4000));
  }
  console.error('❌ Smoke test FAILED: ' + lastProblem);
  return false;
}

async function deploy() {
  console.log('🚀 Reading dist and api files...');
  const files = [
    ...getAllFiles(DIST_DIR),
    ...getAllFiles(API_DIR, 'api'),
    makeEntry('vercel.json', fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'))),
    makeEntry('package.json', Buffer.from(functionPackageJson())),
  ];
  console.log(`Uploading ${files.length} files (build + serverless functions) to Vercel...`);

  for (const item of files) {
    const upload = await uploadFile(item);
    if (upload.status < 200 || upload.status >= 300) throw new Error('File upload failed: HTTP ' + upload.status);
  }

  console.log('🚀 Triggering Vercel production deployment...');
  const deploymentPayload = {
    name: PROJECT_NAME,
    project: PROJECT_NAME,
    target: 'production',
    files: files.map(f => ({
      file: f.file,
      sha: f.sha,
      size: f.size
    })),
    projectSettings: {
      framework: null,
      buildCommand: null,
      outputDirectory: null
    }
  };

  const createRes = await request({
    hostname: 'api.vercel.com',
    path: `/v13/deployments?teamId=${TEAM_ID}`,
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json'
    }
  }, deploymentPayload);

  if (createRes.status < 200 || createRes.status >= 300 || !createRes.data?.id) {
    throw new Error('Deployment rejected: HTTP ' + createRes.status + ' ' + (createRes.data?.error?.message || 'Unknown error'));
  }
  const deploymentId = createRes.data.id;
  console.log('Deployment created: ' + deploymentId + '. Waiting for READY...');
  for (let attempt = 0; attempt < 60; attempt++) {
    const result = await request({
      hostname: 'api.vercel.com',
      path: `/v13/deployments/${deploymentId}?teamId=${TEAM_ID}`,
      method: 'GET', headers: { Authorization: `Bearer ${TOKEN}` }
    });
    if (result.status !== 200) throw new Error('Deployment status unavailable: HTTP ' + result.status);
    const state = result.data.readyState;
    if (state === 'READY') {
      console.log('Deployment READY: https://' + result.data.url);
      console.log('Production URL: https://z-embroidery.vercel.app');
      fs.writeFileSync(path.resolve(__dirname, '../.repair-backup/release.json'), JSON.stringify({ id: deploymentId, url: result.data.url, state, createdAt: new Date().toISOString() }, null, 2));
      if (!(await smokeTest(files))) process.exitCode = 1;
      return;
    }
    if (state === 'ERROR' || state === 'CANCELED') throw new Error('Deployment ended in state ' + state);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw new Error('Deployment readiness timeout; verify status before retrying.');
}

deploy().catch(error => { console.error(error.message); process.exitCode = 1; });
