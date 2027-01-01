import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createSync } from 'tar';
import { compare } from '../src/comparison.mjs';
import { generate } from '../src/generate.mjs';

const manifest = { name: 'sample', version: '1.0.0', main: 'index.js' };
const examples = Array.from({ length: 32 }, (_, i) => "tidy('r" + i + "') // 'r" + i + "'");

function draft(...calls) {
  const markdown = ['### tidy()', 'Remove surrounding blank lines.', '~~~js',
    "const tidy = require('sample')", ...calls, '~~~'].join('\n');
  const files = new Map([['README.md', Buffer.from(markdown)]]);
  return generate({ manifest, files }, 'a'.repeat(64)).checks;
}

test('an explicit answer wins over a blank-line rule on either side of the example limit', () => {
  for (const position of [32, 33]) {
    const rows = draft(...examples.slice(0, position - 1), "tidy(' ') // ' '");
    assert.deepEqual(rows.filter(c => c.args?.[0] === ' '), [
      { mode: 'require', args: [' '], source: 'README:L' + (position + 4), equals: ' ', returns: 'sync' },
    ]);
    assert.ok(rows.some(c => c.args?.[0] === '\t' && c.equals === ''));
  }
});

test('boundary calls preserve later answers and conflicting direct answers still stop generation', () => {
  const later = "tidy('Hello World') // 'hello'";
  const rows = draft(...examples, later, later);
  assert.deepEqual(rows.filter(c => c.args?.[0] === 'Hello World').map(c => c.equals), ['hello']);
  assert.throws(() => draft(...examples, later, "tidy('Hello World') // 'other'"), /Conflicting.*L37.*L38/);
});

test('an oversized answer cannot be replaced with a smaller contradictory rule', () => {
  const rows = draft("tidy(' ') // '" + 'a'.repeat(2048) + "'");
  assert.ok(!rows.some(c => c.args?.[0] === ' '));
});

test('documented decimal variants keep their own return constraints and still count as usable', () => {
  const markdown = ['~~~js', "const tidy = require('sample')", 'await tidy(0.1) // 1',
    "tidy('0.1') // 1", "tidy('1e-1') // 1", "tidy('1E-1') // 1", '~~~'].join('\n');
  const files = new Map([['README.md', Buffer.from(markdown)]]);
  const { checks } = generate({ manifest, files }, 'a'.repeat(64), true);
  const variants = checks.filter(c => typeof c.args?.[0] === 'string');
  assert.deepEqual(variants.map(c => c.source), ['README:L4', 'README:L5', 'README:L6']);
  assert.ok(variants.every(c => c.returns === 'sync' && c.equals === 1));
});

const runtimeTest = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
const load = { mode: 'require', source: 'manifest:root' };
const named = { mode: 'require', export: 'tidy', source: 'types:index.d.ts#tidy' };
const call = { ...named, args: [] };

function archive(t, body) {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-priority-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(join(cwd, 'package'));
  writeFileSync(join(cwd, 'package', 'package.json'), JSON.stringify(manifest));
  writeFileSync(join(cwd, 'package', 'index.js'), body);
  const file = join(cwd, 'sample.tgz');
  createSync({ cwd, file, gzip: true }, ['package']);
  return { file, sha: createHash('sha256').update(readFileSync(file)).digest('hex') };
}

function run(old, checks, next) {
  const suite = old.file + '.json';
  writeFileSync(suite, JSON.stringify({
    schema: 'proofship.suite.v1', package: manifest.name, baselineSha256: old.sha, checks,
  }));
  return compare({ baseline: old.file, baselineSha256: old.sha, suite, baselineOnly: !next,
    archive: next?.file ?? old.file, expected: next?.sha ?? old.sha });
}

runtimeTest('loading or checking an export cannot verify the behavior of a throwing function', async t => {
  const old = archive(t, 'exports.tidy = () => 1');
  const next = archive(t, 'exports.tidy = () => { throw Error("broken") }');
  const baseline = await run(old, [named]);
  const diff = await run(old, [load, { ...named, callable: true }], next);
  assert.deepEqual([baseline.verdict, diff.verdict], ['UNVERIFIED', 'UNVERIFIED']);
  assert.equal(baseline.baselineCheck.status, 'EXPORT_ONLY');
  assert.equal(diff.baselineCheck.status, 'EXPORT_ONLY');
  assert.match(diff.message, /call/i);
  const loaded = await run(old, [load], next);
  assert.equal(loaded.baselineCheck.status, 'LOAD_ONLY');
  assert.equal(loaded.verdict, 'UNVERIFIED');
  assert.equal((await run(old, [call], next)).verdict, 'FAILED');
});

runtimeTest('a removed export still fails and a stable call needs no literal expectation', async t => {
  const old = archive(t, 'exports.tidy = () => 1');
  const missing = await run(old, [named], archive(t, 'exports.other = 1'));
  assert.equal(missing.verdict, 'FAILED');
  assert.equal(missing.cases[0].outcome, 'REGRESSION');
  assert.equal(missing.cases[0].after.code, 'MISSING_EXPORT');
  assert.equal((await run(old, [call])).verdict, 'READY');
  assert.equal((await run(old, [call], old)).verdict, 'UNCHANGED');
});
