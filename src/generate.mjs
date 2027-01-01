import { isDeepStrictEqual } from 'node:util';
import { readmeChecks } from './readme.mjs';
import { versionCases } from './version-cases.mjs';
import { documentedInputs } from './documented-inputs.mjs';
import { inferRules } from './evidence-rules.mjs';
import { valueRules } from './value-rules.mjs';
import { referenceChecks } from './references.mjs';
import { mathReference } from './math-reference.mjs';
import { textReference } from './text-reference.mjs';
import { eligible } from './explore.mjs';
import { oracles } from './oracles.mjs';
import { validateChecks } from './runtime.mjs';

const mutator = /^(?:enable|disable|extend|add|set|register|configure|reset|remove|delete)(?:[A-Z]|$)/;

function documentedAddition(row) {
  return row.export === 'add' && row.source.startsWith('README:') && row.args.length === 2 &&
    row.args.every(Number.isFinite) && row.equals === row.args[0] + row.args[1];
}

const strings = [
  '', 'Hello World', '用户Id', 'foo-BAZ_42', 'Δοκιμή ΣΟΣ', 'XMLHttpRequest2', 'e\u0301lan',
  'İstanbul Straße', ' a\t b\nC ', '😀𝒜𝟘', "A&B <x> \"double\" 'single'", '&amp; &#65; &copy;',
  'A\u00a0B', '中文ABC123', '12.3', 'foo.bar/baz', 'a--b__c', 'coöperate', '👩‍💻task', '0',
];
const numbers = [0, 1, -1, 0.1, -0.1, 1.005, 2.675, 0.000001, 999.99, 1000, 1023, 1024,
  1024 ** 2 - 1, 3600000, 86400000, 1e-8, -1.25, 999500, 2 ** 32, Number.MAX_SAFE_INTEGER];

