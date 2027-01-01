import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { literal } from '../src/scenarios.mjs';
import { traceUsage } from '../src/trace-usage.mjs';

function trace(code, binding = { mode: 'import', key: 'default' }) {
  const tree = parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  return traceUsage(tree, new Map([['pkg', binding], ['other', { assert: true }]]), literal);
}

test('propagates lexical constants and parameters through nested wrappers', () => {
  const code = [
    "import pkg from 'demo'; const flag = false;",
    'function outer(x) {',
    '  const inner = y => pkg(y, flag, -2);',
    '  const copy = x; return inner(copy);',
    '}',
    "const value = { tags: ['ok', null] };",
    'outer(value); outer("next");',
  ].join('\n');
  assert.deepEqual(trace(code), [
    { mode: 'import', export: 'default', args: [{ tags: ['ok', null] }, false, -2], line: 3, depth: 2 },
    { mode: 'import', export: 'default', args: ['next', false, -2], line: 3, depth: 2 },
  ]);
});

test('resolves aliases, namespace and CJS receivers without inferring results', () => {
  assert.deepEqual(trace("const pkg = require('demo'); const v = 4; pkg.run(v)", { mode: 'require' }),
    [{ mode: 'require', export: 'run', receiver: 'module', args: [4], line: 1, depth: 0 }]);
  assert.deepEqual(trace("import {run as pkg} from 'demo'; use(2); function use(v) {return pkg(v)}",
    { mode: 'import', key: 'run' }),
    [{ mode: 'import', export: 'run', args: [2], line: 1, depth: 1 }]);
  assert.deepEqual(trace("import * as pkg from 'demo'; const f = v => pkg.run(v); f(true)",
    { mode: 'import', key: '*' }),
    [{ mode: 'import', export: 'run', receiver: 'module', args: [true], line: 1, depth: 1 }]);
});

test('rejects shadowed, mutated, dynamic, cyclic and unsupported paths', () => {
  for (const code of [
    'function f(pkg){pkg(1)} f(2)',
    "pkg(2); const {run:pkg} = require('demo')",
    'const f = v => pkg(v); f([1,,2])',
    'const f = v => pkg(v); f({get key(){throw Error()}})',
    'const f = x => { pkg(x); const pkg = other }; f(2)',
    'const y = 1; function f(){pkg(y); const y = 2} f()',
    'const f = x => pkg(y); const g = y => f(2); g(1)',
    'function f(v){ v++; pkg(v) } f(2)',
    'const v = {}; const w = v; w.a = 2; pkg(v)',
    'const v = []; v.push(1); pkg(v)',
    'const v = {}; other(v); pkg(v)',
    'const v = {}; function f(x){x.a = 1} f(v); pkg(v)',
    'const f = x => pkg(x); f = other; f(2)',
    'function f(x){return g(x)} function g(x){return f(x)} f(3)',
    'for(;;) pkg(1)',
    'function f(v){if (v) pkg(v)} f(true)',
    'const f = v => pkg(v); f(unknown)',
    'const f = v => pkg(v); f(...[1])',
    'const f = v => pkg(v); f({__proto__: null})',
    'const f = v => pkg(v); f(1n)',
    'const f = v => pkg(v); f(/x/)',
    'const f = v => pkg(v); f(-0)',
    'const f = v => pkg(v); f(1/2)',
    'const f = v => pkg(v); f?.(1)',
    'const f = v => v; pkg(f(1))',
    'const f = v => pkg(v); other(2)',
    'const f = v => pkg(v); unknown(f(2))',
  ]) assert.deepEqual(trace(code), [], code);
});

test('caps rows and stops reusing objects after an external call', () => {
  assert.equal(trace('const f = x => pkg(x);' + 'f(1);'.repeat(200)).length, 32);
  assert.equal(trace('const x = []; const y = x; pkg(x); pkg(y)').length, 1);
});

test('retains only the inner package call in a larger expression', () => {
  for (const expr of ['console.log(f(1))', 'export default f(1)', 'pkg(f(1))']) {
    assert.deepEqual(trace('const f = x => pkg(x); ' + expr), [
      { mode: 'import', export: 'default', args: [1], line: 1, depth: 1 },
    ]);
  }
});
