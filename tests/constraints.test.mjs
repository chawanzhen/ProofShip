import assert from 'node:assert/strict';
import { test } from 'node:test';
import { constrained } from '../src/constraints.mjs';

const manifest = { main: 'index.js', types: 'index.d.ts', name: 'arbitrary' };
const npm = (code = '', types = '') => ({ manifest, files: new Map([
  ['index.js', Buffer.from(code)], ['index.d.ts', Buffer.from(types)],
]) });
const entry = { mode: 'require', export: 'f', arity: 2 };
const check = { mode: 'require', export: 'f', source: 'README:L12', args: [5, 12] };
const pass = { status: 'PASS', value: 17, returns: 'sync' };
function run(pkg, checks = [check], surface = [entry], first = checks.map(() => pass), second = first) {
  return constrained(pkg, { checks }, surface, first, second);
}
const has = (rows, args) => rows.some(r => JSON.stringify(args) === JSON.stringify(r.args));

test('CJS root guards and pair boundaries stay scoped, deterministic and raw', () => {
  const pkg = npm('throw Error("never evaluated"); exports.g=(x,y)=>y===914; exports.f=(x,y)=>x<y&&y>=73');
  const rows = run(pkg);
  for (const n of [72, 73, 74]) assert(has(rows, [5, n]));
  assert(has(rows, [12, 12]));
  assert(has(rows, [13, 12]));
  assert(!has(rows, [5, 12]));
  assert(rows.every(r => !r.args.includes(914) && r.source.startsWith('explore:constraint:') &&
    Object.keys(r).sort().join() === 'args,export,mode,source'));
  assert.deepEqual(run(pkg), JSON.parse(JSON.stringify(rows)));
  assert.equal(new Set(rows.map(r => JSON.stringify(r.args))).size, rows.length);
});

test('TS literal restrictions and independent positions yield joint changes', () => {
  const pkg = npm('', "export function f(x: 1 | 5, y: 'red' | 'blue'): boolean;");
  const rows = run(pkg, [{ ...check, args: [5, 'red'] }]);
  assert(has(rows, [1, 'blue']));
  assert.equal(rows.length, 3);
  assert.deepEqual(run(pkg, [{ ...check, args: ['5', 'red'] }]), []);
});

test('ESM default position tracks string length without converting argument types', () => {
  const pkg = npm('export default (s, n) => n >= s.length;');
  const row = { mode: 'import', export: 'default', arity: 2 };
  const checks = [{ ...check, ...row, args: ['abcdef', 2] }];
  const rows = run(pkg, checks, [row]);
  for (const n of [5, 6, 7]) assert(has(rows, ['abcdef', n]));
  assert(rows.every(r => typeof r.args[1] === 'number' && r.args[0] === 'abcdef'));
  assert.deepEqual(run(pkg, checks, [entry]), []);
});

test('rejects effects, unsafe, indirect, failed, conflicting and unstable calls', () => {
  for (const extra of [{ setup: {} }, { aliases: [[1, 0]] }, { receiver: 'module' }, { inverse: 'g' },
    { args: [-0, 1] }, { args: [Infinity, 2] }, { args: [{ constructor: 1 }, 2] },
    { source: 'conditional:README:1' }, { equals: 999 }, { returns: 'promise' }])
    assert.deepEqual(run(npm(), [{ ...check, ...extra }]), []);
  assert.deepEqual(run(npm(), [check], [entry], [pass], [{ ...pass, value: 22 }]), []);
  assert.deepEqual(run(npm(), [check], [entry], [{ status: 'FAIL' }]), []);
  assert.deepEqual(run(npm(), [{ ...check, export: 'writeFile' }], [{ ...entry, export: 'writeFile' }]), []);
  assert.deepEqual(run(npm('module.exports=function sendMail(x,y){}'),
    [{ ...check, export: undefined }], [{ ...entry, export: undefined }]), []);
});

test('balanced finite budget and no contamination by arbitrary successful shapes', () => {
  const surface = Array.from({ length: 24 }, (_, i) => ({ ...entry, export: 'f' + i }));
  const checks = surface.map(r => ({ ...check, export: r.export }));
  checks.push({ ...checks[0], args: ['text', true], source: 'explore:edge' });
  const rows = run(npm(), checks, surface);
  assert.equal(rows.length, 36);
  assert.equal(new Set(rows.map(r => r.export)).size, surface.length);
  assert(rows.every(r => r.args.every(Number.isFinite)));
});

test('a declared optional enum can extend a shorter stable signature', () => {
  const pkg = npm('unsupported broken syntax {', "export declare function f(x: number, y?: 'up' | 'down'): number;");
  const rows = run(pkg, [{ ...check, args: [2] }]);
  assert(has(rows, [2, 'up']));
  assert(has(rows, [2, 'down']));
  assert(rows.filter(r => r.args.length === 2).every(r => ['up', 'down'].includes(r.args[1])));
  assert.doesNotThrow(() => run(npm('', 'export function f(x: 03 | 2, y: number): number;')));
});

test('stable non-documentary examples can be combined without copying answers', () => {
  const examples = [['alpha', 3], ['bravo', 8]].map(args => ({ ...check, source: 'explore:edge', args }));
  const rows = run(npm(), examples);
  assert(has(rows, ['bravo', 3]));
  assert(!rows.some(r => r.args.includes(17)));
  assert.deepEqual(run(npm(), examples.slice(0, 1)), []);
});

test('overloads, effectful declarations, mismatched array elements and unknown modes are excluded', () => {
  const cases = [['red', 5], ['blue', 10]].map(args => ({ ...check, args }));
  assert.deepEqual(run(npm('', "export function f(x:'red', y:5):number; export function f(x:'blue', y:10):number;"), cases), []);
  assert.deepEqual(run(npm('', 'export function f(x:number[], y:number):number;'), [{ ...check, args: [['a'], 3] }]), []);
  assert.deepEqual(run(npm('', 'export default function sendMail(a:number,b:number):void;'),
    [{ ...check, export: undefined }], [{ ...entry, export: undefined }]), []);
  assert.deepEqual(run(npm(), [{ ...check, mode: 'other' }], [{ ...entry, mode: 'other' }]), []);
});

test('literal-only type declarations and array membership yield new inputs without fabricated answers', () => {
  const rows = run(npm('', "export function f(x:'a'|'b', y:3|4):void;"), []);
  assert.equal(rows.length, 4);
  assert.ok(rows.every(c => !('equals' in c)));
  assert(has(run(npm(), [{ ...check, args: [[91, 74], 18] }]), [[91, 74], 91]));
  assert.deepEqual(run(npm('', 'export function f(x:unknown,y:never):void;'), []), []);
});
