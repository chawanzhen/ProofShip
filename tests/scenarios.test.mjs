import test from 'node:test';
import assert from 'node:assert/strict';
import { scenarios } from '../src/scenarios.mjs';

function inspect(code, path = 'test/spec.js', manifest = {}) {
  const files = new Map([[path, Buffer.from(code)], ['index.js', Buffer.alloc(0)], ['lib/main.js', Buffer.alloc(0)]]);
  return scenarios({ manifest: { name: '@demo/pkg', ...manifest }, files }, [
    { mode: 'require' }, { mode: 'import', export: 'default' },
    ...['require', 'import'].flatMap(mode => ['decode', 'setKey'].map(key => ({ mode, export: key }))),
  ]);
}

test('literal calls, nested tests and strict Node assertions with provenance', () => {
  assert.deepEqual(inspect([
    "const fn = require('..'), assert = require('node:assert');",
    "console.log(fn(0)); // => 12",
    "describe('group', () => it('case', function() {",
    "assert.deepStrictEqual(fn('ok', {size: -2}), [false, null]);",
    "}));",
    "assert.strictEqual(fn(0), false);",
    "fn.decode('X');",
    "fn.setKey('unsafe'); fn.missing('no');",
  ].join('\n')), [
    { mode: 'require', args: ['ok', { size: -2 }], equals: [false, null], source: 'usage:test/spec.js:4' },
    { mode: 'require', args: [0], equals: false, source: 'usage:test/spec.js:6' },
    { mode: 'require', export: 'decode', receiver: 'module', args: ['X'], source: 'usage:test/spec.js:7' },
  ]);
});

test('ESM defaults, named and namespace bindings, strict helpers and correct root entry', () => {
  const code = [
    "import fn, { decode } from '../lib/main.js';",
    "import * as api from '@demo/pkg';",
    "import { test } from 'node:test';",
    "import { strictEqual } from 'node:assert';",
    "test('A', () => strictEqual(fn(4), null));",
    "api.decode(6); decode(5);",
  ].join('\n');
  assert.deepEqual(inspect(code, 'unit/a.mjs', { main: './lib/main.js' }), [
    { mode: 'import', export: 'default', args: [4], equals: null, source: 'usage:unit/a.mjs:5' },
    { mode: 'import', export: 'decode', receiver: 'module', args: [6], source: 'usage:unit/a.mjs:6' },
    { mode: 'import', export: 'decode', args: [5], source: 'usage:unit/a.mjs:6' },
  ]);
  assert.deepEqual(inspect("const {decode} = require('../lib/main'); decode(2)", 'examples/a.cjs',
    { exports: { '.': { require: './lib/main.js', import: './index.js' } } }),
  [{ mode: 'require', export: 'decode', args: [2], source: 'usage:examples/a.cjs:1' }]);
});

test('wrong file, source, entry, disabled test, mutable, aliased and shadowed bindings are ignored', () => {
  const decl = "const fn = require('@demo/pkg'); ";
  for (const code of [
    "const fn = require('./index.js'); fn(1)", "const fn = require('../../index.js'); fn(1)",
    "const fn = require('@demo/pkg/sub'); fn(1)", "const fn = require(other); fn(1)",
    "const require = getLoader(); " + decl + 'fn(1)',
    decl + 'test.skip("x", () => fn(1)); if(false) fn(2); function dead(){fn(3)}',
    decl + 'test("x", t => { t.skip(); fn(1) }); it("x", function(){this.skip(); fn(2)})',
    decl + 'test("x", (fn) => fn(1))', decl + 'it("x", () => {const fn = other; fn(2)})',
    decl + 'const alias = fn; alias(1)', decl + 'fn.decode = other; fn.decode(1)',
    "var fn = require('..'); fn = other; fn(1)", decl + 'fn(a, a); fn(...args); fn?.(1)',
    decl + 'fn(-0); fn(1e999); fn(9007199254740992); fn(1n); fn(/x/); fn([,]);',
    decl + 'fn({__proto__:1}); fn({constructor:1}); fn({[x]:2}); fn({a:0,a:1}); fn({get x(){}})',
    decl + 'fn(1); !?!',
  ]) assert.deepEqual(inspect(code), [], code);
  assert.deepEqual(inspect(decl + 'fn(1)', 'src/main.js'), []);
  assert.deepEqual(inspect(decl + 'fn(1)', 'test/fixtures/bad.js'), []);
  assert.deepEqual(inspect("const fn=require('../index.js');fn(1)", 'spec/a.js', { main: 'lib/main.js' }), []);
});

