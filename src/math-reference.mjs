import { isDeepStrictEqual } from 'node:util';

function prose(markdown) {
  const intro = [], rest = [];
  let section = false, fence, title;
  for (const raw of markdown.split(/\r\n?|\n/)) {
    const s = raw.trim().replace(/^> ?/, '').toLowerCase();
    if (fence) {
      if (s.startsWith(fence) && /^(?:`+|~+)$/.test(s)) fence = undefined;
      continue;
    }
    if (!s || /^(?: {4}|\t)/.test(raw)) continue;
    if (s.length > 2048) return;
    fence = /^(`{3,}|~{3,})/.exec(s)?.[1];
    if (fence || /^\[?!\[|^\[[^\]]+\]: https?:\/\//.test(s)) continue;
    if (/^# /.test(s) && !title && !intro.length && !section && !/^# (?:related|examples?|usage|history)\b/.test(s)) {
      title = true;
      continue;
    }
    if (/^#{1,6} /.test(s)) section = true;
    (section ? rest : intro).push(s);
  }
  if (fence) return;
  const body = rest.join('\n');
  const restrictions = body.replace(/^(?:`\w+`|it) does not (?:check|validate) (?:if |whether )?(?:the )?array is sorted, [^.\n]{1,140}\./gm, '');
  if (/\b(?:only|except|never|unless|instead|throws?|unsupported|restricted|excludes?|must|rounded|descending|weighted|reverse[ds]?|not|doesn't|rejects?|fails?|limits?|special cases?)\b/.test(restrictions)) return;
  return { intro: intro.join(' ').replace(/\s+/g, ' ').replace(/\.$/, ''), body };
}

const unary = values => values.map(x => [x]);
const hasAnswer = c => Object.hasOwn(c, 'equals');
const integer = Number.isSafeInteger;

function format(n, separator = ',', decimal = '.') {
  if (!['.', ','].includes(separator) || ![',', '.'].includes(decimal)) return;
  if (typeof n !== 'string' && !Number.isFinite(n)) return;
  const [whole, fraction, ...extra] = String(n).split(decimal);
  if (!/^-?\d{1,15}$/.test(whole) || extra.length || (fraction !== undefined && !/^\d+$/.test(fraction))) return;
  return whole.replace(/\B(?=(\d{3})+$)/g, separator) + (fraction === undefined ? '' : decimal + fraction);
}

const rules = [
  {
    name: 'grouping', arities: [1, 2, 3],
    matches: ({ intro, body }) => /^formats? numbers with (?:comma thousands separators?|commas)$/.test(intro) ||
      (!intro && /^\* \{string\} comma formatted number$/m.test(body) &&
        /^#{2,6} \w+\(number, \[separator=','\], \[decimal\w*='\.'\]\)$/m.test(body)),
    solve: format,
    inputs(calls) {
      const signed = calls.filter(c => c.args.length === 1 && integer(c.args[0]) && hasAnswer(c));
      if (!signed.some(c => c.args[0] >= 1000) || !signed.some(c => c.args[0] <= -1000)) return [];
      return unary([99, 999, 1000, 1234, 10005, 987654, 1000000, 12003456].flatMap(n => [n, -n]));
    },
  },
  {
    name: 'positive-integer', arities: [1],
    matches: ({ intro }) => /^(?:checks? (?:if|whether)|returns? true (?:if|when)) (?:the |a )?(?:input|value|number) is a (?:positive integer|natural number)$/.test(intro),
    solve: n => Number.isFinite(n) ? integer(n) && n > 0 : undefined,
    inputs: calls => calls.some(c => c.args[0] === 0 && c.equals === false) &&
      calls.some(c => c.equals === true) ? unary([-7, -1, 0, 1, 2, 11, 0.5, 2.5]) : [],
  },
  {
    name: 'hex-rgb', arities: [1],
    matches: ({ intro }) => /^converts? (?:a )?(?:colou?r )?hex(?:adecimal)? (?:colou?r|value) to rgb(?: array)?$/.test(intro),
    solve: s => typeof s === 'string' && /^#?[\da-f]{6}$/i.test(s)
      ? s.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16)) : undefined,
    inputs(calls) {
      const sample = calls.find(c => hasAnswer(c) && new Set(c.equals).size === 3);
      if (!sample) return [];
      const prefix = sample.args[0].startsWith('#') ? '#' : '';
      return unary(['000000', '01020f', 'ff0000', '00ff00', '0000ff', 'abcdef', 'ffffff'].map(s => prefix + s));
    },
  },
  {
    name: 'chunks', arities: [2],
    matches: ({ intro }) => /^(?:a (?:tiny |small )?module that )?(?:turns?|splits?|divides?) (?:your |an |the )?array into chunks of (?:n-size|size n)$/.test(intro),
    solve: (a, n) => Array.isArray(a) && integer(n) && n > 0 && a.length > 0 && a.length % n === 0
      ? Array.from({ length: a.length / n }, (_, i) => a.slice(i * n, (i + 1) * n)) : undefined,
    inputs: calls => calls.some(c => hasAnswer(c) && c.args[1] > 1 && c.equals.length > 1)
      ? [1, 2, 3, 4].flatMap(n => [1, 2, 3].map(k => [Array.from({ length: n * k }, (_, i) => i + 1), n])) : [],
  },
  {
    name: 'quantile', arities: [2],
    matches: ({ intro, body }) => /^(?:computes?|calculates?|returns?) (?:a |the )?quantile (?:for|of) (?:a )?sorted array of numbers(?:\. (?:it )?do(?:es)?n'?t do anything else(?:\. (?:very |extremely )?(?:easy|simple))?)?$/.test(intro) &&
      !/\b(?:nearest|interpolation|exclusive|percent|percentile)\b|\((?:p|probability|q),/m.test(body),
    solve(a, p) {
      if (!Array.isArray(a) || !a.length || !a.every((v, i) => Number.isFinite(v) && (!i || a[i - 1] <= v)) ||
          !Number.isFinite(p) || p < 0 || p > 1) return;
      if (p === 0 || p === 1) return p ? a.at(-1) : a[0];
      if (p === 0.5 && a.length % 2) return a[(a.length - 1) / 2];
      return null;
    },
    inputs: () => [[1, 2, 7], [-8, -3, 0, 4, 9], [2, 2, 2, 4, 6], [3, 7, 12, 16, 19, 21, 23]]
      .flatMap(a => [0.5, 0, 1].map(p => [a, p])),
  },
];

export function mathReference(markdown, surface, examples) {
  const docs = prose(markdown);
  if (!docs) return [];
  const rule = rules.find(r => r.matches(docs));
  if (!rule) return [];
  const candidates = surface.filter(e => rule.arities.includes(e.arity) &&
    (rule.name !== 'grouping' || !e.export || e.export === 'default' || surface.length === 1));
  if (candidates.length !== 1) return [];
  const [{ mode, export: key }] = candidates;
  if (!['require', 'import'].includes(mode) || (mode === 'import' && !key)) return [];
  const calls = examples.filter(c => c.mode === mode && c.export === key);
  if (!calls.length || examples.length >= 80) return [];
  if (surface.length > 1 && !['chunks', 'grouping'].includes(rule.name)) return [];
  if (surface.length > 1 && surface.some(e => e !== candidates[0] &&
      (e.mode !== mode || !e.export || !docs.body.split('\n').some(line =>
        line.replace(/^#{2,6} /, '').startsWith(e.export.toLowerCase() + '('))))) return [];
  if (examples.some(c => c.mode !== mode || !surface.some(e => e.export === c.export))) return [];
  for (const c of calls) {
    if (!/^README:L\d+$/.test(c.source) || !Array.isArray(c.args) || !rule.arities.includes(c.args.length) ||
        c.setup || c.receiver || c.project || c.aliases || c.inverse) return [];
    const expected = rule.solve(...c.args);
    if (expected === undefined || (hasAnswer(c) && (expected === null || !isDeepStrictEqual(expected, c.equals)))) return [];
  }
  return rule.inputs(calls).slice(0, 24).map(args => ({
    mode, ...(key !== undefined ? { export: key } : {}), args, equals: rule.solve(...args), source: 'oracle:math:' + rule.name,
  }));
}

// A speculative nonpositive or fractional step may never advance a slicing loop.
// Keep contracts and explicit consumer calls intact.
export function chunkDomain(checks) {
  const chunks = checks.filter(c => c.source === 'oracle:math:chunks');
  return c => {
    if (!/^(?:explore:(?:edge|feedback|constraint:|path:)|boundary:)/.test(c.source) ||
        Object.hasOwn(c, 'equals') || !chunks.some(x => x.mode === c.mode && x.export === c.export)) return true;
    const [sequence, size] = c.args;
    if (!sequence?.length || c.args.length < 2) return true;
    return Number.isSafeInteger(size) && size > 0;
  };
}
