import assert from 'node:assert/strict';
import test from 'node:test';
import { readmeChecks } from '../src/readme.mjs';

function checks(code, auto = true) {
  return readmeChecks('demo', ['```js', code, '```'].join('\n'), { mode: 'import', typed: [], auto });
}

test('auto reads exact labeled literals from an explicit import', () => {
  const rows = checks(`import { sum as f } from 'demo';
f(1, 2); // returns 3
f(2); // Outputs false
f(3) ///< returns -12
f(4)
// Output: 'a string'
console.log(f(5)) // Output: "quoted"
await f(6) // Output: {"items":[0,null,true]}`);
  assert.deepEqual(rows.map(row => row.equals), [3, false, -12, 'a string', 'quoted', { items: [0, null, true] }]);
  assert.ok(rows.every(row => row.export === 'sum'));
  assert.equal(rows[0].source, 'README:L3');
  assert.equal(rows[0].returns, 'sync');
  assert.equal(rows[5].returns, undefined);
});

test('direct results stay available in both modes, labels are opt-in', () => {
  for (const auto of [false, true]) {
    const rows = checks(`const f = require('demo');
f(1) // => 'string'
f(2) // 42
f(3) // returns null`, auto);
    assert.deepEqual(rows.map(row => row.equals), ['string', 42, auto ? null : undefined]);
  }
});

test('labels require one complete literal and no prose', () => {
  for (const text of ['usually returns 1', 'returns true on Linux', 'returns 1 + 2',
    'returns 3, not 2', 'outputs false || true', 'Output: hello', 'Output: "x".trim()',
    'Output: {"a":1,"a":2}', 'Output: [0, value]', 'Output: null // maybe']) {
    const [row] = checks(`import f from 'demo';\nf(1) // ${text}`);
    assert.ok(!Object.hasOwn(row, 'equals'), text);
    assert.ok(!Object.hasOwn(row, 'returns'), text);
  }
});

test('ambiguous calls cannot supply labeled results', () => {
  for (const code of ['demo(1)', 'other(1)', 'const result = f(1)', 'result = f(1)',
    'f = other;\nf(1)', 'const result =\nf(1)', 'f(1).length',
    'console.log("%s", f(1))', 'console.log(f(1), 2)',
    'const console = other;\nconsole.log(f(1))', '// on a platform\nf(1)']) {
    const rows = checks(`import f from 'demo';\n${code} // Output: 1`);
    assert.ok(rows.every(row => !Object.hasOwn(row, 'equals')), code);
  }
  const shadowed = checks("let f = require('demo');\nf &&= other;\nf(1) // returns 1");
  assert.ok(shadowed.every(row => !Object.hasOwn(row, 'equals')));
  for (const tail of ['.length', '+ 2', 'in obj', 'instanceof Number', '`text`']) {
    const [row] = checks(`import f from 'demo';\nf(1) // returns 1\n  ${tail}`);
    assert.ok(!Object.hasOwn(row, 'equals'), tail);
  }
});
