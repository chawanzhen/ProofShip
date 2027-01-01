// The introduction identifies the operation. Later headings can confirm the
// order of parameters, but cannot supply the operation themselves.
function description(markdown) {
  const lines = markdown.split(/\r\n?|\n/);
  const intro = [], signatures = [];
  let title = false, section = false, fence;
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim().replace(/^> ?/, '');
    if (fence) {
      if (line.startsWith(fence) && /^(?:`+|~+)$/.test(line)) fence = undefined;
      continue;
    }
    if (/^(?: {4}|\t)/.test(raw) || !line) continue;
    fence = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) continue;
    if (line.length > 2048) return;
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (section || heading) {
      const signature = /^(?:#{1,6}\s+)?(`?)[$\w]+\(([^()]*)\)\1(?:\s+#+)?$/.exec(line);
      if (signature) signatures.push(signature[2].toLowerCase().replace(/\s/g, ''));
    }
    if (heading || /^[-=]+$/.test(line)) {
      if (heading?.[1] === '#' && !title && !intro.length && !section &&
          !/^(?:related|examples?|usage|history|alternatives?|changelog)\b/i.test(heading[2])) title = true;
      else section = true;
      continue;
    }
    if (!section && !title && !intro.length && /^=+\s*$/.test(lines[i + 1] ?? '')) {
      title = true;
      lines[i + 1] = '';
      continue;
    }
    if (section) {
      if (/^(?:only|except|never|throws?|does not|unsupported|restricted|returns? `?false`? (?:if|when)|(?:it |this function )?(?:accepts?|supports?|counts?|returns?) only)\b/i.test(line)) return;
      continue;
    }
    if (/^(?:\[?!\[[^\]]*\](?:\[[^\]]*\]|\([^)]*\))\]?(?:\[[^\]]*\]|\([^)]*\))?\s*)+$/.test(line)) continue;
    if (/^please (?:consider |support |star )/i.test(line)) continue;
    intro.push(line.replace(/`(true|null|false)`/gi, '$1').toLowerCase());
  }
  if (fence) return;
  let text = intro.join(' ').replace(/\s+/g, ' ').replace(/\.$/, '');
  // Allow a short author aside only if it does not qualify the contract.
  if (!/\b(?:not|except|only|never|throws?|returns?|unless|instead|must)\b/.test(text))
    text = text.replace(/\. (?:it'?s|this (?:module|package) is) (?:as |very )?simple\b[^.!?]{0,160}$/, '');
  return { text, signatures };
}

const unary = values => values.map(value => [value]);
const words = s => typeof s === 'string' && /^[A-Za-z][a-z]*(?: [A-Za-z][a-z]*)*$/.test(s);
const capitalize = s => s[0].toUpperCase() + s.slice(1);

const rules = [
  {
    name: 'object', arity: 1,
    description: /^(?:returns? true (?:if|when)|checks? (?:if|whether)) (?:the |a )?(?:value|input) is an object and not (?:an )?array or null$/,
    solve: x => x !== null && typeof x === 'object' && !Array.isArray(x),
    inputs: () => unary([{}, [], null, { length: 1 }, [0], { a: [] }, '', 'text', 0, 1, true, false]),
  },
  {
    name: 'clamp', arity: 3,
    description: /^clamps? (?:a |the )?(?:value|number) between two (?:other )?(?:values|numbers|bounds)(?:\. (?:it'?s |this (?:module|package) is )?(?:(?:very|pretty|really|that|quite|super) )?simple(?: (?:module|package))?!?)?$/,
    solve: (x, lo, hi) => [x, lo, hi].every(Number.isSafeInteger) && lo < hi
      ? Math.min(hi, Math.max(lo, x)) : undefined,
    inputs: () => [[0, 4], [-3, 2]].flatMap(([lo, hi]) =>
      [lo - 1, hi + 1, lo, hi, lo + 1, hi - 1].map(x => [x, lo, hi])),
  },
  {
    name: 'identifier', arity: 1,
    description: /^converts? (?:a |the )?string of words (?:to|into) a javascript identifier$/,
    solve: s => words(s) ? s.split(' ').map(capitalize).join('') : undefined,
    witness: s => s.includes(' ') && s.length <= 128,
    // Preserve the example's number of words and capitalization pattern.
    inputs: s => unary(['blue', 'river', 'north', 'field'].map((_, offset, list) =>
      s.split(' ').map((word, i) => {
        const next = list[(i + offset) % list.length];
        return /^[A-Z]/.test(word) ? capitalize(next) : next;
      }).join(' '))),
  },
  {
    name: 'word-count', arity: 1,
    description: /^word count (?:in respect of|for) cjk characters$/,
    solve: s => typeof s === 'string' && /^(?:[a-z]+|\p{Script=Han}+)(?: (?:[a-z]+|\p{Script=Han}+))*$/iu.test(s)
      ? s.match(/[a-z]+|\p{Script=Han}/giu).length : undefined,
    witness: s => (s.match(/[a-z]+/gi) ?? []).length >= 2,
    inputs: () => unary(['sky', 'green hill', 'red blue green', 'one two three four', 'oak pine oak']),
  },
];

// A formatted number in an unquoted comment is ambiguous on its own. Require
// an explicit grouping description and two distinct corroborating examples.
function grouping(markdown, entries, examples) {
  if (entries.length !== 1 || ![1, 2].includes(entries[0].arity)) return [];
  const { mode, export: key } = entries[0];
  const lines = markdown.split(/\r\n?|\n/);
  const comma = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const seen = new Set();
  for (const c of examples) {
    if (c.mode !== mode || c.export !== key || !c.args || c.setup || c.project ||
        c.receiver || c.aliases || c.inverse || !/^README:L\d+$/.test(c.source)) return [];
    const [n] = c.args;
    if (c.args.length !== 1 || !Number.isSafeInteger(n) || n < 1000) continue;
    const line = lines[Number(c.source.slice(8)) - 1];
    const answer = Object.hasOwn(c, 'equals') ? c.equals : /\/\/\s*=>\s*([1-9]\d{0,2}(?:,\d{3})+)\s*$/.exec(line)?.[1];
    if (answer !== comma(n)) return [];
    seen.add(n);
  }
  if (seen.size < 2) return [];
  return [1000, 1001, 9999, 10000, 999999, 1000000].map(n => ({
    mode, ...(key ? { export: key } : {}), args: [n], equals: comma(n), source: 'oracle:reference:grouping',
  }));
}

export function referenceChecks(markdown, surface, checks) {
  const docs = description(markdown);
  if (!docs) return [];
  const examples = checks.filter(r => /^(?:(?:inferred|conditional):)*README:L\d+$/.test(r.source));
  if (/^(?:a (?:micro |small )?(?:javascript )?library for )?format(?:s|ting)? numbers with (?:a )?thousands? separators?$/.test(docs.text))
    return grouping(markdown, surface, examples);
  const rule = rules.find(r => r.description.test(docs.text));
  if (!rule) return [];
  for (const r of examples) {
    if (!Array.isArray(r.args) || r.receiver || r.project ||
      r.setup || r.aliases || r.inverse || r.source.startsWith('conditional:')) return [];
    if (rule.name === 'object' && !r.args.length && !Object.hasOwn(r, 'equals')) continue;
    if (r.args.length !== rule.arity) return [];
    const value = rule.solve(...r.args);
    if (value === undefined || (Object.hasOwn(r, 'equals') && value !== r.equals)) return [];
  }
  if (rule.name === 'clamp') {
    const order = /^(?:value|number|num|x|n),(?:a,b|lo,hi|low,high|min,max|minimum,maximum|lower,upper)$/;
    if (docs.signatures.some(s => !order.test(s))) return [];
  }
  const result = [];
  // Some CommonJS utilities document the default ESM import. Re-check only
  // arguments from that documented call, never assume identical loader results.
  if (rule.name === 'object' && surface.length === 1 && surface[0].mode === 'require' &&
      surface[0].export === undefined && surface[0].arity === 1) {
    for (const c of examples) if (c.mode === 'import' && c.export === 'default' && c.args.length === 1)
      result.push({ ...c, source: 'oracle:reference:object', equals: rule.solve(c.args[0]) });
  }
  for (const [mode, entries] of Map.groupBy(surface, row => row.mode)) {
    const [{ arity, export: key }] = entries;
    if (entries.length !== 1 || arity !== rule.arity || (mode === 'import' && !key)) continue;
    const local = examples.filter(r => r.mode === mode);
    if (local.some(r => r.export !== key)) continue;
    if (rule.name === 'clamp' && !docs.signatures.length && !local.some(({ args: [x, lo, hi], equals, source }) =>
      source.startsWith('README:') && equals !== undefined && (x < lo || x > hi))) continue;
    const witness = rule.witness && local.find(r =>
      /^README:L/.test(r.source) && Object.hasOwn(r, 'equals') && rule.witness(...r.args));
    if (rule.witness && !witness) continue;
    for (const args of rule.inputs(witness?.args[0])) {
      const row = { mode, args, equals: rule.solve(...args), source: 'oracle:reference:' + rule.name };
      if (key !== undefined) row.export = key;
      result.push(row);
    }
  }
  return result.slice(0, 24);
}
