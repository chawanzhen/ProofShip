import assert from 'node:assert/strict';
import test from 'node:test';
import { inferRules } from '../src/evidence-rules.mjs';

const checks = markdown => inferRules({ name: 'new-name', markdown, mode: 'import', examples: [], typed: [] });
const comments = [
  '~~~js', "const tidy = require('new-name');", "const result = tidy('n++;');", '~~~',
  '### [tidy](index.js#L15)',
  '- `keepBars` **{Boolean}**: if `false` strip only block comments, default `true`',
  '- `keepBoxes` **{Boolean}**: if `false` strip only line comments, default `true`',
  '- `protected` **{Boolean}**: if `true` strip only line comments',
].join('\n');
const blanks = [
  '### `compact(text)`', 'Remove surrounding blank lines.', '~~~js',
  "import {compact as clean} from 'new-name';", 'clean(`', '  hello', '`);', '~~~',
  '### other(text)', 'Keep blank lines.',
].join('\r\n');

test('false switches retain the opposite kind, regardless of option spelling', () => {
  const rows = checks(comments);
  assert.ok(rows.length > 0 && rows.length <= 24);
  for (const [option, keep, strip, line] of [['keepBars', '//', '/*', 6], ['keepBoxes', '/*', '//', 7]]) {
    const group = rows.filter(r => r.args[1][option] === false);
    assert.ok(group.some(r => r.source.startsWith('rule:comment-preserve:') && r.equals === r.args[0] && r.equals.includes(keep)));
    assert.ok(group.some(r => r.source.startsWith('rule:comment-only:') && r.args[0].includes(strip) && r.equals.includes(keep) && !r.equals.includes(strip)));
    assert.ok(group.every(r => r.mode === 'require' && !r.export && r.source.endsWith('README:L' + line)));
  }
  assert.ok(rows.every(r => !('protected' in r.args[1])));
});

test('only the named export gets blank-line cases and content controls', () => {
  const rows = checks(blanks);
  assert.ok(rows.length > 0 && rows.length <= 24);
  assert.ok(rows.every(r => r.export === 'compact' && r.mode === 'import' && r.source.endsWith('README:L2')));
  const whitespace = rows.filter(r => r.source.startsWith('rule:blank-lines:'));
  assert.ok(whitespace.every(r => !r.args[0].trim() && r.equals === ''));
  assert.ok(whitespace.some(r => /\n[ \t]+$/.test(r.args[0])));
  assert.ok(whitespace.some(r => /[ \t]\n$/.test(r.args[0])));
  assert.ok(rows.some(r => r.equals.includes('\n\n') && r.args[0] !== r.equals));
});

test('unrelated, wrong, indirect or unbound evidence yields no assertions', () => {
  for (const md of [
    blanks.replace('new-name', 'other'), blanks.replace('clean(`', 'other(`'),
    blanks.replace('Remove', 'Do not remove'), blanks.replace('surrounding', 'internal'),
    blanks.replace('compact(text)', 'unrelated(text)'), blanks.replace('~~~js', '~~~txt'),
    comments.replaceAll('false', 'true'), comments.replaceAll('Boolean', 'String'),
    comments.replace('tidy(', 'tidy.member('), comments.replace('[tidy]', '[.line]'),
  ]) assert.deepEqual(checks(md), []);
});
