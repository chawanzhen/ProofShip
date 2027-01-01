import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { zipSync } from 'fflate';
import { declarations } from '../src/declarations.mjs';
import { inspect } from '../src/inspect.mjs';

test('the same missing file named by two fields is one missing path', () => {
  const result = declarations(
    {
      main: 'dist/index.cjs',
      types: 'dist/index.d.ts',
      exports: { '.': { import: './dist/index.js', require: './dist/index.cjs' } },
      bin: { run: './bin/cli' },
    },
    new Set(['dist/index.js']),
  );
  assert.deepEqual(result.targets, [
    { path: 'bin/cli', fields: ['bin[run]'] },
    { path: 'dist/index.cjs', fields: ['exports[.][require]', 'main'] },
    { path: 'dist/index.d.ts', fields: ['types'] },
    { path: 'dist/index.js', fields: ['exports[.][import]'] },
  ]);
  assert.deepEqual(result.skipped, []);
});

test('no guess for wildcard, alternatives, implicit main, blocked or ambiguous paths', () => {
  const { targets, skipped } = declarations(
    {
      main: 'lib',
      bin: '../bin',
      exports: { './wild/*': './src/*.js', './try': ['./a', './b'], './private': null },
    },
    new Set(['lib/index.js']),
  );
  assert.deepEqual(targets, []);
  assert.deepEqual(skipped, ['bin', 'exports[./try]', 'exports[./wild/*]', 'main']);
  for (const value of [{}, './a|b.js', './a/../b', { 1: './a' }, { node: { '.': './a' } }]) {
    const result = declarations({ exports: value }, new Set());
    assert.equal(result.targets.length, 0);
    assert.equal(result.skipped.length, 1);
  }
});

test('a scoped condition such as @zod/source can name a literal export', () => {
  const result = declarations({ exports: { '.': { '@zod/source': './src/index.ts' } } }, new Set());
  assert.deepEqual(result, {
    targets: [{ path: 'src/index.ts', fields: ['exports[.][@zod/source]'] }],
    skipped: [],
  });
});

test('a wheel is a ZIP for inspection, including an intentionally empty marker', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'inspect '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'library.whl');
  await writeFile(file, zipSync({ 'lib/py.typed': new Uint8Array() }));
  assert.equal((await inspect(file)).verdict, 'UNVERIFIED');
  const result = await inspect(file, { required: ['lib/py.typed', 'lib/py.typed'] });
  assert.equal(result.verdict, 'PRESENT');
  assert.equal(result.targets.length, 1);
  assert.equal((await inspect(file, { required: ['lib/PY.typed'] })).verdict, 'MISSING');
  await assert.rejects(inspect(file, { required: ['../x'] }));
  await assert.rejects(inspect(file, { format: 'bad' }));
});
