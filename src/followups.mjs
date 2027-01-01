import { isDeepStrictEqual as equal } from 'node:util';
import { entryKey } from './requirements.mjs';

import { eligible } from './explore.mjs';

const kind = v => Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
const shape = args => args.map(kind).join(',');

// Responses can become arguments. Accept only small, losslessly replayable data.
function encode(value) {
  let left = 128;
  const visited = new Set();
  function safe(v, depth) {
    if (--left < 0 || depth > 8) return false;
    if (typeof v === 'number') return Math.abs(v) <= 1e6 && !Object.is(v, -0);
    if (typeof v === 'string') return v.length <= 256 && v.isWellFormed();
    if (v === null || typeof v === 'boolean') return true;
    if (typeof v !== 'object' || visited.has(v) || (Array.isArray(v) && v.length > 64)) return false;
    visited.add(v);
    if (Object.getPrototypeOf(v) !== (Array.isArray(v) ? Array.prototype : Object.prototype)) return false;
    return Reflect.ownKeys(v).every(k => typeof k === 'string' && k.length <= 64 && k.isWellFormed() &&
      !['__proto__', 'constructor', 'prototype'].includes(k) && safe(Object.getOwnPropertyDescriptor(v, k).value, depth + 1));
  }
  if (!safe(value, 0)) return;
  const json = JSON.stringify(value);
  if (Buffer.byteLength(json) <= 768 && equal(JSON.parse(json), value)) return json;
}

const examples = {
  number: [42, 3, 7, 5, -2, 4, -5, 1.5, 12, 2.5, 8, 11, 15, 16, 20, 21, 25, 30, 50,
    -10, 3.14, 0.01, 0.25, -0.5, 0.3, 101, 123, 500, 1001, 1025, 1500, 2048, 3600, 60000],
  string: ['hello world', 'foo', 'abc', 'foo-bar', 'Hello, World!', 'hello', 'foo bar', 'fooBar',
    'foo_bar', 'Foo Bar', 'Hello World!', 'test', '  hello  ', 'a b', 'a-b', 'ABC', 'bar',
    'a_b', 'hello-world', 'helloWorld', 'camelCase', 'snake_case', 'FOO_BAR', 'foo.bar', 'a.b',
    'a,b,c', 'abc123', '123', '42', '1', 'false', '1.2.3', '10px', '1s', '1m', '1h',
    'https://example.com', 'test@example.com'],
  text: ['café', '😀', '你好', '中文', 'é', '\t', '\n', '  ', 'a\nb', 'naïve', 'straße', 'مرحبا', '東京'],
  array: [[1, 2, 3], [1, 2, 2, 3], [3, 1, 2], [1], [1, 2], [1, 2, 3, 4, 5], ['a', 'b', 'a'],
    [1, [2, [3]]], [[1, 2], [3, 4]], [0, 1, false, 2, '', 3, null], [{ id: 1 }, { id: 2 }]],
  object: [{ a: 1, b: 2 }, { foo: 'bar' }, { a: { b: 1 } }, { x: 1, y: 2 }, { a: null }, { a: false }],
  boolean: [true, false], null: [],
};
const tuples = [
  [2, 3], [3, 2], [5, 2], [10, 2], [10, 3], [2, 2], [5, 10], [0, 1], [-1, 1], [7, 3],
  [5, 0, 10], [15, 0, 10], [-5, 0, 10], [0, 0, 10], [10, 0, 10], [1, 10, 2],
  ['foo', 'bar'], ['hello', 'world'], ['a,b,c', ','], ['abc', 'b'], ['hello', 3], ['abc', 2],
  ['foo-bar', '-', '_'], ['abc', 5, '0'], [[1, 2, 3, 4, 5], 2], [[1, 2, 3, 4], 2],
  [[1, 2], [2, 3]], [{ a: 1 }, { b: 2 }], [{ a: { b: 1 } }, 'a.b'], [{ a: 1, b: 2 }, 'a'],
];

