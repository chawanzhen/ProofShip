import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { serve } from '../src/serve.mjs';

async function start(t) {
  const server = await serve();
  t.after(() => new Promise(resolve => server.close(resolve)));
  const { address, port } = server.address();
  assert.equal(address, '127.0.0.1');
  return `http://${address}:${port}`;
}

test('only the local viewer assets are served and uploads need the same origin', async t => {
  const origin = await start(t);
  for (const [path, type] of [['/', 'text/html'], ['/style.css', 'text/css'], ['/viewer.js', 'text/javascript']]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type').split(';')[0], type);
    assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
    assert.ok((await response.text()).length);
  }
  for (const path of ['/src/serve.mjs', '/package.json', '/inspect', '/%2e%2e%2Fpackage.json']) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
  for (const [method, path] of [['GET', '/'], ['POST', '/inspect?format=tgz']]) {
    const status = await new Promise((resolve, reject) => {
      request(origin + path, { method, headers: { host: 'other.invalid', origin } }, res => {
        res.resume();
        resolve(res.statusCode);
      }).on('error', reject).end();
    });
    assert.equal(status, 403);
  }
  for (const headers of [{}, { origin: 'null' }, { origin: 'https://other.invalid' }]) {
    const response = await fetch(origin + '/inspect?format=tgz', { method: 'POST', headers });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
});

test('raw ZIP uploads preserve exact paths and leave no archive behind, including after errors', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'proofship-http-'));
  const key = process.platform === 'win32' ? 'TEMP' : 'TMPDIR';
  const previous = process.env[key];
  process.env[key] = dir;
  t.after(async () => {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
    await rm(dir, { recursive: true, force: true });
  });
  const origin = await start(t);
  const zip = zipSync({ 'lib/文件.js': strToU8('hello') });
  const post = (query, body) => fetch(origin + '/inspect?' + query, { method: 'POST', headers: { origin }, body });
  const query = new URLSearchParams({ format: 'zip', required: 'lib/文件.js' });
  query.append('required', 'Lib/文件.js');
  const response = await post(query, zip);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.schema, 'proofship.inspection.v1');
  assert.equal(result.verdict, 'MISSING');
  assert.equal(result.sha256, createHash('sha256').update(zip).digest('hex'));
  assert.deepEqual(Object.fromEntries(result.targets.map(t => [t.path, t.present])), {
    'lib/文件.js': true, 'Lib/文件.js': false
  });
  const wheel = await post(new URLSearchParams({ format: 'whl', required: 'lib/文件.js' }), zip);
  const present = await wheel.json();
  assert.equal(present.format, 'whl');
  assert.equal(present.verdict, 'PRESENT');
  for (const [params, body] of [[query, 'broken'], ['format=zip', zip], ['format=whl&required=', zip], ['format=exe&required=a', zip]]) {
    const bad = await post(params, body);
    assert.equal(bad.status, 400);
    const error = await bad.json();
    assert.equal(error.verdict, 'ERROR');
    assert.ok(error.message && !error.message.includes(dir));
  }
  assert.deepEqual(await readdir(dir), []);
});

test('both declared and streamed uploads over 32 MiB return JSON errors', async t => {
  const origin = await start(t);
  const block = Buffer.alloc(1024 * 1024);
  for (const chunked of [false, true]) {
    const headers = { origin };
    if (!chunked) headers['content-length'] = 32 * block.length + 1;
    const response = await new Promise((resolve, reject) => {
      const upload = request(origin + '/inspect?format=tgz', { method: 'POST', headers }, resolve);
      upload.on('error', reject);
      if (chunked) for (let i = 0; i < 32; i++) upload.write(block);
      upload.end('x');
    });
    assert.equal(response.statusCode, 400);
    let data = '';
    for await (const chunk of response) data += chunk;
    assert.match(JSON.parse(data).message, /32 MiB/);
  }
});