test('async callbacks retain literal values and ignore assertion messages', () => {
  assert.deepEqual(inspect([
    "import test from 'node:test'; import assert from 'node:assert/strict';",
    "import fn from '@demo/pkg';",
    "test('ok', async () => assert.strictEqual(await fn(7), 8, 'example'));",
  ].join('\n'), 'examples/async.mjs'), [
    { mode: 'import', export: 'default', args: [7], equals: 8, source: 'usage:examples/async.mjs:3' },
  ]);
});

test('only verified explicit values, with a hard limit and assertion priority', () => {
  const code = "const fn = require('@demo/pkg'); const assert = require('assert');\n" +
    "assert.equal(fn(1), '1'); assert.strictEqual(fn(2), {}); fn(3); // => 20\n" +
    Array.from({ length: 40 }, (_, i) => 'fn(' + (i + 4) + ');').join('\n') +
    "\nassert.strictEqual(fn(44), 99);";
  const rows = inspect(code, 'number.test.js');
  assert.equal(rows.length, 32);
  assert.deepEqual(rows.filter(r => 'equals' in r), [
    { mode: 'require', args: [44], equals: 99, source: 'usage:number.test.js:43' },
  ]);
});

test('external samples must import the exact package even when a relative path would resolve', () => {
  const files = new Map([
    ['index.js', Buffer.alloc(0)],
    ['scripts/try.cjs', Buffer.from("const local = require('..'); local(1); const real = require('demo'); real(2)")],
    ['consumer.js', Buffer.from("import fn from './index.js'; fn(3)")],
  ]);
  assert.deepEqual(scenarios({ manifest: { name: 'demo' }, external: true, files },
    [{ mode: 'require' }, { mode: 'import', export: 'default' }]),
  [{ mode: 'require', args: [2], source: 'usage:scripts/try.cjs:1' }]);
});

test('malformed entries and unsafe assertions cannot create evidence', () => {
  assert.deepEqual(inspect("const f = require('..'); f(1)", 'test/a.js', { main: {} }), []);
  for (const source of [
    "const assert = require('third-party'); assert.strictEqual(fn(3), 3)",
    "const assert = require('node:assert'); assert.strictEqual = other; assert.strictEqual(fn(3), 3)",
    "const assert = require('assert'); const alias = assert; alias.strictEqual = other; assert.strictEqual(fn(3), 3)",
    "const assert = require('assert'); it('x', assert => assert.strictEqual(fn(3), 3))",
    "const assert = require('assert'); assert.strictEqual(fn(3), dynamic())",
    "const assert = require('assert'); assert.strictEqual(fn(3), -0)",
    "const assert = require('assert'); test('x', { skip: true }, () => assert.strictEqual(fn(3), 3))",
  ]) assert.ok(inspect("const fn = require('..'); " + source).every(r => !('equals' in r)), source);
});

test('conflicting assertions, rewritten builtins and incompatible loaders cannot supply answers', () => {
  const start = "const f=require('..'), a=require('assert/strict'); ";
  const call = "a.equal(f(5), 7);";
  assert.equal(inspect(start + call)[0].equals, 7);
  assert.deepEqual(inspect(start + call + "a.equal(f(5),8);" + call), []);
  assert.deepEqual(inspect(start + call, 'test/a.mjs'), []);
  assert.deepEqual(inspect(start + "require('assert/strict').equal=fake;" + call), []);
  assert.deepEqual(inspect(start + "eval('a.equal=fake');" + call), []);
  assert.equal(inspect("test('A',()=>{" + start + "return " + call + "})")[0].equals, 7);
});

test('framework assertions bind only the local callback parameter, with weaker tests supplying inputs', () => {
  const start = "const f = require('..'), run = require('tape'); ";
  const cases = inspect(start +
    "run('one', t => {t.equal(f('z'), true); t.ok(f(6)); t.end(); t.equal(f(4), 1)});" +
    "run('two', t => t.equal(f('y'), false));");
  assert.deepEqual(cases.map(c => [c.args, c.equals]), [[['z'], true], [['y'], false], [[6], undefined]]);
  assert.deepEqual(inspect(start + "run('x', t => { t.equal=mock; t.equal(f(2),1) })"), []);
  assert.deepEqual(inspect(start + "run.skip('x', t => t.equal(f(1),2))"), []);
  assert.deepEqual(inspect(start + "run('x', t => other.equal(f(1),2))"), []);
  assert.deepEqual(inspect(start.replace('tape','other')+"run('x', t => t.equal(f(1),2))"), []);
  assert.equal(inspect(start.replace('tape','ava') + "run('x', a => a.is(f(2), 9))")[0].equals, 9);
  assert.ok(!('equals' in inspect(start.replace('tape','assert')+"run.equal(f(2), '2')")[0]));
});