function near(v) {
  switch (kind(v)) {
    case 'number': return [v + 1, v - 1, -v, v / 2, v * 2];
    case 'string': return [v.trim(), v + '!', v + v, v.replace(/[-_ ]/g, ' '), v + '2', '  ' + v + '  '];
    case 'array': return [v.slice(1), [...v, ...v], [v], [...v, 0]];
    case 'object': return [Object.fromEntries(Object.entries(v).slice(1)), { ...v, b: 2 }];
    default: return [];
  }
}

function* proposals(rows) {
  const { args } = rows[0];
  // Probe size boundaries on an accepted sequence, including a remainder
  // when the next argument specifies a positive group size.
  if (Array.isArray(args[0]) && args[0].length && args[0].every(Number.isFinite)) {
    const n = args[1];
    const lengths = Number.isInteger(n) && n > 0 && n <= 8 ? [n - 1, n, n + 1, n * 2, n * 2 + 1] : [1, 2, 3, 4, 5, 8];
    for (const length of lengths) yield args.with(0, Array.from({ length }, (_, i) => i + 1));
  }
  const values = args.map(v => examples[kind(v)]);
  // Reserve room for different scripts and whitespace before ASCII examples exhaust the budget.
  if (args.length === 1 && typeof args[0] === 'string') {
    const [words] = values;
    values[0] = words.flatMap((word, i) => i < examples.text.length ? [word, examples.text[i]] : [word]);
  }
  const pairs = tuples.filter(t => shape(t) === shape(args));
  // Sample several distinct responses before spending the budget on any one seed.
  const seeds = [];
  for (const row of rows) {
    if (!seeds.some(seed => equal(seed.value, row.value))) seeds.push(row);
    if (seeds.length === 6) break;
  }
  for (const { args, value } of seeds) {
    if (args.length !== 1 || typeof args[0] !== 'string' || typeof value !== 'number') continue;
    const unit = /^-?\d+(?:\.\d+)?( *[a-z%]{1,12})$/i.exec(args[0]);
    if (unit) for (const n of [1, 2, 10, 1.5, 100, 0.1]) yield [n + unit[1]];
  }
  const changes = seeds.map(seed => seed.args.map(near));
  // Probe between numeric arguments where a different result was observed.
  const midpoints = seeds.slice(1).flatMap(({ args: other }) => args.flatMap((v, i) =>
    typeof v === 'number' && Math.abs(v - other[i]) > 1 && equal(args.with(i, other[i]), other)
      ? [args.with(i, Math.floor((v + other[i]) / 2))] : []));
  for (let rank = 0; rank < Math.max(6 * seeds.length, pairs.length, ...values.map(pool => pool.length)); rank++) {
    if (pairs[rank]) yield pairs[rank];
    if (midpoints[rank]) yield midpoints[rank];
    for (const [i, pool] of values.entries()) {
      if (rank < pool.length) yield args.with(i, pool[rank]);
      const seed = seeds[rank];
      if (seed && kind(seed.value) === kind(args[i])) yield seed.args.with(i, seed.value);
      const base = seeds[rank % seeds.length].args;
      const mutation = changes[rank % seeds.length][i][Math.floor(rank / seeds.length)];
      if (mutation !== undefined) yield base.with(i, mutation);
    }
  }
}

function* alternate(streams) {
  while (streams.length) {
    const stream = streams.shift();
    const next = stream.next();
    if (!next.done) {
      yield next.value;
      streams.push(stream);
    }
  }
}

