import { isDeepStrictEqual } from 'node:util';
import { declaration } from './readme.mjs';

// Standard unit costs. Restrict evidence and probes to BMP text to avoid
// assuming whether a library counts code units or Unicode code points.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++)
      next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (a[i] === b[j] ? 0 : 1)));
    row = next;
  }
  return row[b.length];
}

function merge(left, right) {
  if (Array.isArray(left) && Array.isArray(right)) return left.concat(right);
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return right;
  const result = { ...left };
  for (const [key, value] of Object.entries(right)) result[key] = merge(left[key], value);
  return result;
}

// A nonliteral usage can still show which function is called. Keep variable
// calls inside their own fence. Only unambiguous imports can back API headings.
function documentation(name, markdown) {
  const lines = markdown.split(/\r\n?|\n/).map(s => s.trim());
  const imports = new Map();
  let fence, bindings, copy;
  for (const [i, line] of lines.entries()) {
    if (!fence) {
      const open = /^(`{3,}|~{3,})\s*(\S*)/.exec(line);
      if (!open) continue;
      fence = open[1];
      if (/^(?:[cm]?js|javascript|ts|typescript)?$/i.test(open[2])) bindings = new Map();
      lines[i] = '';
      continue;
    }
    lines[i] = '';
    if (line.startsWith(fence) && /^[`~]+$/.test(line)) {
      fence = bindings = undefined;
      continue;
    }
    if (!bindings || line.startsWith('//')) continue;
    if (line.length > 8192 || /\/\*|`/.test(line)) {
      bindings = undefined;
      continue;
    }
    const declared = new Map();
    if (declaration(line, name, declared)) {
      for (const [alias, target] of declared) {
        bindings.set(alias, bindings.has(alias) ? null : target);
        if (imports.has(alias) && !isDeepStrictEqual(imports.get(alias), target)) imports.set(alias, null);
        else imports.set(alias, target);
      }
      continue;
    }
    const call = /^(?:(?:const|let|var)\s+[$\w]+\s*=\s*)?([$\w]+)\(\s*([$\w]+)\s*\)\s*;?\s*(?:\/\/.*)?$/.exec(line);
    const target = call && bindings.get(call[1]);
    if (target?.mode && target.key !== '*' && !copy && bindings.get(call[2]) === 'container')
      copy = { mode: target.mode, export: target.key, source: 'README:L' + (i + 1) };
    const assign = /^(?:(?:const|let|var)\s+)?([$\w]+)\s*=(?!=|>)\s*([[{])?/.exec(line);
    if (assign) bindings.set(assign[1], assign[2] && !bindings.has(assign[1]) ? 'container' : null);
  }
  return { lines, imports, copy };
}

export function valueRules({ name, markdown, examples }) {
  const { lines, imports, copy } = documentation(name, markdown);
  const intro = lines.join('\n').split(/^#{1,6}\s+(?:usage|examples?|api|benchmarks?|performance|related)\b/im)[0]
    .split('\n').filter(line => !/\b(?:not|without|instead of|unlike|never)\b/i.test(line)).join('\n');
  const direct = examples.filter(row => !row.setup && /^README:L\d+$/.test(row.source));
  const api = row => JSON.stringify([row.mode, row.export, row.receiver]);
  const checks = [];
  const emitted = new Set();
  function add(family, seed, inputs, solve) {
    if (emitted.has(api(seed))) return;
    emitted.add(api(seed));
    const { mode, export: key, receiver, source } = seed;
    for (const args of inputs) checks.push({
      mode, export: key, receiver, args, equals: solve(...args), source: 'rule:' + family + ':' + source,
    });
  }

  if (/\bdeep(?:ly)? equal(?:ity)?\b/i.test(intro) && !/\b(?:loose|coercive|unordered)\b/i.test(intro)) {
    const pairs = direct.filter(r => r.args.length === 2 && typeof r.equals === 'boolean');
    const seed = pairs.find(r => r.equals && r.args[0] && typeof r.args[0] === 'object');
    if (seed && pairs.every(r => api(r) === api(seed) && isDeepStrictEqual(...r.args) === r.equals)) add('json-equal', seed, [
      [1, '1'], [0, false], [null, ''], [[], {}], [null, null], [false, false],
      [{ a: 1, b: 2 }, { b: 2, a: 1 }], [{ a: null }, {}], [{ x: 1 }, { y: 1 }],
      [[1, 2], [2, 1]], [[1], [1, 2]], [{ a: [{ x: 0 }] }, { a: [{ x: false }] }],
      [{ a: [{ x: 1 }] }, { a: [{ x: 2 }] }], [{ a: [{ x: null }] }, { a: [{ x: null }] }],
    ], isDeepStrictEqual);
  }

  if (/\blevenshtein distance\b/i.test(intro) && !/\b(?:damerau|weighted|normalized)\b/i.test(intro)) {
    const pairs = direct.filter(r => r.args.length === 2 && Number.isInteger(r.equals)
      && r.args.every(s => typeof s === 'string' && s.length <= 128 && !/[\ud800-\udfff]/.test(s)));
    const seed = pairs.find(r => r.equals > 0);
    if (seed && pairs.every(r => api(r) === api(seed) && distance(...r.args) === r.equals)) add('levenshtein', seed, [
      ['', ''], ['', 'abcd'], ['abcd', ''], ['equal', 'equal'], ['a', 'A'], ['ab', 'ba'],
      ['中文', '中间文'], ['café', 'cafe'], ['aaab', 'aba'], ['aba', 'aaab'], ['x y', 'xy'],
      ['abc', 'xyz'], ['prefix12tail', 'prefix3tail'], ['a'.repeat(32), 'b'.repeat(33)],
      ['a'.repeat(64) + 'z', 'x' + 'a'.repeat(64)],
    ], distance);
  }

  if (/\bdeep (?:clones?|cop(?:y|ies))\b/i.test(intro) && /\b(?:objects?|arrays?|json)\b/i.test(intro)) {
    const objects = direct.filter(r => r.args.length === 1 && r.args[0] && typeof r.args[0] === 'object');
    const seed = copy ?? objects[0];
    if (seed && objects.every(r => api(r) === api(seed)
      && (!Object.hasOwn(r, 'equals') || isDeepStrictEqual(r.args[0], r.equals)))) add('json-clone', seed, [
      [{}], [[]], [{ a: [0, false, '', null] }], [[{ x: 1 }, { x: 2 }]], [{ a: { b: { c: [] } } }],
      [[[], [false], { z: null }]], [{ '': 1, 'a.b': 2, '文': '字' }], [{ a: {}, b: [], c: -1.25 }],
    ], structuredClone);
  }

  for (const [i, line] of lines.entries()) {
    const heading = /^#{1,6}\s+`?(?:var \w+ = )?([$\w]+)(?:\.(has|gt|gte))?\(\s*([\w$]+),\s*([\w$]+)(?:,\s*\[\w+\])?\)`?$/.exec(line);
    if (!heading) continue;
    const [, alias, method, , second] = heading;
    const target = imports.get(alias);
    if (!target) continue;
    const prose = lines.slice(i + 1, i + 12).join(' ').split('#')[0].replace(/`/g, '').replace(/\s+/g, ' ');
    const seed = { mode: target.mode, export: target.key, source: 'README:L' + (i + 1) };
    if (!method && target.key !== '*' && /\bmerge two objects\b.*\bdeeply\b/i.test(prose)) {
      const pairs = [[{}, {}], [{ a: 1 }, { b: 2 }], [{ a: { x: 1 } }, { a: { y: 2 } }],
        [{ a: { b: { x: 1 } } }, { a: { b: { y: 2 } } }], [{ a: null }, { b: false }]];
      if (/same key/i.test(prose) && prose.includes('value from ' + second + ' will appear'))
        pairs.push([{ a: 1 }, { a: false }], [{ a: { b: 2 } }, { a: { b: null } }]);
      if (/by default,? arrays are merged by concatenat/i.test(prose))
        pairs.push([{ a: [1, 2] }, { a: [2, 3] }], [{ a: [{ x: 1 }] }, { a: [{ y: 2 }] }]);
      add('json-merge', seed, pairs, merge);
    }
    if (!method || !/\bsorted array\b/i.test(intro) || ![undefined, '*', 'default'].includes(target.key)) continue;
    const operator = method === 'gt' ? '>' : '>=';
    if (method === 'has' ? !/check if a value is in the list/i.test(prose) :
      !prose.includes('index of the first value that is ' + operator + '.') || !/not (?:be )?found -1/i.test(prose)) continue;
    seed.receiver = target.key === 'default' ? 'default' : 'module';
    seed.export = method;
    const inputs = [[0], [-4, 0, 3, 7]].flatMap(list => [-5, 0, 1, 3, 7, 8].map(x => [list, x]));
    add('sorted-search', seed, inputs, (list, x) => method === 'has' ? list.includes(x)
      : list.findIndex(n => method === 'gt' ? n > x : n >= x));
  }
  return checks;
}
