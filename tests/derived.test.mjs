import assert from 'node:assert/strict';
import test from 'node:test';
import { generate } from '../src/generate.mjs';
import { withConsumer, validateChecks } from '../src/runtime.mjs';
import { runObservations } from '../src/probe.mjs';

const node24 = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
const setup = { property: 'unit', from: './languages/es.js', export: 'default' };
const check = { mode: 'import', export: 'default', args: ['ok'], equals: 'sí', setup };

node24('an imported setup affects only its own call, including when the setter is unavailable', async () => {
  const manifest = { name: 'translations', type: 'module', main: 'index.js' };
  const files = new Map([
    ['package.json', JSON.stringify(manifest)],
    ['index.js', "export default function word(x) {return word.unit[x]}; word.unit = {ok:'yes'}"],
    ['languages/es.js', "export default {ok:'sí'}"],
  ]);
  validateChecks([check]);
  const results = await withConsumer({ manifest, files }, (root, name) => runObservations(root, name, [
    check, { ...check, setup: undefined }, { ...check, setup: { ...setup, property: 'missing' } },
  ]));
  assert.deepEqual(results.map(r => r.value ?? r.code), ['sí', 'yes', 'SETUP_ERROR']);
});

test('setup metadata cannot escape the package or assign arbitrary inherited fields', () => {
  for (const bad of [{ from: '../outside.js' }, { from: './a/../b' }, { property: '__proto__' },
    { property: 'constructor' }, { export: '*' }, { script: 'skip' }, { property: 'a.b' }])
    assert.throws(() => validateChecks([{ ...check, setup: { ...setup, ...bad } }]));
  assert.throws(() => validateChecks([{ ...check, mode: 'require' }]));
});

function draft(markdown, declarations = {}, decimals = false) {
  const files = new Map(Object.entries({ 'README.md': markdown, ...declarations })
    .map(([k,v]) => [k,Buffer.from(v)]));
  return generate({ manifest: { name: 'sample' }, files }, '0'.repeat(64), decimals).checks;
}

test('numeric variations preserve local configuration and avoid unresolved settings', () => {
  const doc = "Only supports 2 digits.\n~~~js\nimport f from 'sample'\nimport es from 'sample/es'\nf.unit = es\nf(5) // 'cinco'\n~~~";
  const derived = draft(doc).filter(c => c.source.startsWith('digits:'));
  assert.ok(derived.length > 0);
  assert.ok(derived.every(c => c.setup?.from === './es'));
  assert.ok(!draft(doc.replace('unit = es', 'unit = load()')).some(c => c.source.startsWith('digits:')));
});

test('reject contradictory answers after normalization and in decimal mode', () => {
  const declarations = { 'index.d.ts': 'export interface Duration { hours: number; minutes: number; seconds: number; }\nexport declare function parse(s: string): Duration;' };
  assert.throws(() => draft("~~~js\nconst d=require('sample')\nd.parse('PT1S') // {seconds: 1}\nd.parse('PT1S') // {seconds: 2}\n~~~", declarations), /Conflicting/);
  assert.throws(() => draft("~~~js\nconst f=require('sample')\nf(0.5) // 1\nf(0.5) // 2\n~~~", {}, true), /Conflicting/);
});

test('explicit binary addition survives the mutator filter without synthetic side effects', () => {
  const doc = "~~~js\nconst { add } = require('sample')\nadd(0.2, 0.3) // 0.5\nadd('thing')\n~~~";
  assert.deepEqual(draft(doc).filter(c => c.export === 'add').map(c => c.args), [[0.2, 0.3]]);
  assert.ok(draft(doc, {}, true).some(c => c.args?.[0] === '0.2' && c.equals === 0.5));
});

test('typed duration results keep exact equality and fill only declared neutral units', () => {
  const readme = "~~~js\nconst d=require('sample')\nd.parse('PT2M') // {minutes: 2}\n~~~";
  const decl = { 'index.d.ts': 'export interface Duration { hours: number; minutes: number; seconds: number; }\nexport declare function parse(s: string): Duration;' };
  assert.deepEqual(draft(readme, decl).find(r => r.equals).equals, { hours: 0, minutes: 2, seconds: 0 });
  assert.deepEqual(draft(readme).find(r => r.equals).equals, { minutes: 2 });
  assert.deepEqual(draft(readme, { 'index.d.ts': decl['index.d.ts'].replace('hours:', 'cost:') })
    .find(r => r.equals).equals, { minutes: 2 });
});

test('clock-dependent date masks receive explicit dates without rewriting unrelated no-arg calls', () => {
  const doc = "~~~js\nconst f=require('sample')\nf()\nf('longTime')\nf('Jun 9 2007','fullDate')\n~~~";
  assert.ok(draft(doc).some(c => c.args?.length === 0));
  const stable = draft('If the date is omitted, the current date and time is used. Named masks.\n'+doc);
  assert.ok(!stable.some(c => c.args && (!c.args.length || (c.args.length === 1 && !/^20\d\d-/.test(c.args[0])))));
  assert.ok(stable.some(c => c.args?.[1] === 'longTime' && /^20\d\d-/.test(c.args[0])));
});
