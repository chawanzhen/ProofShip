import test from 'node:test';
import assert from 'node:assert/strict';
import { readmeChecks } from '../src/readme.mjs';

const read = (...blocks) => readmeChecks('@org/pkg',
  blocks.map(body => '~~~js\n' + body + '\n~~~').join('\n'), { mode: 'import', typed: [] });

test('literal arguments are local to the fence, including nested references and multiline data', () => {
  const rows = read(String.raw`import { convert as run } from '@org/pkg'
const title = 'a\nb'; // sample
let list = [true, null, 0]
const opts = {
  nest: [{tag: 'x'}],
}
/*
run('fake')
*/
const result = run(title, {items: list}, [opts]); //=> "ok"`, 'run(title)');
  assert.deepEqual(rows, [{
    mode: 'import', export: 'convert', source: 'README:L11', returns: 'sync', equals: 'ok',
    args: ['a\nb', { items: [true, null, 0] }, [{ nest: [{ tag: 'x' }] }]],
  }]);
});

test('expressions, mutations and reassignments cannot supply a stale value or run code', () => {
  const rows = read(`const run = require('@org/pkg')
const bad = (globalThis.contextRan = true)
const mixed = 'x' + 'y'
const unsafe = {__proto__: null}
const invalid = -0
run(bad)
run(mixed)
run(unsafe)
run(invalid)
let arg = 1
arg = getInput()
run(arg)
const obj = {x: 2}
obj.x = 3
run(obj)
const list = [1]
list.push(2)
run(list)
const text = "x"
  + "y"
run(text)
run("known") //=> text`);
  assert.equal(globalThis.contextRan, undefined);
  assert.deepEqual(rows, [{ mode: 'require', args: ['known'], source: 'README:L23' }]);
  assert.throws(() => read("import go from '@org/pkg'\nconst n = [9007199254740993]\ngo(n)"), /unsafe integer/i);
});

test('renamed default imports can supply a single same-package setup without leaking to later fences', () => {
  const [before, configured, method, after] = read(`import idioma from '@org/pkg/locale/es.js'
import convert from '@org/pkg'
convert(1) // 1
convert.unit = idioma; // switch
convert(1) // 2
convert.format(1) // "dos"`, 'convert(1) // 1');
  const setup = { property: 'unit', from: './locale/es.js', export: 'default' };
  assert.equal(before.setup, undefined);
  assert.deepEqual(configured, {
    mode: 'import', export: 'default', args: [1], equals: 2, returns: 'sync', setup, source: 'README:L6',
  });
  assert.deepEqual(method, {
    mode: 'import', receiver: 'default', export: 'format', args: [1], equals: 'dos',
    returns: 'sync', setup, source: 'README:L7',
  });
  assert.equal(after.setup, undefined);
  assert.equal(after.equals, 1);
});

test('unreproducible configuration invalidates assertions only for the affected binding', () => {
  for (const change of [
    'api.unit = other', 'api.unit = es()', 'api.unit = es + suffix', 'api.unit.x = 1',
    'api["unit"] = es', 'api.__proto__ = es', 'api.unit = outside', 'api.unit = badPath',
    'api.unit = es\napi.other = es', 'api.unit = other\napi.unit = es',
    'api.unit = es\nes.fortnight = 14', 'api.unit ??= es', 'api.unit = es\n  .custom',
  ]) {
    const [method, direct, separate] = read(`import api, { extra } from '@org/pkg'
import es from '@org/pkg/locale/es.js'
import outside from '@org/pkg2/locale/es.js'
import badPath from '@org/pkg/../bad.js'
${change}
api.format(1) // false
api(1) // true
extra(1) // true`);
    for (const row of [method, direct]) {
      assert.match(row.source, /^conditional:/, change);
      for (const field of ['equals', 'returns', 'setup']) assert.ok(!Object.hasOwn(row, field), change);
    }
    assert.equal(method.receiver, 'default');
    assert.equal(separate.equals, true);
  }
});

test('a default-import setting cannot attach to a require member of the same name', () => {
  const [row] = read("import api from '@org/pkg'\nimport es from '@org/pkg/es'\n" +
    "api.lang = es\nconst run = require('@org/pkg').default\nrun(1)");
  assert.deepEqual(row, { mode: 'require', export: 'default', args: [1], source: 'README:L6' });
});

test('mutations through a local alias and compound writes invalidate the original input', () => {
  assert.deepEqual(read("import go from '@org/pkg'\nlet data = [1]\nconst copy = data\ncopy[0] = 2\ngo(data)\n" +
    "let n = 1;\n++n\ngo(n)\nlet enabled = false;\nenabled ||= true\ngo(enabled)"), []);
});

test('CommonJS property assignment remains conditional and preserves the receiver', () => {
  const rows = read("const api = require('@org/pkg')\napi.style = 'other'\napi.render(1) // 2");
  assert.deepEqual(rows, [{ mode: 'require', export: 'render', receiver: 'module', args: [1], source: 'conditional:README:L4' }]);
});