// Function.length omits optional parameters. Exercise common scalar, interval
// and collection signatures even when the initial calls found just one shape.
function* signatures() {
  for (const pool of [examples.string, examples.number, examples.text, examples.array, examples.object])
    for (const x of pool.slice(0, 10)) yield [x];
  yield* tuples;
  for (const span of [2, 4, 8, 10, 16]) {
    for (const x of [-1, span / 2, span + 1]) yield [x, 0, span];
    yield [span, 2];
    yield [1, span];
  }
  for (const v of ['a', 'abc', 'foo', 'hello', 'test', 'A', 'Z', '0', '1', '123', '42',
    'Hello world', 'Hello, world!', 'foo.bar', 'foo_bar', 'foo-bar', 'foo bar baz', 'a b c',
    '  hello  ', '  foo bar  ', 'a,b,c', 'a-b-c', 'a.b.c', 'a_b_c', 'a  b', 'a\nb', 'a\tb',
    '你好世界', '日本語', 'hello 世界', 'ひらがな', 'カタカナ', '一二三', '十二', '十', '零',
    '1s', '1m', '1h', '1d', '1000', '1.5', '3.14', '00123', 'null', 'true', '{}', '[]',
    'PT1S', 'PT1H', 'P1Y', 'P1M', 'P1W', 'PT1H30M', '2000-01-01', '2020-01-01', '1.2.3',
    'https://example.com', '<b>test</b>', '&amp;', 'foo/bar', 'a+b', ' ', '\t', '\n',
    0, 1, -1, 2, 10, 100, 123, 255, 256, 1000, 1024, 1234, 12345, 1234.56, 1e6,
    [], [1, 2, 3], {}, { a: 1 }, { x: 1 }, { a: 1, b: 2 }, { foo: 1 }, { foo: 'bar' }]) yield [v];
}

function* forEntry({ row, seen, shapes }, broaden = false) {
  const score = rows => (rows[0].args.length === row.arity ? 100 : 0) + rows.length;
  const ranked = [...shapes.values()].sort((a, b) => score(b) - score(a));
  function* novel(candidates) {
    for (const args of candidates) {
      const key = encode(args);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const check = { mode: row.mode, args: JSON.parse(key), source: 'explore:feedback' };
      if (row.export !== undefined) check.export = row.export;
      yield check;
    }
  }
  // Give every successful signature a turn. Spend most of the remaining
  // budget on the declared arity and on signatures with different outcomes.
  if (broaden) {
    if (ranked.length) yield* novel(signatures());
    return;
  }
  const queues = ranked.map(rows => novel(proposals(rows)));
  for (const queue of queues) {
    const next = queue.next();
    if (!next.done) yield next.value;
  }
  const weighted = queues.flatMap((q, i) => {
    const rows = ranked[i];
    const varies = rows.some(r => !equal(r.value, rows[0].value));
    return Array((rows[0].args.length === row.arity ? 4 : 1) * (varies ? 2 : 1)).fill(q);
  });
  yield* alternate(weighted);
}

export function followUps(suite, surface, first, second) {
  const groups = new Map();
  for (const row of surface) {
    const name = row.export;
    if (!eligible(row) || name?.length > 100 || (name === undefined && row.mode !== 'require')) continue;
    groups.set(entryKey(row), { row, seen: new Set(), shapes: new Map() });
  }
  for (const [i, check] of suite.checks.entries()) {
    const group = groups.get(entryKey(check));
    const { args } = check;
    if (!group || !args?.length || args.length > 4) continue;
    const key = encode(args);
    if (!key) continue;
    group.seen.add(key);
    const a = first[i];
    if (check.aliases || check.receiver || check.project || check.setup || check.inverse ||
        /^(conditional|roundtrip):/.test(check.source) || a?.status !== 'PASS' ||
        !['sync', 'promise'].includes(a.returns) || (check.returns && check.returns !== a.returns) ||
        !encode(a.value) || !equal(a, second[i])) continue;
    const id = shape(args);
    if (!group.shapes.has(id)) group.shapes.set(id, []);
    group.shapes.get(id).push({ args, value: a.value });
  }
  const result = [], entries = [...groups.values()];
  const guided = alternate(entries.map(group => forEntry(group)));
  const broad = alternate(entries.map(group => forEntry(group, true)));
  for (const [stream, limit] of [[guided, 120], [broad, 240], [guided, 240]]) {
    while (result.length < limit) {
      const next = stream.next();
      if (next.done) break;
      result.push(next.value);
    }
  }
  return result;
}
