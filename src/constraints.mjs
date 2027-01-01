import { isDeepStrictEqual as same } from 'node:util';
import { parse } from 'acorn';
import { eligible } from './explore.mjs';
import { entryKey } from './requirements.mjs';

const kind = v => Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
const key = c => JSON.stringify([c.mode, c.export, c.args]);
const adjacent = n => [n, n - 1, n + 1];
function safe(v, depth = 0) {
  if (depth > 6) return false;
  if (typeof v === 'number') return Math.abs(v) <= 1e6 && !Object.is(v, -0);
  if (typeof v === 'string') return v.length <= 256 && v.isWellFormed();
  if (v === null || typeof v === 'boolean') return true;
  return typeof v === 'object' && Object.keys(v).length <= 48 && Object.entries(v).every(([k, x]) =>
    k.length <= 64 && k.isWellFormed() && !['__proto__', 'constructor', 'prototype'].includes(k) && safe(x, depth + 1));
}

// Inspect only direct comparisons in the exported function, never nested scopes.
function guards(fn) {
  const names = fn.params.map(p => (p.type === 'AssignmentPattern' ? p.left : p).name);
  const edges = [], tests = fn.body.type === 'BlockStatement'
    ? fn.body.body.slice(0, 48).map(s => s.test ?? s.argument) : [fn.body];
  for (let n = 0; n < tests.length && n < 96; n++) {
    const t = tests[n];
    if (!t) continue;
    if (t.type === 'LogicalExpression') tests.push(t.left, t.right);
    if (t.type === 'ConditionalExpression') tests.push(t.test);
    if (t.type !== 'BinaryExpression' || !['<', '>', '<=', '>=', '===', '!==', '==', '!='].includes(t.operator)) continue;
    for (const [a, b] of [[t.left, t.right], [t.right, t.left]]) {
      if (a.type !== 'Identifier' || !names.includes(a.name)) continue;
      const length = b.type === 'MemberExpression' && !b.computed && b.property.name === 'length';
      const other = length ? b.object : b, j = other.type === 'Identifier' ? names.indexOf(other.name) : -1;
      const value = b.type === 'Literal' ? b.value :
        b.operator === '-' && Number.isFinite(b.argument?.value) ? -b.argument.value : undefined;
      if (j >= 0 || ['number', 'boolean', 'string'].includes(typeof value))
        edges.push({ i: names.indexOf(a.name), j, length, value });
    }
  }
  return edges;
}
function evidence({ manifest = {}, files = new Map() }, mode) {
  const root = manifest.exports?.['.'] ?? manifest.exports;
  let path = root ?? manifest.main ?? 'index.js';
  while (path && typeof path === 'object')
    path = Object.entries(path).find(([k]) => ['node', mode, 'default'].includes(k))?.[1];
  function read(p) {
    const bytes = typeof p === 'string' && files.get(p.replace(/^\.\//, ''));
    return bytes && bytes.length <= 262144 ? bytes.toString('utf8') : '';
  }
  const code = read(path);
  const primary = mode === 'import' ? 'default' : undefined;
  const edges = new Map(), types = new Map(), local = new Map(), blocked = new Set();
  let body = [];
  try { body = parse(code, { ecmaVersion: 'latest', sourceType: mode === 'import' ? 'module' : 'script' }).body; }
  catch (error) { if (!(error instanceof SyntaxError || error instanceof RangeError)) throw error; }
  for (const s of body) {
    const d = s.declaration ?? s;
    if (d.type === 'FunctionDeclaration') local.set(d.id?.name, d);
    for (const v of d.declarations ?? []) if (v.init?.params) local.set(v.id.name, v.init);
  }
  function bind(name, value) {
    const fn = value?.type === 'Identifier' ? local.get(value.name) : value;
    if (fn?.params && !eligible({ export: fn.id?.name ?? value.name })) blocked.add(name);
    else if (fn?.params && !fn.generator) edges.set(name, guards(fn));
  }
  for (const s of body) {
    if (s.type === 'ExportDefaultDeclaration') bind(primary, s.declaration);
    if (s.type === 'ExportNamedDeclaration') {
      if (s.declaration?.id) bind(s.declaration.id.name, s.declaration);
      for (const v of s.declaration?.declarations ?? []) bind(v.id.name, v.init);
      if (!s.source) for (const p of s.specifiers) bind(p.exported.name, p.local);
    }
    const e = s.expression;
    if (e?.type !== 'AssignmentExpression' || e.operator !== '=') continue;
    const dest = code.slice(e.left.start, e.left.end);
    if (dest === 'module.exports') {
      bind(primary, e.right);
      for (const p of e.right.properties ?? []) if (!p.computed && p.kind === 'init' &&
          p.key.name && p.key.name !== primary) bind(p.key.name, p.value);
    } else if (/^(?:module\.)?exports\.\w+$/.test(dest)) {
      const prop = dest.split('.').at(-1);
      if (prop !== primary) bind(prop, e.right);
    }
  }
  const ts = read(root?.[mode]?.types ?? root?.types ?? manifest.types ?? manifest.typings ?? 'index.d.ts')
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ');
  for (const m of ts.matchAll(/(?:^|[;\n])[ \t]*export\s+(default\s+)?(?:declare\s+)?(?:function\s+(\w*)|const\s+(\w+)\s*:)\s*\(([^()]{1,384})\)/g)) {
    const name = m[1] ? primary : m[2] ?? m[3];
    const fields = m[4].split(',').map(s => /^\s*\w+(\??)\s*:\s*(.+?)\s*$/.exec(s));
    if (types.has(name) || (m[1] && !eligible({ export: m[2] ?? m[3] }))) blocked.add(name);
    types.set(name, fields);
  }
  return { types, edges, blocked };
}

function literals(type) {
  if (type === 'boolean') return [true, false];
  const choices = type?.split(/\s*\|\s*/);
  if (choices?.every(s => /^(?:'[^'\\]*'|"[^"\\]*"|-?(?:0|[1-9]\d*)|true|false)$/.test(s)))
    return choices.map(s => /^['"]/.test(s) ? s.slice(1, -1) : JSON.parse(s));
}

function* propose({ seeds, fields, edges, staticOnly }) {
  for (const args of seeds) {
    if (fields && (args.length > fields.length || fields.slice(args.length).some(f => !f?.[1]))) continue;
    if (staticOnly) yield ['types', args];
    const domains = (fields ?? args).map((_, i) => {
      const type = fields?.[i]?.[2]?.replace(/^readonly\s+/, '').replace(/^Array<(string|number|boolean)>$/, '$1[]');
      const v = args[i];
      if (/^(?:number|string|boolean)\[\]$/.test(type) &&
          (!Array.isArray(v) || !v.every(item => typeof item === type.slice(0, -2)))) return [];
      const set = literals(type);
      if (set) return set;
      if (['number', 'string'].includes(type) && kind(v) !== type) return [];
      if (type?.endsWith('[]') && !Array.isArray(v)) return [];
    });
    const allowed = (i, v) => kind(v) === kind(args[i]) && (!domains[i] || domains[i].includes(v));
    if (!args.every((v, i) => allowed(i, v))) continue;
    if (args.length < 4 && fields?.[args.length]?.[1])
      for (const value of domains[args.length] ?? []) yield ['optional', [...args, value]];
    const offers = args.map(() => []);
    for (const { i, j, length, value } of edges) {
      const target = j < 0 ? value : length ? args[j]?.length : args[j];
      if (i < args.length && allowed(i, target)) offers[i].push(...(typeof target === 'number' ? adjacent(target) : [target]));
    }
    for (const [i, pool] of offers.entries()) {
      for (const v of pool) if (allowed(i, v)) yield ['guard', args.with(i, v)];
      pool.push(...(domains[i] ?? []), ...seeds.map(a => a[i]));
      const base = args[i];
      for (const [j, other] of args.entries()) if (i !== j) {
        if (Array.isArray(other) && ['number', 'string', 'boolean'].includes(kind(base))) pool.push(...other.slice(0, 4));
        if (typeof base === 'number' && typeof other === 'number') pool.push(...adjacent(other));
        if (typeof base === 'number' && ['array', 'string'].includes(kind(other))) pool.push(...adjacent(other.length));
        if (typeof base === 'string' && typeof other === 'string') pool.push(other, other + base);
        if (typeof base === 'string' && kind(other) === 'object') pool.push(...Object.keys(other));
      }
      if (typeof base === 'boolean') pool.push(!base);
      if (typeof base === 'number') pool.push(base + 1, base - 1);
      offers[i] = [...new Set(pool)].filter(v => allowed(i, v) && !same(v, base)).slice(0, 8);
    }
    for (let k = 0; k < 8; k++) {
      const joint = args.map((v, i) => offers[i][k % offers[i].length] ?? v);
      if (args.length > 1) yield ['joint', joint];
      for (const [i, pool] of offers.entries()) if (k < pool.length) yield ['domain', args.with(i, pool[k])];
    }
  }
}

export function constrained(npm, suite, surface, first, second) {
  const seen = new Set(suite.checks.map(key)), models = new Map(), sources = new Map(), documented = new Set();
  for (const row of surface) {
    if (!['require', 'import'].includes(row.mode) || !eligible(row) || row.export?.length > 100 || (row.mode === 'import' && !row.export)) continue;
    const id = entryKey(row);
    if (!sources.has(row.mode)) sources.set(row.mode, evidence(npm, row.mode));
    const { edges, types, blocked } = sources.get(row.mode);
    if (blocked.has(row.export)) continue;
    const fields = types.get(row.export);
    if (fields?.length && fields.length <= 4 && fields.every(f => f && !f[1]) &&
        !suite.checks.some(c => c.args && entryKey(c) === id)) {
      const seed = fields.map(f => literals(f[2])?.[0]);
      if (safe(seed)) models.set(id, { row, seeds: [seed], edges: [], fields, staticOnly: true, explicit: true });
    }
    for (const [i, c] of suite.checks.entries()) {
      const a = first[i];
      if (entryKey(c) !== id || !c.args?.length || c.args.length > 4 || c.setup || c.receiver || c.aliases ||
          c.project || c.inverse || /^(conditional|roundtrip):/.test(c.source) || a?.status !== 'PASS' ||
          !['sync', 'promise'].includes(a.returns) || (c.returns && c.returns !== a.returns) ||
          !same(a, second[i]) || !safe(c.args) || (Object.hasOwn(c, 'equals') && !same(a.value, c.equals))) continue;
      const explicit = /^(README:|types:|(?:explore:)?(?:usage|downstream):)/.test(c.source);
      if (!explicit && (row.arity !== c.args.length || a.value == null)) continue;
      const group = id + ':' + c.args.map(kind).join(',');
      if (!models.has(group)) models.set(group, { row, seeds: [], edges: edges.get(row.export) ?? [], fields: types.get(row.export) });
      const model = models.get(group);
      if (explicit) documented.add(id);
      if (explicit && !model.explicit) model.seeds.length = 0;
      if ((explicit || !model.explicit) && model.seeds.length < 6) model.seeds.push(c.args);
      model.explicit ||= explicit;
    }
  }
  const queues = [...models.values()].filter(m => m.explicit || (!documented.has(entryKey(m.row)) &&
    (m.edges.length || m.fields || m.seeds.length > 1)))
    .sort((a, b) => Number(b.explicit) - Number(a.explicit) || b.seeds[0].length - a.seeds[0].length)
    .map(m => ({ row: m.row, stream: propose(m) }));
  const result = [];
  while (queues.length && result.length < 36) {
    const item = queues.shift(), { row, stream } = item;
    for (let step = stream.next(); !step.done; step = stream.next()) {
      const [reason, args] = step.value;
      if (!safe(args)) continue;
      const call = { mode: row.mode, args, source: 'explore:constraint:' + reason };
      if (row.export !== undefined) call.export = row.export;
      const id = key(call);
      if (seen.has(id) || Buffer.byteLength(id) > 768) continue;
      seen.add(id);
      result.push(JSON.parse(JSON.stringify(call)));
      queues.push(item);
      break;
    }
  }
  return result;
}
