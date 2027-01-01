import test from 'node:test';
import assert from 'node:assert/strict';
import { readmeChecks } from '../src/readme.mjs';

const read = (code, auto = true) => readmeChecks('@demo/pkg', [
  '~~~js', "import run from '@demo/pkg'", code, '~~~',
].join('\r\n'), { mode: 'import', typed: [], auto });

test('auto preserves the exact whitespace of a directly documented multiline result', () => {
  const code = "const text = '\\tunicorn\\n\\t\\tcake';\nrun(text);\n/*\nunicorn\n\tcake\n*/";
  assert.deepEqual(read(code), [{
    mode: 'import', export: 'default', args: ['\tunicorn\n\t\tcake'],
    source: 'README:L4', equals: 'unicorn\n\tcake', returns: 'sync',
  }]);
  assert.deepEqual(read(code, false), [{
    mode: 'import', export: 'default', args: ['\tunicorn\n\t\tcake'], source: 'README:L4',
  }]);
  const [row] = read("console.log(await run('  one  \\n    two'))\n/*\none  \n  two\n*/");
  assert.equal(row.equals, 'one  \n  two');
  assert.ok(!Object.hasOwn(row, 'returns'));
});

test('auto leaves prose, partial output, ambiguous formatting and continuations unasserted', () => {
  for (const block of [
    '/*\nExplanation\nMore details\n*/', '/*\none\n*/', '/*\none\ntwo\n*/',
    '/*\none\n  two\n*/ trailing', ' /*\none\n  two\n */', '\n/*\none\n  two\n*/',
    '/*\n  one\n    two\n*/', '/*\none\n  two\n*/\n.trim()', '/*\none\n  two',
  ]) {
    const [row] = read("run('  one\\n    two')\n" + block);
    assert.ok(!Object.hasOwn(row, 'equals'), block);
  }
  const doc = "run('  one\\n    two');\n/*\none\n  two\n*/";
  for (const prefix of ['// On the platform\n', 'run.setup = other;\n'])
    assert.ok(!Object.hasOwn(read(prefix + doc)[0], 'equals'));
  assert.deepEqual(read("let text = '  one\\n    two';\ntext = other;\nrun(text);\n/*\none\n  two\n*/"), []);
});

test('auto reads exact node assertions, preserving the invocation line and return mode', () => {
  const code = `import assert from 'node:assert/strict'
const n = 3;
assert.equal(run(n), '3');
assert.strictEqual(await run(0), false)
assert.deepStrictEqual(run(1), {items: [1, null]});`;
  const common = { mode: 'import', export: 'default' };
  assert.deepEqual(read(code), [
    { ...common, source: 'README:L5', args: [3], equals: '3', returns: 'sync' },
    { ...common, source: 'README:L6', args: [0], equals: false },
    { ...common, source: 'README:L7', args: [1], equals: {items: [1, null]}, returns: 'sync' },
  ]);
  assert.deepEqual(read(code, false), []);
  const [row] = read("const check = require('assert')\ncheck.strictEqual(run(2), null);");
  assert.equal(row.equals, null);
  const [named] = read("import {strict as check} from 'node:assert'\ncheck.deepEqual(run(2), ['two']);");
  assert.deepEqual(named.equals, ['two']);
});

test('auto skips coercion, object identity, foreign assertions, expressions and partial matches', () => {
  for (const code of [
    'assert.strictEqual(run(1), 1)', 'let assert;\nassert.strictEqual(run(1), 1)',
    "import assert from 'node:assert'\nassert.equal(run(0), false)",
    "import assert from 'other'\nassert.strictEqual(run(1), 1)",
    "const assert = require('node:assert/strict');\nassert.equal = other;\nassert.equal(run(1), 1)",
  ]) assert.deepEqual(read(code), [], code);
  for (const code of [
    'assert.strictEqual(run(1), [])', 'assert.strictEqual(run(1).length, 2)',
    'assert.strictEqual(run(1), 1 + 2)', 'assert.strictEqual(run(1), (globalThis.docRan = true))',
    'assert.strictEqual(run((globalThis.docRan = true)), 1)', 'assert.strictEqual(run(1), 1) || false',
    'assert.strictEqual(console.log(run(1)), 1)', 'assert.strictEqual(x = run(1), 1)',
  ]) assert.deepEqual(read("import assert from 'node:assert/strict'\n" + code), [], code);
  assert.equal(globalThis.docRan, undefined);
});

test('the existing arrow syntax stays literal and never interprets trailing prose', () => {
  const code = "run(1) //=> 'one'\nrun(2);\n//=> 2\nrun(3) //=> 3 or 4";
  const rows = read(code);
  assert.deepEqual(rows, read(code, false));
  assert.deepEqual(rows.map(row => row.equals), ['one', 2, undefined]);
});
