const numbers = [0, 1, -1, 0.5, 2, -1.25, 1.005, 2.675, 0.1, 1e-8, 9, 10, 59, 60, 99, 100,
  127, 128, 255, 256, 999, 1000, 1023, 1024];
const strings = ['', ' a\t b\nC ', 'foo-BAZ_42', '0', 'a', '中文ABC123', '👩‍💻', 'e\u0301',
  'XMLHttpRequest2', "A&B <x> \"double\" 'single'", '&amp; &#65;', 'İstanbul Straße', 'a--b__c',
  ' ', '\r\n', 'a.b/c.txt', '.hidden', 'x%20y+z', 'https://example.org/a?b=1#c', 'a+b@example.org',
  '127.0.0.1', '::1', '#abc', '1.0.0', '2024-02-29', '2s', '-1', '1.25', '001', '1e3', '0xff',
  'true', 'null', '{"a":1}', '[1,2]', '\u001b[31mred\u001b[0m'];

function safe(value) {
  if (typeof value === 'number') return Number.isFinite(value) && !Object.is(value, -0)
    && (!Number.isInteger(value) || Number.isSafeInteger(value));
  if (typeof value === 'string') return value.isWellFormed();
  if (value === null || typeof value === 'boolean') return true;
  return typeof value === 'object' && Object.entries(value).every(([k, v]) =>
    !['__proto__', 'prototype', 'constructor'].includes(k) && safe(v));
}

function formatted(s) {
  const unit = /^(-?\d+(?:\.\d+)?)( *[a-z%]{1,12})$/i.exec(s);
  if (unit) return [0, +unit[1] - 1, +unit[1] + 1, 1, -1, 0.5, 59, 60, 999, 1000, 1023, 1024]
    .filter(safe).map(n => n + unit[2]);
  if (/^P[T\d]/.test(s)) return ['PT0S', 'PT59S', 'PT1M', 'P1D'];
  if (/^#/.test(s)) return ['#fff', '#000000', '#ff00aa80', '#abcd'];
  if (/^\d\d:\d\d/.test(s)) return ['00:00', '23:59', '12:00:00', '24:00'];
  if (/^\d{4}-\d\d-\d\d/.test(s)) return ['2024-02-29', '2000-01-01', '1970-01-01T00:00:00Z'];
  if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) return ['0.0.0.0', '255.255.255.255', '256.0.0.1', '::1'];
  if (/^v?\d+\.\d+\.\d+/.test(s)) return ['0.0.0', '1.0.0-rc.1', '1.0.0+build', 'v1.2.3'];
  if (/^https?:\/\//i.test(s)) return ['https://example.org/', 'http://localhost:8080/a%20b?x=1&x=2#c'];
  if (/^[+-]?\d/.test(s)) return ['0', '-1', '001', '1.5', '+2', '1e3'];
  return [];
}

function variants(value) {
  if (typeof value === 'string') return ['', ...formatted(value), ' ' + value + ' ', value.toUpperCase(),
    value.toLowerCase(), ...strings];
  if (typeof value === 'number') {
    const near = Math.abs(value) <= 1e6 ? [value - 1, value + 1] : [];
    return [0, ...near, ...numbers];
  }
  if (typeof value === 'boolean') return [!value];
  if (value === null) return [false, 0, '', [], {}];
  if (Array.isArray(value)) return [[], value.slice(0, 1), value.toReversed(), value.concat(value.slice(0, 1)),
    [0], [1, 1], [-1, 0, 1], ['a', 'b'], [null, false, ''], [{ a: 1 }, { a: 2 }]];
  const fields = Object.entries(value).slice(0, 6).map(([key, v]) => {
    if (typeof v === 'boolean') return { ...value, [key]: !v };
    if (typeof v === 'number') return { ...value, [key]: v ? 0 : 1 };
    return { ...value, [key]: typeof v === 'string' ? '' : null };
  });
  return [{}, ...fields, { a: 1 }, { a: { b: [0, false, null] } }, { 'a.b': 1, '': 0 }];
}

function* unknown(arity) {
  const tuples = [
    [[]],
    ['Hello World', 0, '', [1, 2, 1], { a: 1 }, -1, true, null, 1, [], {}, false,
      ...strings.slice(0, 12), ...numbers, ...strings.slice(12)].map(v => [v]),
    [[1, 2], ['a', 'b'], [[1, 2, 3], 2], [{ a: 1 }, { a: 2 }], ['ab', 3], [0, 0], ['', 'a'],
      [{ a: 1 }, 'a'], [[], []], [1, -1], ['a', 'a'], [[1], [2]], [1, '1'], [null, null], ['a-b', '-']],
    [[2, 0, 1], ['a-b', '-', '_'], [[1, 2, 3], 0, 2], ['a', 3, '0'], [{ a: 1 }, 'a', 2], [0, 0, 0],
      [-1, 0, 1], [1, 2, 3], ['abc', 0, 1], [[1, 2], 2, 0], [{}, { a: 1 }, { b: 2 }]],
  ];
  if (!Number.isInteger(arity) || !tuples[arity]) return;
  yield* tuples[arity].slice(0, 9);
  for (const adjacent of [arity - 1, arity + 1]) yield* tuples[adjacent]?.slice(0, 5) ?? [];
  yield* tuples[arity].slice(9);
  if (arity !== 1) yield* tuples[1];
}

function* candidates({ args, aliases = [], arity = args?.length }) {
  if (!args?.length) return yield* unknown(arity);
  const positions = args.map((value, i) => aliases.some(([to]) => to === i) ? [] : variants(value));
  const optional = args.length < 3 ? [2, true, {}, false, 0, '-', ''] : [];
  const rounds = Math.max(2, optional.length * 4, ...positions.map(values => values.length));
  for (let rank = 0; rank < rounds; rank++) {
    for (const [i, values] of positions.entries())
      if (rank < values.length) yield args.with(i, values[rank]);
    if (rank === 1 && args.length > 1) yield args.slice(0, -1);
    if (rank === 2 && args.length === 2 && typeof args[0] === typeof args[1]) yield [args[0], args[0]];
    if (rank % 4 === 2 && optional.length) yield [...args, optional.shift()];
  }
}

export function boundaries(row) {
  if (row.args && !safe(row.args)) return [];
  const seen = new Set([JSON.stringify(row.args)]);
  const result = [];
  for (const args of candidates(row)) {
    if (row.aliases?.some(([to, from]) => from < 0 || from >= to || to >= args.length ||
        args[from] === null || typeof args[from] !== 'object')) continue;
    for (const [to, from] of row.aliases ?? []) args[to] = args[from];
    const key = JSON.stringify(args);
    if (seen.has(key)) continue;
    seen.add(key);
    // Mirror the consumer's JSON round trip. Only declared aliases share identity.
    const copy = JSON.parse(key);
    for (const [to, from] of row.aliases ?? []) copy[to] = copy[from];
    result.push(copy);
    if (result.length === 56) break;
  }
  return result;
}
