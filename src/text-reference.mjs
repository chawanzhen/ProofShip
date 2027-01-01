import { isDeepStrictEqual } from 'node:util';

function evidence(markdown) {
  const lines = markdown.split(/\r\n?|\n/);
  const intro = [], body = [], blocks = [];
  let title = false, section = false, fence;
  for (const [i, raw] of lines.entries()) {
    if (raw.length > 2048 || raw.includes('<!--')) return;
    const line = raw.trim().replace(/^> ?/, '');
    if (fence) {
      if (line === fence) fence = undefined;
      else blocks.at(-1).push(line);
      continue;
    }
    if (!line) continue;
    if (/^(?:    |\t)/.test(raw)) {
      if (!section) return;
      continue;
    }
    fence = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (!section) return;
      blocks.push([]);
      continue;
    }
    if (/^\[!\[[^\]]*\](?:\[[^\]]*\]|\([^)]*\))\](?:\[[^\]]*\]|\([^)]*\))$/.test(line)) continue;
    if (/^#{1,6} /.test(line) || /^=+$/.test(lines[i + 1] ?? '')) {
      if (!title && !section && !intro.length && !/^(?:# )?(?:related|examples?|usage|history|alternatives?)\b/i.test(line)
          && !/^##/.test(line)) {
        title = true;
        if (!line.startsWith('#')) lines[i + 1] = '';
        continue;
      }
      section = true;
    }
    if (section && /^(?:except|only|never|does not|throws?|unsupported|restricted|returns? `?false`? (?:if|when)|(?:it )?(?:returns?|accepts?|supports?) only)\b/i.test(line)) return;
    (section ? body : intro).push(line);
  }
  if (!fence) return { intro: intro.join(' ').replace(/\s+/g, ' ').replace(/\.$/, ''), body, blocks };
}

function newline(s) {
  const count = s.split('\n').length - 1;
  const windows = s.split('\r\n').length - 1;
  if (windows * 2 !== count) return windows * 2 > count ? '\r\n' : '\n';
}

function subsequence(query, data) {
  let i = 0;
  for (const c of data) if (query[i] === c) i++;
  return i === query.length;
}

