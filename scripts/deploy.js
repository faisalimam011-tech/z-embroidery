import fs from 'fs';
import path from 'path';
import https from 'https';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TOKEN = 'vcp_7lHavRjsfjMhDWy45KIX18HrOUSaDRo7w6Zi0uOteFi5eoVyyX35hg9E';
const TEAM_ID = 'team_kaFYNlpebPLlzpLy6X1tXhq3';
const PROJECT_NAME = 'z.-embroidery';
const DIST_DIR = path.resolve(__dirname, '../dist');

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

async function deploy() {
  console.log('🚀 Reading dist files...');
  const files = getAllFiles(DIST_DIR);
  console.log(`Uploading ${files.length} build files to Vercel...`);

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
      framework: null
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
      return;
    }
    if (state === 'ERROR' || state === 'CANCELED') throw new Error('Deployment ended in state ' + state);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw new Error('Deployment readiness timeout; verify status before retrying.');
}

deploy().catch(error => { console.error(error.message); process.exitCode = 1; });
