import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { openKnowledgeImageV5, verifyKnoloReceiptBundleV1 } from '@knolo/core';
import { loadPolicy } from './index.mjs';
import { isolated, read, root } from './local.mjs';
import { loadRuntimePolicy } from './runtime-policy.mjs';
import { runtimePack, verifyProof } from './verify.mjs';

const evidence = join(root, 'proof');
const pack = readFileSync(join(evidence, 'rules.v5'));
const mounted = openKnowledgeImageV5(pack);

for (const [profile, expected] of [['preview', ['source']], ['release', ['source', 'artifact']]]) {
  test(profile + ' loads the exact authored rule from a verified image object', async () => {
    const policy = await loadPolicy(profile);
    assert.deepEqual(policy.required, expected);
    const source = readFileSync(join(root, 'rules', profile, 'SKILL.md'), 'utf8');
    const result = mounted.getObject(policy.objectId);
    assert.equal(Buffer.from(result.bytes).toString().split('\n\n').slice(1).join('\n\n'),
      source.replaceAll('\r\n', '\n').trim());
  });
}

test('official CLI replays and cites both committed bundles', async () => {
  assert.deepEqual(await verifyProof(evidence), read(join(evidence, 'verification.json')));
});

test('unsupported profiles cannot address other files', async () => {
  await assert.rejects(loadPolicy('../release'), /Unknown ProofShip/);
});

function inCopy(fn, source = evidence, profile = 'release') {
  return isolated(({ home }) => {
    const dir = join(home, 'sample');
    cpSync(source, dir, { recursive: true });
    return fn(dir, join(dir, profile + '.json'));
  });
}

test('a verified preview receipt cannot satisfy the release channel', () => inCopy(async (dir, file) => {
  const wrong = read(join(dir, 'preview.json'));
  assert(verifyKnoloReceiptBundleV1(wrong, pack).ok);
  writeFileSync(file, JSON.stringify(wrong));
  await assert.rejects(loadPolicy('release', dir), /different policy profile/);
}));

test('truncated retrieval cannot stand for a complete rule', () => inCopy(async (dir, file) => {
  const data = read(file);
  data.receipt.returned[0].end = 40;
  writeFileSync(file, JSON.stringify(data));
  await assert.rejects(loadPolicy('release', dir), /Incomplete policy retrieval/);
}));

test('missing receipt cannot fall back to the report or a less strict channel', () =>
  inCopy(async (dir, file) => {
    unlinkSync(file);
    await assert.rejects(loadPolicy('release', dir), { code: 'ENOENT' });
  }));

test('a different image cannot pass under the trusted pin', () => inCopy(async dir => {
  writeFileSync(join(dir, 'rules.v5'), Buffer.from('wrong image'));
  await assert.rejects(loadPolicy('release', dir), /trusted pin/);
}));

test('an alternate pin is rejected independently of the offered proof directory', () =>
  inCopy(async dir => {
    writeFileSync(join(dir, 'pin.json'), '{}');
    await assert.rejects(loadPolicy('preview', dir), /Untrusted policy pin/);
  }));

test('a stale derived report cannot downgrade the policy', () => inCopy(async dir => {
  writeFileSync(join(dir, 'verification.json'), '{"required":["source"]}');
  assert.deepEqual((await loadPolicy('release', dir)).required, ['source', 'artifact']);
}));

const runtimeDir = join(root, 'runtime-proof');
const runtimeImage = readFileSync(join(runtimeDir, 'rules.v5'));
const runtimeCopy = fn => inCopy(fn, runtimeDir, 'publish');