function fuzzyWitness({ body, blocks }) {
  const heading = body.map(line => /^#{1,6} `?(\w+)\(query,\s*data\)`?$/.exec(line)).filter(Boolean);
  if (heading.length !== 1) return false;
  let gaps = false, repeated = false;
  for (const block of blocks) for (const line of block) {
    if (!line.startsWith(heading[0][1] + '(')) continue;
    const matched = /^\w+\((['"])([a-z]+)\1,\s*(['"])([a-z]+)\3\);?\s*\/\/\s*(?:<-|=>)?\s*(true|false)$/.exec(line);
    if (!matched) return false;
    const [, , q, , s, answer] = matched;
    if (subsequence(q, s) !== (answer === 'true')) return false;
    if (answer === 'true' && !s.includes(q)) gaps = true;
    if (answer === 'false' && [...q].some(c => s.includes(c) && q.split(c).length > s.split(c).length)) repeated = true;
  }
  return gaps && repeated;
}

function binding({ blocks }, name) {
  return blocks.some(lines => lines.some((line, i) => {
    const decl = /^(?:const|let|var)\s+(\w+)\s*=\s*require\((['"])([\w@./-]+)\2\)[;,]?$/.exec(line);
    return decl && decl[3] === name && lines.slice(i + 1).some(call => /^(?:console\.\w+\()?(\w+)\(/.exec(call)?.[1] === decl[1]);
  }));
}

const unary = strings => strings.map(s => [s]);
const rules = [
  {
    name: 'whitespace', purpose: /^replace multiple whitespace characters with a single space$/i,
    solve: s => s.replace(/\s+/g, ' '),
    inputs: rows => rows.some(([s]) => /\s{2}/.test(s))
      ? unary(['one  two', '  dawn', 'dusk   ', 'a   b  c', 'a\t b', 'x\n\ty', 'a\r\nb', 'word', '  a  b  ']) : [],
  },
  {
    name: 'final-lf', purpose: /^remove (?:final|trailing) line feeds from a string$/i,
    solve: s => s.replace(/\n+$/, ''),
    inputs: rows => rows.some(([s]) => s.endsWith('\n'))
      ? unary(['north\n', 'sea\n\n\n', 'a\nb\n\n', 'a\n\nb', '\na\n', 'a \n', 'b\n ', 'book']) : [],
  },
  {
    name: 'newline', purpose: /^detect the dominant (?:newline character|line ending) (?:of|in) a string$/i,
    solve: newline,
    inputs: rows => rows.some(([s]) => s.includes('\n'))
      ? unary(['a\nb', 'a\r\nb', 'a\r\nb\nc\r\nd', 'a\nb\r\nc\nd', 'a\nb\r\nc\r\n', 'a\r\nb\nc\n']) : [],
  },
  {
    name: 'case', purpose: /^remove (?:any )?existing casing from a string(?:\. part of (?:the |a )?series of \[case\] helpers)?$/i,
    solve: s => (s.includes(' ') ? s : s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ')).toLowerCase(),
    inputs: rows => [
      [/^[a-z]+[A-Z][a-z]+$/, 'blueMoon', 'longGreenField'],
      [/^[a-z]+_[a-z]+$/, 'blue_moon', 'long_green_field'],
      [/^[a-z]+-[a-z]+$/, 'blue-moon', 'long-green-field'],
      [/^[A-Z][a-z]+ [a-zA-Z ]+$/, 'Blue Moon', 'Green field'],
    ].flatMap(([pattern, ...values]) => rows.some(([s]) => pattern.test(s)) ? unary(values) : []),
  },
  {
    name: 'subsequence', purpose: /^fuzzy search in javascript(?:\.? fuzzy searching allows for flexibly matching a string with partial input(?:, useful for [\w ]+)?)?$/i,
    solve: subsequence, witness: fuzzyWitness,
    inputs: () => [['spn', 'spoon'], ['oo', 'spoon'], ['ooo', 'spoon'], ['oon', 'spoon'],
      ['spoon', 'spoon'], ['too', 'spoon'], ['cap', 'clasp'], ['xx', 'clasp'], ['apples', 'apple']],
  },
  {
    name: 'deep-equality',
    purpose: /^(?:compare two objects for deep equality|node's `assert\.deepequal\(\) algorithm` as a standalone module(?:\. exactly like [^`]+ except for the fact that `\w+\(NaN, NaN\) === true`\.(?: this module is around .+ than wrapping `assert\.deepEqual\(\)` in a `try\/catch`)?)?)$/i,
    solve: (a, b) => isDeepStrictEqual(a, b), witness: binding,
    inputs: () => [
      [{}, {}], [{ n: 1 }, { n: 2 }], [{ a: 1, b: 2 }, { b: 2, a: 1 }],
      [{ a: 1 }, { b: 1 }], [{ a: 1 }, { a: 1, b: 2 }], [{ a: 1, b: 2 }, { a: 1 }],
      [{ v: [1, 2] }, { v: [2, 1] }], [{ v: [1] }, { v: [1, 2] }],
      [{ k: [{ n: 2 }] }, { k: [{ n: 2 }] }], [{ k: [{ n: 2 }] }, { k: [{ n: 3 }] }],
    ],
  },
  {
    name: 'regexp', purpose: /^escapes? the (?:regexp|regular expression) special characters ("[^\w\s]"(?:, (?:and )?"[^\w\s]")+) in (?:a )?string$/i,
    witness: binding,
    solve: s => s.replace(/[\\^$.*+?()[\]{}|/:!=]/g, '\\$&'),
    inputs: (_, match) => {
      const marks = Array.from(match[1].matchAll(/"(.)"/g), m => m[1]);
      if (marks.some(c => !'\\^$.*+?()[]{}|/:!='.includes(c))) return [];
      return unary(['text', ...marks.map(c => 'a' + c + 'b' + c), marks.join('')]);
    },
  },
];

export function textReference(markdown, surface, examples, name) {
  const docs = evidence(markdown);
  if (!docs) return [];
  const rule = rules.find(r => r.purpose.test(docs.intro));
  if (!rule) return [];
  const rows = examples.filter(r => /^(?:(?:conditional|inferred):)*README:L\d+$/.test(r.source));
  const claims = [];
  for (const r of rows) {
    if (r.setup || r.receiver || r.inverse || r.project || r.aliases || r.source.includes('conditional:') ||
        (r.returns && r.returns !== 'sync') || !Array.isArray(r.args) || r.args.length !== rule.solve.length ||
        (rule.name !== 'deep-equality' && r.args.some(s => typeof s !== 'string'))) return [];
    if (Object.hasOwn(r, 'equals')) {
      if (rule.solve(...r.args) !== r.equals) return [];
      if (r.source.startsWith('README:')) claims.push(r.args);
    }
  }
  if (rule.witness && !rule.witness(docs, name)) return [];
  if (rule.witness === binding && rows.some(r => r.mode !== 'require' || r.export !== undefined)) return [];
  const target = rows[0] ?? { mode: 'require' };
  const { mode, export: key } = target;
  if (!['import', 'require'].includes(mode) || (mode === 'import' && !key)
      || rows.some(r => r.mode !== mode || r.export !== key)) return [];
  const entries = surface.filter(s => s.mode === mode && s.export === key);
  if (entries.length !== 1 || entries[0].arity !== rule.solve.length) return [];
  if (!claims.length && (mode !== 'require' || key || surface.filter(s => s.mode === mode).length !== 1)) return [];
  return rule.inputs(claims, rule.purpose.exec(docs.intro)).slice(0, 24).map(args => ({
    mode, ...(key ? { export: key } : {}), args, equals: rule.solve(...args), source: 'oracle:text:' + rule.name,
  }));
}
