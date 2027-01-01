import test from 'node:test';
import assert from 'node:assert/strict';
import { readmeChecks } from '../src/readme.mjs';

const read = code => readmeChecks('@demo/pkg', '```js\n' + code + '\n```');

test('default and named imports, output comments, invocation line', () => {
  const input = [
    'prose', '~~~typescript',
    "import check, { add as plus, blank } from '@demo/pkg'",
    "check('http://example.com')", '//=> true',
    'const n = plus(1, -2); // -1',
    'console.log(await blank()) => null', '~~~',
  ].join('\r\n');
  assert.deepEqual(readmeChecks('@demo/pkg', input), [
    { mode: 'import', export: 'default', args: ['http://example.com'], returns: 'sync', equals: true, source: 'README:L4' },
    { mode: 'import', export: 'add', args: [1, -2], returns: 'sync', equals: -1, source: 'README:L6' },
    { mode: 'import', export: 'blank', args: [], equals: null, source: 'README:L7' },
  ]);
});

test('namespace, direct CJS call, property access and destructuring', () => {
  const checks = read(`import * as lib from '@demo/pkg'
const run = require('@demo/pkg')
const { trim: t, format } = require("@demo/pkg")
let x = require('@demo/pkg').trim
lib()
lib.sum(1, 2) //=> 3
run('a')
run.trim(' a ') // 'a'
t(' b ') => 'b'
format(42) // value depends on environment
x(' c ')`);
  assert.deepEqual(checks, [
    { mode: 'import', receiver: 'module', export: 'sum', args: [1, 2], returns: 'sync', equals: 3, source: 'README:L7' },
    { mode: 'require', args: ['a'], source: 'README:L8' },
    { mode: 'require', receiver: 'module', export: 'trim', args: [' a '], returns: 'sync', equals: 'a', source: 'README:L9' },
    { mode: 'require', export: 'trim', args: [' b '], returns: 'sync', equals: 'b', source: 'README:L10' },
    { mode: 'require', export: 'format', args: [42], source: 'README:L11' },
    { mode: 'require', export: 'trim', args: [' c '], source: 'README:L12' },
  ]);
});

test('literal punctuation, JS escapes, nested options and trailing commas', () => {
  const rows = read(String.raw`import go from '@demo/pkg'
go('I\'m \\n \n\x20\u0041\u{1F680}\0\v', {a:[false, -1e-2, ")", null,], "b":''},) //=> {'x': [1,2]}`);
  assert.deepEqual(rows, [{
    mode: 'import', export: 'default', returns: 'sync', source: 'README:L3',
    args: ["I'm \\n \n A🚀\0\v", {a: [false, -0.01, ')', null], b:''}], equals: {x:[1,2]},
  }]);
});

test('unsupported expressions are never evaluated or shortened to a literal', () => {
  const rows = read(String.raw`import go from '@demo/pkg'
go(variable)
go('foo' + 'bar')
go((globalThis.readmeRan = true))
go(() => true)
go({__proto__: null})
go({foo: 1, foo: 2})
go(1e500)
go(-0)
go([,])
go('\001')
go('\x4Z')
go('\u{110000}')
go(123).trim() //=> 123
go(false) //=> 1 + 2
go(null) //=> globalThis.readmeRan = true`);
  assert.equal(globalThis.readmeRan, undefined);
  assert.deepEqual(rows, [
    { mode: 'import', export: 'default', source: 'README:L16', args: [false] },
    { mode: 'import', export: 'default', source: 'README:L17', args: [null] },
  ]);
});

test('unrelated packages, rebinds and comments do not provide usable aliases', () => {
  assert.deepEqual(read(`import go from '@demo/pkg'
import {env as go} from 'other'
go(1)
const run = require('@demo/pkg/subpath')
run(2)
let f = require('@demo/pkg')
f = other
f(3)
/*
const g = require('@demo/pkg')
g(4)
*/`), []);
  assert.deepEqual(readmeChecks('@demo/pkg', [
    "import go from '@demo/pkg'", 'go(1)',
    '~~~sh', "import go from '@demo/pkg'", 'go(2)', '~~~',
    '~~~js', "import go from '@demo/pkg'", '~~~',
    '~~~js', 'go(3)', '~~~',
  ].join('\n')), []);
});

test('quoted delimiters are plain input, code in a multiline string is ignored', () => {
  const rows = read([
    "import go from '@demo/pkg'",
    "go('**/*.js') //=> '`'", "go('`')",
    'const template = `',
    "go('fake')",
    '`',
  ].join('\n'));
  assert.deepEqual(rows, [
    { mode: 'import', export: 'default', source: 'README:L3', args: ['**/*.js'], returns: 'sync', equals: '`' },
    { mode: 'import', export: 'default', source: 'README:L4', args: ['`'] },
  ]);
});

test('long and deeply nested input cannot grow an unbounded suite', () => {
  const nested = '['.repeat(500) + ']'.repeat(500);
  const rows = read("import go from '@demo/pkg'\ngo(" + nested + ")\n" + "go(1)\n".repeat(90));
  assert.equal(rows.length, 80);
  assert.equal(rows[0].source, 'README:L4');
});

test('a continued expression or a multiline call cannot become a standalone expected value', () => {
  assert.deepEqual(read("import go from '@demo/pkg'\ngo(1)\n  .trim() // 'x'\nother(\n go(2) // 3\n)"), []);
});

test('a method is distinct from a standalone call, including a default-object method', () => {
  const rows = read("const api = require('@demo/pkg')\napi.convert(2) // 2\nconst {convert}=require('@demo/pkg')\nconvert(2) // 2\nimport mod from '@demo/pkg'\nmod.convert(4) // 4\nawait mod.convert(2) // 2");
  assert.deepEqual(rows.map(c => [c.receiver, c.returns]), [
    ['module', 'sync'], [undefined, 'sync'], ['default', 'sync'], ['default', undefined],
  ]);
});
