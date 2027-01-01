import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { instrument } from '../src/instrument.mjs';

function fixture(sources, manifest = {}) {
  return { manifest, files: new Map(Object.entries(sources).map(([file, text]) => [file, Buffer.from(text)])) };
}

function run(bytes) {
  const trace = [];
  const result = runInNewContext(bytes.toString(), {
    __proofshipTrace13(id, value) {
      trace.push([id, value]);
      return value;
    },
  });
  return { result, trace };
}

test('IDs are stable across archive orders, with one-based lines and normalized comparison metadata', () => {
  const input = fixture({
    'z.cjs': 'if (x !== false) y();',
    'a.js': "export default x => {\n if (3 < x?.length) return x === '' ? 1 : 2;\n return x <= -0.25 ? x : 0; }",
    'package.json': '{}',
  }, { type: 'module' });
  const before = [...input.files].map(([file, bytes]) => [file, bytes.toString()]);
  const result = instrument(input);
  assert.notEqual(result.files, input.files);
  assert.deepEqual([...input.files].map(([file, bytes]) => [file, bytes.toString()]), before);
  assert.deepEqual(result.files.get('package.json'), input.files.get('package.json'));
  assert.ok([...result.files.values()].every(Buffer.isBuffer));
  assert.deepEqual(result.sites, [
    { file: 'a.js', line: 2, op: '>', value: 3, length: true },
    { file: 'a.js', line: 2, op: '===', value: '' },
    { file: 'a.js', line: 3, op: '<=', value: -0.25 },
    { file: 'z.cjs', line: 1, op: '!==', value: false },
  ]);
  assert.deepEqual(instrument({ ...input, files: new Map([...input.files].reverse()) }), result);
});

test('ambiguous .js accepts module syntax, while explicitly CommonJS files stay unchanged on parse failure', () => {
  const code = 'export default x => x ? 1 : 0;';
  const input = fixture({ 'index.js': code, 'other.cjs': code });
  assert.deepEqual(instrument(input).sites, [{ file: 'index.js', line: 1 }]);
  assert.deepEqual(instrument({ ...input, manifest: { type: 'commonjs' } }).files, input.files);
});

test('nested conditions evaluate once, keep nonbooleans, and short-circuit', () => {
  const input = fixture({ 'x.js': `
    let hits = 0;
    function pick(x) {
      if (++hits, x && x.ok ? 7 : 0) return 'yes';
      return 'no';
    }
    pick(null) + pick({ok:true}) + hits;
  ` });
  const { files, sites } = instrument(input);
  const { result, trace } = run(files.get('x.js'));
  assert.equal(result, 'noyes2');
  assert.equal(sites.length, 3);
  assert.deepEqual(trace.map(([id, value]) => [id, typeof value === 'object' && value ? value.ok : value]),
    [[2, null], [1, null], [0, 0], [2, true], [1, true], [0, 7]]);
});

test('new, super, optional method receivers, regex, and ASI retain their behavior', () => {
  const input = fixture({ 'x.cjs': `#!/usr/bin/env node
    class A { get() { return this.x } }
    class B extends A {
      constructor() { super(); this.x = 3 }
      ok() { return super.get() === 3 ? this.x : 0 }
    }
    function f(b) { return/abc/.test(b) ? 1 : 2 }
    let result = 0
    if (new B().ok?.()) result = f('abc')
    result
  ` });
  const { files, sites } = instrument(input);
  assert.equal(sites.length, 3);
  assert.equal(run(files.get('x.cjs')).result, run(input.files.get('x.cjs')).result);
  assert.deepEqual(run(files.get('x.cjs')).trace, [[0, true], [2, 3], [1, true]]);
});

test('skip unsafe, unsupported, test and oversized sources without leaving holes in IDs', () => {
  const source = 'if (x) y();';
  const input = fixture({
    'a.js': 'if (x) y(); let globalTh\\u0069s;',
    'b.js': 'function f(globalThis){ if (x) y() }',
    'c.cjs': 'with (o) { if (x) y() }',
    'd.js': 'if (x) eval(s)',
    'e.mjs': 'if (x) {',
    'f.js': Buffer.concat([Buffer.from(source), Buffer.of(255)]),
    'g.js': source + ' '.repeat(512 * 1024),
    'examples/demo.mjs': source, 'test.js': source, 'lib/f.spec.cjs': source, 'src/__tests__/index.js': source,
    'z.mjs': 'export default x => x === 0 ? 1 : 0;',
  });
  const { files, sites } = instrument(input);
  assert.deepEqual(sites, [{ file: 'z.mjs', line: 1, op: '===', value: 0 }]);
  for (const [file, bytes] of input.files) if (file !== 'z.mjs') assert.deepEqual(files.get(file), bytes);
});

test('limits cap site count and total input bytes across files', () => {
  const many = instrument(fixture({ 'a.js': 'if(1){}\n'.repeat(520), 'b.js': 'if(2){}' }));
  assert.equal(many.sites.length, 512);
  assert.equal(run(many.files.get('a.js')).trace.length, 512);
  assert.equal(many.files.get('b.js').toString(), 'if(2){}');
  const large = 'if (1) {}'.padEnd(512 * 1024);
  const { sites } = instrument(fixture({ 'a.js': large, 'b.js': large, 'c.js': large, 'd.js': large, 'e.js': large }));
  assert.equal(sites.length, 4);
});
