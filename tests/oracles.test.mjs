import test from 'node:test';
import assert from 'node:assert/strict';
import { readmeChecks } from '../src/readme.mjs';
import { oracles } from '../src/oracles.mjs';

function fromReadme(description, ...lines) {
  const markdown = ['# Utilities', description, '## Usage', '~~~js', ...lines, '~~~'].join('\n');
  return oracles({ markdown, examples: readmeChecks('pkg', markdown) });
}

function expect(checks, args, value) {
  const row = checks.find(c => JSON.stringify(c.args) === JSON.stringify(args));
  assert.ok(row, 'Missing ' + JSON.stringify(args));
  assert.equal(row.equals, value);
}

test('builtin descriptions, character boundaries and qualifiers require agreement', () => {
  const load = "const probe = require('pkg');";
  const bool = ['probe([0]) // true', 'probe({}) // false'];
  expect(fromReadme('A polyfill for Array.isArray.', load, ...bool), [true], false);
  assert.deepEqual(fromReadme('Similar to Array.isArray.', load, ...bool), []);
  const chars = ["probe('Z') // true", "probe('π') // false"];
  expect(fromReadme('Checks whether a char is ASCII alphabetic.', load, ...chars), ['['], false);
  assert.deepEqual(fromReadme('Checks whether a char is ASCII alphabetic.\nExcept capitals.', load, ...chars), []);
  const ws = ["probe(' ') // true", "probe('_') // false"];
  const prose = 'Checks whether a character is whitespace: \x60\\s\x60';
  expect(fromReadme(prose, load, ...ws), ['\u2029'], true);
  assert.deepEqual(fromReadme(prose.replace('\\s', '\\S'), load, ...ws), []);
});

test('longest run uses contiguous matches and rejects a competing frequency example', () => {
  const api = ['Find the longest run of a character.', "const f = require('pkg');"];
  expect(fromReadme(...api, "f('..x..','.') // 2"), ['aabaa','a'], 2);
  assert.deepEqual(fromReadme(...api, "f('..x..','.') // 4"), []);
});

test('grouping and word boundaries need a discriminating example and an explicit description', () => {
  const load = "const f = require('pkg');";
  const groups = 'Format numbers with commas.';
  assert.deepEqual(fromReadme(groups, load, "f(1) // '1'"), []);
  expect(fromReadme(groups, load, "f(4567) // '4,567'"), [1000000], '1,000,000');
  const camel = 'Convert a string to camel case.';
  assert.deepEqual(fromReadme(camel, load, "f('red') // 'red'"), []);
  assert.deepEqual(fromReadme(camel, load, "f('red fox') // 'RedFox'"), []);
  expect(fromReadme(camel, load, "f('red fox') // 'redFox'"), ['a b c'], 'aBC');
});

test('clamping probes cover both ends and the interior, with the documented receiver', () => {
  const rows = fromReadme('Clamp a number between two values.', "import api from 'pkg';",
    'api.limit(9, 2, 6); // => 6', 'api.limit(3, 2, 6); // => 3');
  expect(rows, [1, 2, 6], 2);
  expect(rows, [6, 2, 6], 6);
  expect(rows, [5, 2, 6], 5);
  assert.ok(rows.every(r => r.mode === 'import' && r.receiver === 'default' && r.export === 'limit'
    && /^oracle:rule:clamp:README:L\d+$/.test(r.source)));
});

test('type checks use both outcomes and distinguish arrays from plain objects', () => {
  const rows = fromReadme('Checks whether a value is an array.', "const f = require('pkg');",
    'f([1]); // true', 'f(2); // false');
  expect(rows, [[]], true);
  expect(rows, [{ length: 1 }], false);
  assert.ok(rows.every(r => r.mode === 'require' && r.export === undefined && r.receiver === undefined));
});

