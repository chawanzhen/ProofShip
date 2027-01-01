import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceChecks } from '../src/references.mjs';
import { readmeChecks } from '../src/readme.mjs';

const object = 'Returns `true` if the value is an object and not an array or `null`.';
const clamp = 'Clamp a value between two other values.';
const identifier = 'Convert a string of words to a JavaScript identifier';
const count = 'Word count in respect of CJK characters.';
const direct = { mode: 'require', arity: 1 };
const triple = { ...direct, arity: 3 };
const source = 'README:L6';
function illustrated(text, ...calls) {
  const markdown = ['# Demo', text, '## Usage', '~~~js', "const f = require('demo');", ...calls, '~~~'].join('\n');
  return referenceChecks(markdown, [direct], readmeChecks('demo', markdown));
}

test('one exact description targets a single callable per loader without using names for semantics', () => {
  const markdown = '# Demo\n[![Build][image]][link]\n> ' + object + '\n## Usage';
  const named = { mode: 'import', export: 'convert', arity: 1 };
  const rows = referenceChecks(markdown, [direct, named], [{ mode: 'require', source: 'explore:edge', args: [0, 1] }]);
  assert.equal(rows.length, 24);
  for (const row of rows) {
    assert.equal(row.source, 'oracle:reference:object');
    assert.equal(row.export, row.mode === 'import' ? 'convert' : undefined);
    assert.equal(row.equals, Object.prototype.toString.call(row.args[0]) === '[object Object]');
  }
  for (const surface of [[], [triple], [direct, { ...direct, export: 'other' }]])
    assert.deepEqual(referenceChecks(markdown, surface, []), []);
});

test('only introductory prose can establish an unqualified claim', () => {
  for (const invalid of ['# ' + object, '## Related\n' + object, '# Usage\n' + object, '    ' + object,
    '~~~\n' + object + '\n~~~', '<!--\n' + object + '\n-->', object + '\n~~~js', 'Usually ' + object,
    object + ' Except empty objects.', object + '\nOnly for arrays.', object + '\n' + count,
    object + '\n## API\nReturns false if given an empty object.'])
    assert.deepEqual(referenceChecks(invalid, [direct], []), []);
});

test('clamp needs conventional argument order and checks the interior and both sides', () => {
  const doc = clamp + " It's very simple.\n## API\n### `adjust(value, a, b)` ###\nReturns `value` if between `a` and `b`.";
  const rows = referenceChecks(doc, [triple], []);
  assert.ok(rows.some(({ args: [x, lo], equals }) => x < lo && equals === lo));
  assert.ok(rows.some(({ args: [x, , hi], equals }) => x > hi && equals === hi));
  assert.ok(rows.some(({ args: [x, lo, hi], equals }) => lo < x && x < hi && equals === x));
  assert.deepEqual(referenceChecks(clamp, [triple], []), []);
  assert.deepEqual(referenceChecks(doc.replace('value, a, b', 'a, value, b'), [triple], []), []);
  const call = { mode: 'require', args: [7, 2, 6], source, equals: 6 };
  assert.ok(referenceChecks(clamp, [triple], [call]).length);
  assert.deepEqual(referenceChecks(clamp, [{ mode: 'import', export: 'default', arity: 3 }], [call]), []);
  assert.deepEqual(referenceChecks(doc, [triple], [{ ...call, equals: 7 }]), []);
});

test('identifier substitutions require a PascalCase example and retain its shape', () => {
  const rows = illustrated(identifier, "f('good morning') // 'GoodMorning'");
  assert.ok(rows.length >= 2);
  for (const { args: [s], equals } of rows) {
    assert.match(s, /^[a-z]+ [a-z]+$/);
    assert.equal(equals, s.replace(/(^| )\w/g, match => match.trim().toUpperCase()));
  }
  for (const call of ["f('one') // 'One'", "f('good morning') // 'goodMorning'", "f('good morning')"])
    assert.deepEqual(illustrated(identifier, call), []);
});

test('a mixed word count supports only predictions for ASCII words', () => {
  const rows = illustrated(count, "f('sun and 月亮') // 4");
  assert.ok(rows.length >= 2);
  for (const { args: [s], equals } of rows) {
    assert.match(s, /^[a-z]+( [a-z]+)*$/);
    assert.equal(equals, s.split(' ').length);
  }
  assert.deepEqual(illustrated(count, "f('sun and 月亮') // 3"), []);
  assert.deepEqual(illustrated(count, "f('月亮') // 2"), []);
  assert.deepEqual(illustrated(count, "f('red sky') // 2", "f('a b') // 3"), []);
});

test('numeric grouping needs two matching integer examples and an explicit description', () => {
  const cases = ['Formats numbers with thousands separators.', '## Usage', 'group(1234) // => 1,234', 'group(5678) // => 5,678'];
  const examples = [1234, 5678].map((n, i) => ({ mode: 'require', args: [n], source: 'README:L' + (3 + i) }));
  const run = lines => referenceChecks(lines.join('\n'), [direct], examples);
  assert.ok(run(cases).some(c => c.args[0] === 1000000 && c.equals === '1,000,000'));
  assert.deepEqual(run(cases.slice(0, 3)), []);
  assert.deepEqual(run(cases.with(3, 'group(5678) // => 5,679')), []);
  assert.deepEqual(run(cases.with(0, 'Formats numbers.')), []);
});

test('wrappers, other targets and snapshots cannot establish a documented witness', () => {
  const example = { mode: 'require', source, args: ['red blue'], equals: 'RedBlue' };
  for (const extra of [{ receiver: 'module' }, { setup: {} }, { project: 'version' }, { source: 'observed:' + source },
    { source: 'conditional:' + source }, { aliases: [[1, 0]] }, { inverse: 'other' }, { export: 'other' }])
    assert.deepEqual(referenceChecks(identifier, [direct], [{ ...example, ...extra }]), []);
});
