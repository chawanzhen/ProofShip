import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { isolated, read, root, save } from './local.mjs';
import { packArgs, verifyProof } from './verify.mjs';

async function queryProfiles(config, output, options, run, pack) {
  const bin = join(root, 'node_modules/@knolo/mcp/bin/knolo-mcp.mjs');
  const child = spawn(process.execPath, [bin, '--config', config], {
    ...options, stdio: ['pipe', 'pipe', 'inherit'],
  });
  const closed = once(child, 'close');
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let sequence = 0;
  const send = msg => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
  async function call(method, params) {
    const id = ++sequence;
    send({ id, method, params });
    const timer = setTimeout(() => child.kill(), 30_000);
    try {
      while (true) {
        const line = await lines.next();
        assert(!line.done, 'Knolo MCP stopped during ' + method);
        const msg = JSON.parse(line.value);
        if (msg.id !== id) continue;
        assert(!msg.error && !msg.result.isError, JSON.stringify(msg));
        return msg.result.structuredContent;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  const tool = (name, args) => call('tools/call', { name, arguments: args });
  try {
    await call('initialize', {
      protocolVersion: '2025-11-25', capabilities: {},
      clientInfo: { name: 'proofship', version: '1.0.0' },
    });
    send({ method: 'notifications/initialized' });
    for (const profile of pack.profiles) {
      const query = profile + ' candidate';
      const { hits, receipts } = await tool('knolo_search', { query, imageIds: ['skills'] });
      assert.equal(hits.length, 1, 'Each question must select exactly one policy');
      assert.equal(receipts.length, 1);
      const { imageId, objectId, stateRoot, excerpt } = hits[0];
      const { content } = await tool('knolo_get', { imageId, objectId, stateRoot });
      assert.equal(content, excerpt, 'Policy must fit in a single complete result');
      assert(content.includes(pack.source + '/' + profile + '/SKILL.md'));
      const bundle = join(output, profile + '.json');
      run('cli', 'receipt', 'export', receipts[0].receiptId, '--config', config,
          '--redact', '--out', bundle);
    }
  } finally {
    child.stdin.end();
    const timeout = setTimeout(() => child.kill(), 2_000);
    try { await closed; } finally { clearTimeout(timeout); }
  }
}

const { pack, path } = packArgs(process.argv.slice(2));
const out = path ? resolve(path) : mkdtempSync(join(root, 'run-'));
if (path) mkdirSync(out);
await isolated(async ({ home, options, run }) => {
  const settings = join(home, 'box.json');
  const sources = join(root, pack.source);
  const empty = join(home, 'empty');
  mkdirSync(empty);
  const skillRoots = [realpathSync.native(sources), realpathSync.native(empty)];
  run('box', 'init', '--config', settings, '--skills', sources,
      '--managed-skills', empty, '--agent', 'proofship');
  const { scopes, output } = read(settings);
  for (const [key, scope] of Object.entries(scopes)) {
    assert.deepEqual(scope.roots, key === 'skills' ? skillRoots : []);
  }
  run('box', 'build', '--config', settings);
  const config = join(output, 'knolo-mcp.json');
  const { mounts } = read(config);
  assert.equal(mounts.length, 1);
  const { path, sha256, stateRoot } = mounts[0];
  copyFileSync(path, join(out, 'rules.v5'));
  save(join(out, 'pin.json'), { sha256, stateRoot });
  await queryProfiles(config, out, options, run, pack);
});
const report = await verifyProof(out, pack);
save(join(out, 'verification.json'), report);
console.log('Rebuilt the pinned image and verified ' + pack.profiles.join(' and ') + ' in ' + out);