for (const [profile, minExpected, runs] of [['smoke', 0, 1], ['publish', 1, 2]]) {
  test(profile + ' returns the complete authored runtime policy with its evidence', async () => {
    const policy = await loadRuntimePolicy(profile, runtimeDir);
    const { receipt } = read(join(runtimeDir, profile + '.json'));
    const source = readFileSync(join(root, 'runtime-rules', profile, 'SKILL.md'), 'utf8')
      .replaceAll('\r\n', '\n').trim();
    const chunk = openKnowledgeImageV5(runtimeImage).getObject(policy.objectId);
    assert.equal(Buffer.from(chunk.bytes).toString().split('\n\n').slice(1).join('\n\n'), source);
    const { ruleText, required } = JSON.parse(source.split('\n')[3]);
    assert.deepEqual(policy, {
      profile, query: profile + ' candidate', receiptId: receipt.receiptId,
      ...read(join(runtimeDir, 'pin.json')), objectId: receipt.returned[0].objectId,
      ruleText, minCalls: 1, minExpected, runs, perEntry: profile === 'publish', required,
    });
    assert.deepEqual(required.map(item => item.id), profile === 'smoke' ? [] :
      ['keep-line', 'strip-block', 'blank-line', 'keep-text', 'indent-depth']);
  });
}

test('official CLI replays and cites the committed runtime receipts', async () => {
  assert.deepEqual(await verifyProof(runtimeDir, runtimePack), read(join(runtimeDir, 'verification.json')));
});

test('Box rebuilds the same runtime image and MCP exports fresh verified receipts', () =>
  isolated(({ home, options }) => {
    const dir = join(home, 'rebuilt');
    execFileSync(process.execPath, [join(root, 'build.mjs'), '--runtime', dir], options);
    assert.deepEqual(readFileSync(join(dir, 'rules.v5')), runtimeImage);
    const results = read(join(dir, 'verification.json'));
    for (const profile of ['smoke', 'publish']) {
      assert(results[profile].verify.ok);
      assert.notEqual(results[profile].verify.receiptId, read(join(runtimeDir, profile + '.json')).receipt.receiptId);
    }
  }));

test('runtime requires an explicit directory and an exact profile', async () => {
  await assert.rejects(loadRuntimePolicy('smoke'), /evidence directory/);
  await assert.rejects(loadRuntimePolicy('../publish', runtimeDir), /Unknown ProofShip/);
  await assert.rejects(loadRuntimePolicy('release', runtimeDir), /Unknown ProofShip/);
});

test('a valid smoke receipt cannot satisfy publish, even if its query is relabeled', () =>
  runtimeCopy(async (dir, file) => {
    const wrong = read(join(dir, 'smoke.json'));
    assert(verifyKnoloReceiptBundleV1(wrong, runtimeImage).ok);
    writeFileSync(file, JSON.stringify(wrong));
    await assert.rejects(loadRuntimePolicy('publish', dir), /different policy profile/);
    wrong.receipt.query = 'publish candidate';
    writeFileSync(file, JSON.stringify(wrong));
    await assert.rejects(loadRuntimePolicy('publish', dir), /Query plan/);
  }));

test('runtime rejects incomplete retrieval and tampered authorization', () =>
  runtimeCopy(async (dir, file) => {
    const bundle = read(file);
    bundle.receipt.returned[0].end--;
    writeFileSync(file, JSON.stringify(bundle));
    await assert.rejects(loadRuntimePolicy('publish', dir), /Incomplete policy retrieval/);
    bundle.receipt.returned[0].end++;
    bundle.receipt.authorization.decision = 'deny';
    writeFileSync(file, JSON.stringify(bundle));
    await assert.rejects(loadRuntimePolicy('publish', dir), /authorization mismatch/);
  }));

test('the runtime trust anchor checks both pin fields and the image itself', () =>
  runtimeCopy(async dir => {
    const file = join(dir, 'pin.json');
    const pin = read(file);
    for (const field of ['sha256', 'stateRoot']) {
      writeFileSync(file, JSON.stringify({ ...pin, [field]: read(join(evidence, 'pin.json'))[field] }));
      await assert.rejects(loadRuntimePolicy('publish', dir), /Untrusted policy pin/);
    }
    writeFileSync(file, JSON.stringify(pin));
    writeFileSync(join(dir, 'rules.v5'), pack);
    await assert.rejects(loadRuntimePolicy('publish', dir), /trusted pin/);
  }));

test('runtime never substitutes a stored report or a weaker policy for a missing receipt', () =>
  runtimeCopy(async (dir, file) => {
    unlinkSync(file);
    await assert.rejects(loadRuntimePolicy('publish', dir), { code: 'ENOENT' });
  }));