function declarations(manifest, files, mode) {
  const entry = manifest.exports?.['.'] ?? manifest.exports;
  const candidates = [manifest.types, manifest.typings, entry?.types, entry?.import?.types,
    typeof entry === 'string' && entry.replace(/\.[cm]?js$/, '.d.ts'), 'index.d.ts', 'dist/index.d.ts'];
  const path = candidates.filter(p => typeof p === 'string' && /\.d\.[cm]?ts$/.test(p))
    .map(p => p.replace(/^\.\//, '')).find(p => files.has(p));
  if (!path || files.get(path).length > 262144) return [];
  const text = files.get(path).toString('utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ');
  const rows = [];
  const aliases = [];
  for (const list of text.matchAll(/(?:^|\n)export\s*\{([^}]+)\}(?!\s*from\s*['"]node:)/g)) {
    for (const part of list[1].split(',')) {
      const value = part.trim().match(/^(\w+)(?:\s+as\s+(\w+))?$/);
      if (value) aliases.push([value[1], value[2] ?? value[1]]);
    }
  }
  for (const match of text.matchAll(/(?:^|\n)(export\s+)?(default\s+)?(?:declare\s+)?function\s+(\w+)\s*(?:<([^;()]{1,256})>)?\s*\(([^()]{0,384})\)/g)) {
    const [, exported, primary, name, generic = '', signature] = match;
    const direct = primary || new RegExp('export\\s+default\\s+' + name + '\\b').test(text);
    const alias = aliases.find(([local]) => local === name);
    if (!direct && !exported && !alias) continue;
    const key = direct ? (mode === 'require' ? undefined : 'default') : exported ? name : alias[1];
    const row = { mode, export: key, source: 'types:' + path + '#' + name };
    const params = signature.split(',').map(s => s.trim()).filter(Boolean);
    const required = params.filter(p => !p.includes('?:'));
    const args = required.map(param => {
      const type = param.split(':')[1]?.trim();
      const bound = type && /^\w+$/.test(type) && generic.startsWith(type + ' extends ')
        ? generic.slice(type.length + 9).trim() : type;
      if (bound === 'string') return /^(?:char|character)\s*:/i.test(param) ? 'a' : 'Hello World';
      if (bound === 'number') return 1;
      if (/^(?:readonly )?(?:number\[\]|Array<number>)$/.test(bound)) return [1, 2];
      if (/^(?:readonly )?(?:string\[\]|Array<string>)$/.test(bound)) return ['Hello', 'World'];
    });
    if (required.at(-1)?.startsWith('...') && Array.isArray(args.at(-1))) args.push(...args.pop());
    if (!mutator.test(key ?? name) && args.length && args.length <= 3 && !args.includes(undefined)) row.args = args;
    else row.callable = true;
    rows.push(row);
    if (rows.length === 40) break;
  }
  for (const item of text.matchAll(/(?:^|\n)export\s+(?:declare\s+)?(?:const|class|let)\s+(\w+)/g)) {
    if (rows.length >= 40) break;
    rows.push({ mode, export: item[1], source: 'types:' + path + '#' + item[1] });
  }
  for (const [, key] of aliases) {
    if (rows.length >= 40) break;
    if (!rows.some(row => row.export === key)) rows.push({ mode, export: key, source: 'types:' + path + '#' + key });
  }
  return rows;
}

function variants(row, duration) {
  const { args, mode, export: key, source } = row;
  if (!args?.length || !['number', 'string'].includes(typeof args[0])) return [];
  let inputs = typeof args[0] === 'string' ? strings : numbers;
  if (duration && typeof args[0] === 'string' && /^P[T\d]/.test(args[0]))
    inputs = ['PT0S', 'PT1S', 'PT59S', 'PT60S', 'P1D', 'P1DT2H', 'PT5M30S'];
  else if (duration && typeof args[0] === 'string' && /^\d{4}-\d\d-\d\d$/.test(args[0]))
    inputs = ['1999-12-31', '2000-01-01', '2024-02-29', '2024-03-01'];
  else if (duration && typeof args[0] === 'number')
    inputs = [0, 1, 500, 999, 1000, 59999, 60000, 3600000, 86400000];
  else if (typeof args[0] === 'string' && (row.equals === undefined || typeof row.equals === 'number')) {
    const unit = /^-?\d+(?:\.\d+)?( *(?:[kmgtp]i?b|ms|s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|weeks?|years?))$/i.exec(args[0]);
    if (unit) inputs = [0, 0.5, 1, 2, 9, 10, 59, 60, 999, 1000, 1023, 1024].map(n => n + unit[1]);
  }
  return inputs.map(value => ({
    mode, export: key, receiver: row.receiver, source: 'boundary:' + source, args: [value, ...args.slice(1)], aliases: row.aliases,
  }));
}

// Opt-in for APIs that promise equivalent decimal strings. Keep one operand variable at a time.
function* decimalCases(examples) {
  for (const row of examples) {
    if (typeof row.equals !== 'number') continue;
    for (const [i, n] of row.args.entries()) {
      if (typeof n !== 'number' || !Number.isFinite(n) || Number.isInteger(n)) continue;
      const exponent = n.toExponential();
      yield row;
      for (const value of [String(n), exponent, exponent.toUpperCase()]) {
        const args = row.args.with(i, value);
        yield { ...row, args, source: 'decimal:' + row.source };
      }
    }
  }
}

export function rootModes(manifest) {
  const entry = manifest.exports?.['.'] ?? manifest.exports;
  if (entry?.import && entry?.require) return ['import', 'require'];
  return [manifest.type === 'module' || entry?.import ? 'import' : 'require'];
}

export function generate({ manifest, files }, sha256, decimalStrings = false, auto = false, surface = [], scenarios = []) {
  const [mode, other] = rootModes(manifest);
  const checks = [];
  const seen = new Set();
  const answers = new Map();
  const keyOf = row => JSON.stringify([row.mode, row.receiver, row.export, row.args, row.aliases, row.inverse, row.callable, row.setup]);
  let budget = 60000;
  function add(row) {
    const id = keyOf(row);
    if (seen.has(id) || checks.length >= 80) return false;
    // Derived calls can match documented answers outside the selected examples.
    const check = answers.get(id) ?? row;
    const bytes = Buffer.byteLength(JSON.stringify(check, null, 2).replace(/\n/g, '\n    '));
    if (bytes > Math.min(2048, budget)) return false;
    seen.add(id);
    checks.push(check);
    budget -= bytes + 1;
    return true;
  }
  add({ mode, source: 'manifest:root' });
  if (other) add({ mode: other, source: 'manifest:require' });

  const path = [...files.keys()].find(p => /^readme(?:\.(md|markdown))?$/i.test(p));
  const markdown = path ? files.get(path).subarray(0, 262144).toString('utf8') : '';
  const usage = markdown.split(/^#{1,6}\s*(?:change\s*log|release notes|known issues|history)\b/im)[0];
  const typed = declarations(manifest, files, mode);
  const parsed = readmeChecks(manifest.name, usage, { mode, typed, decimalStrings, auto })
    .filter(row => !mutator.test(row.export ?? '') || documentedAddition(row));
  const context = documentedInputs(usage, files, parsed);
  const semantic = decimalStrings ? undefined : versionCases(context.examples);
  const examples = semantic?.examples ?? context.examples;
  const suite = { schema: 'proofship.suite.v1', package: manifest.name, baselineSha256: sha256, checks };
  const seeds = new Map();
  for (const row of [...examples, ...typed]) {
    if (row.args?.length && !row.setup && !mutator.test(row.export ?? '') && !row.source.startsWith('conditional:') &&
        !context.handled.has(row) && !semantic?.handles(row)) {
      const id = JSON.stringify([row.mode, row.receiver, row.export, typeof row.args[0]]);
      if (!seeds.has(id) || row.args.length < seeds.get(id).args.length) seeds.set(id, row);
    }
  }
  // A usage-only example can precede the same call with a documented result.
  const explicit = row => /^(?:duration:)?README:/.test(row.source);
  for (const row of examples) {
    if (!Object.hasOwn(row, 'equals')) continue;
    const id = keyOf(row);
    const prior = answers.get(id);
    if (!prior || (!explicit(prior) && explicit(row))) {
      answers.set(id, row);
    } else if (explicit(prior) && explicit(row)) {
      if (!isDeepStrictEqual(prior.equals, row.equals))
        throw Error('Conflicting README answers at ' + prior.source + ' and ' + row.source + '.');
      if (!prior.returns && row.returns) answers.set(id, row);
    }
  }
  if (decimalStrings) {
    let hasVariant = false;
    for (const row of decimalCases(answers.values())) {
      const prior = answers.get(keyOf(row));
      if (prior && !isDeepStrictEqual(prior.equals, row.equals)) throw Error('Conflicting decimal expectations.');
      if (add(row) && row.source.startsWith('decimal:')) hasVariant = true;
      if (checks.length === 80) break;
    }
    if (!hasVariant) throw Error('No usable decimal examples with numeric expectations.');
    validateChecks(checks, true);
    return suite;
  }
  const priority = row => !Object.hasOwn(row, 'equals') ? 2 : explicit(row) ? 0 : 1;
  const selected = examples.length > 32 ? examples.toSorted((a, b) => priority(a) - priority(b)) : examples;
  const evidence = { name: manifest.name, markdown: usage, examples };
  const rules = [...inferRules(evidence), ...valueRules(evidence), ...(auto ? oracles(evidence) : []),
    ...(auto ? mathReference(usage, surface, examples).filter(eligible) : []),
    ...(auto ? textReference(usage, surface, examples, manifest.name).filter(eligible) : []),
    ...(surface.length ? referenceChecks(usage, surface, examples).filter(eligible) : [])];
  for (const row of scenarios) {
    if (!Object.hasOwn(row, 'equals')) continue;
    const prior = answers.get(keyOf(row));
    if (prior && !isDeepStrictEqual(prior.equals, row.equals))
      throw Error('Conflicting examples at ' + prior.source + ' and ' + row.source + '.');
    if (!prior) answers.set(keyOf(row), row);
  }
  for (const row of rules) {
    const prior = answers.get(keyOf(row));
    if (prior && /^oracle:(text|math):/.test(row.source) && !isDeepStrictEqual(prior.equals, row.equals))
      throw Error('Conflicting reference and example at ' + row.source + ' and ' + prior.source + '.');
    if (!prior) answers.set(keyOf(row), row);
  }
  for (const row of selected.slice(0, 32)) add(row);
  for (const row of rules) add(row);
  for (const row of scenarios)
    add(Object.hasOwn(row, 'equals') ? row : { ...row, source: 'explore:' + row.source });
  for (const row of typed.slice(0, 24)) add(row);
  for (const row of semantic?.variants ?? []) add(row);
  for (const row of context.extra) add(row);
  const families = [];
  for (const [key, inverse] of [['encode', 'decode'], ['escape', 'unescape'], ['encodeXML', 'decodeXML']]) {
    const api = [...examples, ...typed];
    const found = api.find(row => row.export === key);
    if (!found || !api.some(row => row.export === inverse && row.mode === found.mode && row.receiver === found.receiver)) continue;
    families.push(strings.map(value => ({
      mode: found.mode, receiver: found.receiver, export: key, inverse, args: [value], equals: value, source: 'roundtrip:' + key,
    })));
  }
  families.push(...Array.from(seeds.values(), row => variants(row, context.duration)));
  for (let i = 0; i < Math.max(strings.length, numbers.length) && checks.length < 80; i++)
    for (const family of families) if (family[i]) add(family[i]);
  validateChecks(checks, true);
  return suite;
}
