import test from 'node:test';
import assert from 'node:assert/strict';
import { readmeChecks } from '../src/readme.mjs';
import { textReference } from '../src/text-reference.mjs';

const direct = { mode: 'require', arity: 1 };
const pair = { ...direct, arity: 2 };
const named = { mode: 'import', export: 'renamed', arity: 1 };
const doc = (intro, calls, heading = '## Usage') =>
  ['# Another', intro, heading, '~~~js', ...calls, '~~~'].join('\n');
const namedDoc = (intro, ...calls) => doc(intro, ["import {renamed} from 'another'", ...calls]);
const run = (md, surface = [named]) => textReference(md, surface, readmeChecks('another', md, { auto: true, typed: [], mode: 'require' }), 'another');
const fold = 'Replace multiple whitespace characters with a single space.';
const sample = "renamed('river \\t hill') // => 'river hill'";

test('fold and remove final LF stay distinct and preserve surrounding text', () => {
  const rows = run(namedDoc(fold, sample));
  assert.ok(rows.some(r => r.args[0].startsWith('  ') && r.equals.startsWith(' ')));
  for (const r of rows) {
    assert.equal(r.equals, r.args[0].replace(/\s+/g, ' '));
    assert.equal(r.source, 'oracle:text:whitespace');
  }
  const trim = run(namedDoc('Remove final line feeds from a string.', "renamed('red\\n\\n') // 'red'"));
  assert.ok(trim.some(r => r.args[0].includes('\n\n') && r.equals.includes('\n')));
  for (const r of trim) assert.equal(r.equals, r.args[0].replace(/\n+$/, ''));
});

test('dominant line ending follows only the illustrated export and excludes ties', () => {
  const md = namedDoc('> Detect the dominant newline character of a string', "renamed('a\\nb\\r\\nc\\n') // '\\n'");
  const rows = run(md, [named, { ...named, export: 'fallback' }]);
  assert.deepEqual(new Set(rows.map(r => r.equals)), new Set(['\n', '\r\n']));
  for (const r of rows) {
    assert.equal(r.export, 'renamed');
    const win = r.args[0].split('\r\n').length - 1, unix = r.args[0].split(/(?<!\r)\n/).length - 1;
    assert.notEqual(win, unix);
    assert.equal(r.equals, win > unix ? '\r\n' : '\n');
  }
});

test('only documented case separators generate conversions', () => {
  const rows = run(namedDoc('Remove any existing casing from a string.', "renamed('redFox') // 'red fox'", "renamed('red_fox') // 'red fox'"));
  assert.ok(rows.some(r => /[A-Z]/.test(r.args[0]) && r.equals.includes(' ')));
  assert.ok(rows.some(r => r.args[0].includes('_') && r.equals.includes(' ')));
  assert.ok(rows.every(r => !r.args[0].includes('-')));
});

test('plain object recursion and declared regex punctuation use a direct binding', () => {
  const binding = "const pick = require('another');";
  const deep = doc('Compare two objects for deep equality.', [binding, 'console.log(pick({a: [1]}, {a: [1]}))']);
  const rows = run(deep, [pair]);
  assert.ok(rows.some(r => r.equals && r.args[0] !== r.args[1]));
  assert.ok(rows.some(r => !r.equals));
  for (const r of rows) {
    if (r.equals) assert.deepEqual(...r.args);
    else assert.notDeepEqual(...r.args);
  }
  const intro = 'Escapes the RegExp special characters ".", "*", and "+" in a string.';
  const escaped = run(doc(intro, [binding, 'console.log(pick(input))']), [direct]);
  assert.ok(escaped.some(r => r.equals.includes('\\+')));
  for (const r of escaped) assert.equal(r.equals, r.args[0].replace(/[.*+]/g, '\\$&'));
  assert.deepEqual(run(deep, [direct]), []);
  assert.deepEqual(run(deep.replace("'another'", "'other'"), [pair]), []);
  assert.deepEqual(run(doc(intro, [binding, 'console.log(other(input))']), [direct]), []);
});

test('fuzzy matching requires discontiguous positives and multiplicity negatives', () => {
  const intro = 'Fuzzy search in JavaScript';
  const calls = ["pick('tm', 'time') // <- true", "pick('mm', 'time') // <- false"];
  const check = (lines, heading = '# pick(query, data)') => run(doc(intro, lines, heading), [pair]);
  const rows = check(calls);
  assert.ok(rows.some(r => r.equals && !r.args[1].includes(r.args[0])));
  assert.ok(rows.some(r => !r.equals));
  assert.deepEqual(check(calls.slice(0, 1)), []);
  assert.deepEqual(check(calls, '# pick(data, query)'), []);
  assert.deepEqual(check([...calls, "pick('z', 'time') // <- true"]), []);
});

test('unrelated text, qualified prose, inconsistent claims and unsuitable targets abstain', () => {
  for (const intro of ['# Related\n' + fold, '~~~~\n' + fold + '\n~~~~', 'Example\n' + fold, '    ' + fold,
    'Only for ASCII. ' + fold, fold + ' Except tabs.', '<!--\n' + fold + '\n-->'])
    assert.deepEqual(run(namedDoc(intro, sample)), []);
  const md = namedDoc(fold, sample);
  for (const surface of [[], [direct], [named, named], [{ ...named, arity: 2 }], [{ ...named, export: 'other' }]])
    assert.deepEqual(run(md, surface), []);
  assert.deepEqual(run(namedDoc(fold, sample, "renamed('a  b') // 'ab'")), []);
  assert.deepEqual(textReference(md, [named], []), []);
  for (const extra of [{ setup: {} }, { source: 'conditional:README:L5' }, { returns: 'promise' }, { project: 'x' }])
    assert.deepEqual(textReference(md, [named], [{ ...readmeChecks('another', md)[0], ...extra }]), []);
});
