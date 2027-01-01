import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createSync } from 'tar';
import { downstream } from '../src/consumers.mjs';
import { evidenceGaps } from '../src/requirements.mjs';

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ps-client-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(join(cwd, 'package'));
  const list = join(cwd, 'sources.json');
  const read = pins => {
    writeFileSync(list, JSON.stringify(pins));
    return downstream(list, { name: 'distance', version: '1.3.0' },
      [{ mode: 'require' }, { mode: 'import', export: 'feet' }, { mode: 'require', export: 'feet' }]);
  };
  function pack(name, range, source) {
    const file = name + '.tgz', dest = join(cwd, file);
    const manifest = { name, version: '2.0.0', main: 'index.js', dependencies: { distance: range } };
    writeFileSync(join(cwd, 'package/package.json'), JSON.stringify(manifest));
    writeFileSync(join(cwd, 'package/index.js'), source);
    createSync({ cwd, file: dest, gzip: true }, ['package']);
    return { file, sha256: createHash('sha256').update(readFileSync(dest)).digest('hex') };
  }
  return { read, pack, cwd };
}

test('offline discovery filters incompatible, unrelated and corrupt archives before tracing wrappers', async t => {
  const { pack, cwd } = fixture(t);
  const { sha256 } = pack('meters', '^1', "const f=require('distance');function a(n){return f(n)}const b=x=>a(x);b(17);");
  pack('old', '^2', "const f=require('distance'); f(32)");
  pack('other', undefined, "const f=require('distance'); f(41)");
  writeFileSync(join(cwd, 'broken.tgz'), 'invalid');
  const target = { name: 'distance', version: '1.2.0' };
  const rows = await downstream(undefined, target, [{ mode: 'require' }], cwd);
  assert.deepEqual(rows.discovery, { scanned: 4, invalid: 1, compatible: 1 });
  assert.deepEqual(rows.calls, [{ mode: 'require', args: [17], source: 'downstream:' + sha256 + ':flow2:index.js:1' }]);
  await assert.rejects(downstream('pins.json', target, [], cwd), /Choose/);
});

test('downstream candidates are versioned literal data even when consumers supply answers', async t => {
  const { read, pack } = fixture(t);
  const a = pack('walks', '^1.0.0', [
    "const measure = require('distance'), assert = require('assert');",
    "assert.strictEqual(measure(4), 81);",
    "function f(x){return [measure(9),measure(x)]}",
    "throw Error('consumer must never run');",
  ].join('\n'));
  const b = pack('travel', '1.x', "import {feet as ft} from 'distance'; export function f(){return ft(3)}");
  const c = pack('past', '~1.2.0', "const f = require('distance');f(98);");
  const r = await read([a, b, c]);
  assert.deepEqual(r.calls.map(row => row.args[0]), [4, 3, 9]);
  assert.equal(r.calls[1].export, 'feet');
  assert.equal(r.sources[2].compatible, false);
  assert.ok(r.calls.every(row => !Object.hasOwn(row, 'equals')));
  assert.equal(r.calls[0].source, 'downstream:' + a.sha256 + ':index.js:2');
});

test('pin mismatch, path escape, missing dependency, self and duplicates are rejected', async t => {
  const { read, pack } = fixture(t);
  const pin = pack('walks', '*', "const f = require('distance');f(98)");
  for (const pins of [[], [pin, pin], [{ ...pin, file: '../walks.tgz' }], [{ ...pin, sha256: 'f'.repeat(64) }],
    [pack('unknown', undefined, '')], [pack('distance', '^1', '')]]) await assert.rejects(read(pins));
});

test('aliases and nested scopes cannot substitute a different downstream binding', async t => {
  const { read, pack } = fixture(t);
  const a = pack('walks', '*', "const f=require('distance');function foo(f){return f(2)}");
  const b = pack('hikes', '*', "const {feet: ft}=require('distance');function example(){return ft(2)}");
  const c = pack('short', '*', "const f=require('distance').feet;f(3);");
  const d = pack('bad', '*', "const f=require('distance/other');f(4);");
  const { calls } = await read([a, b, c, d]);
  assert.deepEqual(calls.map(c => [c.export, ...c.args]), [['feet', 2], ['feet', 3]]);
});

test('third party test runner semantics cannot independently authorize publishing', () => {
  const rows = [1,2].map(n => ({ mode: 'require', args: [n], equals: n, source: 'usage:runner:tape:test.js:' + n }));
  assert.deepEqual(evidenceGaps(rows, ['require:<module>'], 'proofship.suite.v4'), ['corroboration:require:<module>']);
  rows.push({ mode: 'require', args: [3], equals: 3, source: 'oracle:math:grouping' });
  assert.deepEqual(evidenceGaps(rows, ['require:<module>'], 'proofship.suite.v4'), ['corroboration:require:<module>']);
  rows[0].source = 'README:L3';
  assert.deepEqual(evidenceGaps(rows, ['require:<module>'], 'proofship.suite.v4'), []);
});