test('integer operations stay in range and do not infer an argument order from a no-op', () => {
  const load = "const f = require('pkg');";
  const clamp = 'Clamps a value to a range.';
  assert.deepEqual(fromReadme(clamp, load, 'f(3, 1, 5); // 3'), []);
  assert.deepEqual(fromReadme(clamp, load, 'f(2, 5, 1); // 5'), []);
  const rows = fromReadme(clamp, load, 'f(0, 1, 9007199254740991); // 1');
  assert.ok(rows.length && rows.every(r => r.args.every(Number.isSafeInteger)));
  expect(fromReadme('Multiplies two integers.', load, 'f(2, 5); // 10'), [4, 6], 24);
  expect(fromReadme('Computes the least common multiple of two integers.', load, 'f(4, 10); // 20'), [4, 6], 12);
  assert.deepEqual(fromReadme('Adds two numbers.', load, 'f(2.5, 3); // 5.5'), []);
  assert.deepEqual(fromReadme('Adds two numbers.\nOnly single digits are supported.', load, 'f(2, 3); // 5'), []);
});

test('parity checks use witnessed booleans and reject conflicting calls', () => {
  const args = ['Returns true if the given number is odd.', "const f = require('pkg');",
    'f(5); // true', 'f(4); // false'];
  expect(fromReadme(...args), [101], true);
  expect(fromReadme(...args), [18], false);
  assert.deepEqual(fromReadme(...args, 'f(7); // false'), []);
});

test('character classification checks ASCII boundaries without multi-character guesses', () => {
  const rows = fromReadme('Check if a character is hexadecimal (0-9, A-F, a-f).',
    "import check from 'pkg';", "check('2'); // true", "check('z'); // false");
  for (const [char, value] of [['F', true], ['f', true], ['G', false], ['/', false], ['9', true]])
    expect(rows, [char], value);
  assert.ok(rows.every(r => /^[ -~]$/.test(r.args[0])));
  assert.deepEqual(fromReadme('Check if a character is hexadecimal (lowercase only).',
    "import check from 'pkg';", "check('2'); // true", "check('z'); // false"), []);
});

test('two named operations keep independent answers and share the initial budget', () => {
  const markdown = ['# Math', '## gcd(a, b)', 'Returns the greatest common divisor of two integers.',
    '## sum(a, b)', 'Adds two numbers.', '~~~js', "import { gcd, sum } from 'pkg';",
    'gcd(6, 9); // 3', 'sum(2, 3); // 5', '~~~'].join('\n');
  const rows = oracles({ markdown, examples: readmeChecks('pkg', markdown) });
  assert.deepEqual(new Set(rows.slice(0, 2).map(r => r.export)), new Set(['sum', 'gcd']));
  expect(rows.filter(r => r.export === 'gcd'), [1071, 462], 21);
  expect(rows.filter(r => r.export === 'sum'), [1071, 462], 1533);
  assert.ok(rows.every(r => [...r.args, r.equals].every(Number.isSafeInteger)));
});

test('ASCII case conversion needs an example with an actual change', () => {
  const upper = 'Convert a string to uppercase.';
  const load = "const { convert } = require('pkg');";
  expect(fromReadme(upper, load, "convert('ok'); // 'OK'"), ['aZ'], 'AZ');
  assert.deepEqual(fromReadme(upper, load, "convert('OK'); // 'OK'"), []);
  assert.deepEqual(fromReadme(upper, load, "convert('ok'); // 'Ok'"), []);
});

test('skip non-claims, contradictory answers, ambiguous targets, and unsupported calls', () => {
  const markdown = 'Check if a value is an array.';
  const a = { mode: 'require', args: [[1]], equals: true, source: 'README:L2' };
  const b = { ...a, args: [1], equals: false, source: 'README:L3' };
  for (const text of ['', 'Does not check if a value is an array.', '~~~js\n' + markdown + '\n~~~',
    '    ' + markdown, '<!--\n' + markdown + '\n-->', '## Related\n' + markdown,
    '# Related\n' + markdown, '> ~~~js\n> ' + markdown + '\n> ~~~', '`' + markdown + '`']) {
    assert.deepEqual(oracles({ markdown: text, examples: [a, b] }), []);
  }
  for (const examples of [[a], [a, b, { ...a, args: ['bad'] }], [a, b, { ...a, export: 'other' }]]) {
    assert.deepEqual(oracles({ markdown, examples }), []);
  }
  for (const extra of [{ source: 'conditional:README:L2' }, { source: 'inferred:README:L2' },
    { source: 'observed:README:L2' }, { setup: {} }, { aliases: [[1, 0]] }, { inverse: 'decode' }]) {
    assert.deepEqual(oracles({ markdown, examples: [{ ...a, ...extra }, b] }), []);
  }
});
