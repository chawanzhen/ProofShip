// Only introductory prose or a heading naming the exact export can describe a call.
function descriptions(markdown) {
  const sections = new Map();
  let section = '', fence;
  for (const raw of markdown.replace(/<!--[\s\S]*?(?:-->|$)/g, '').split(/\r\n?|\n/)) {
    const line = raw.trim().replace(/^>\s*/, '');
    if (fence) {
      if (line.startsWith(fence) && /^(`+|~+)$/.test(line)) fence = undefined;
      continue;
    }
    fence = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence || /^(?: {4}|\t)/.test(raw)) continue;
    const text = line.replace(/`([\w$]+)`/g, '$1').replace(/\*/g, '').trim();
    if (/^#{1,6}\s/.test(text)) {
      const heading = /^#{1,6}\s+`?([$\w]+)\([^()]*\)`?$/.exec(text);
      if (heading || !text.startsWith('# ') || sections.size || /^# (?:related|examples?|usage|history)\b/i.test(text))
        section = heading?.[1];
    } else if (section !== undefined && text && text.length <= 512) {
      if (!sections.has(section)) sections.set(section, new Set());
      const description = text.replace(/[.!]$/, '').replace(/\b(?:hexadecimal \(0-9, A-F, a-f\)|decimal \(0-9\)|alphabetic(?:al)? \(a-z, A-Z\))$/, s => s.split(' ')[0]);
      if (!description.includes('\\S')) sections.get(section).add(description.toLowerCase());
    }
  }
  return sections;
}

const types = new Map([
  ['array', Array.isArray], ['integer', Number.isInteger], ['string', x => typeof x === 'string'],
  ['boolean', x => typeof x === 'boolean'], ['number', x => typeof x === 'number'],
  ['plain object', x => x !== null && typeof x === 'object' && !Array.isArray(x)],
]);
const chars = new Map([
  ['alphabetic', /^[a-z]$/i], ['alphabetical', /^[a-z]$/i], ['decimal', /^[0-9]$/],
  ['hexadecimal', /^[0-9a-f]$/i], ['alphanumeric', /^[a-z0-9]$/i], ['alphanumerical', /^[a-z0-9]$/i],
]);
function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}
const operations = [
  ['sum', /^(?:adds? two (?:numbers|integers)|returns? the sum of two (?:numbers|integers))$/, (a, b) => a + b],
  ['product', /^(?:multipl(?:y|ies) two (?:numbers|integers)|returns? the product of two (?:numbers|integers))$/, (a, b) => a * b],
  ['gcd', /^(?:returns?|computes?|finds?) the greatest common divisor of two (?:positive )?integers$/, gcd],
  ['lcm', /^(?:returns?|computes?|finds?) the least common multiple of two (?:positive )?integers$/, (a, b) => a / gcd(a, b) * b],
];

function derive(text, rows) {
  const unary = valid => rows.every(r => r.args.length === 1 && (!valid || valid(r.args[0])));
  const integers = n => rows.every(r => r.args.length === n && r.args.every(Number.isSafeInteger));
  const { mode, receiver, export: key, source } = rows[0];
  function exact(name, inputs, solve) {
    if (!rows.every(r => Object.is(solve(...r.args), r.equals))) return;
    return inputs.map(args => ({ mode, receiver, export: key, args, equals: solve(...args),
      source: 'oracle:rule:' + name + ':' + source }));
  }

  if (/^clamps? (?:a |the )?(?:number|value) (?:between two (?:values|numbers|bounds)|to (?:a |the )?(?:given )?range)$/.test(text)
    && integers(3) && rows.every(({ args: [, lo, hi] }) => lo < hi)
    && rows.some(({ args: [x, lo, hi] }) => x < lo || x > hi)) {
    const [, lo, hi] = rows[0].args;
    const values = [lo - 1, hi + 1, lo, hi, lo + 1, hi - 1].filter(Number.isSafeInteger);
    return exact('clamp', [...new Set(values)].map(x => [x, lo, hi]), (x, a, b) => Math.min(b, Math.max(a, x)));
  }

  for (const [name, pattern, solve] of operations) {
    if (pattern.test(text) && integers(2) && rows.every(r => r.args.every(x => x > 0)) &&
      rows.some(r => r.args[0] !== r.args[1]) && rows.every(r => Number.isSafeInteger(r.equals)))
      return exact(name, [[1, 1], [4, 6], [6, 4], [8, 64], [17, 17], [1071, 462], [13, 7]], solve);
  }

  const change = /^converts? (?:a |the )?string to (upper|lower)[ -]?case$/.exec(text);
  if (change && unary(x => typeof x === 'string' && /^[ -~]+$/.test(x)) && rows.some(r => r.args[0] !== r.equals))
    return exact(change[1], [['aZ'], ['Q'], ['z'], ['xYzABC']], change[1] === 'upper' ? x => x.toUpperCase() : x => x.toLowerCase());

  const style = /^converts? (?:a |the )?string to (camel|snake|kebab|pascal)[ -]?case$/.exec(text)?.[1];
  if (style && unary(x => typeof x === 'string' && /^[a-z]+(?: [a-z]+)*$/.test(x))
    && rows.some(r => r.args[0].includes(' '))) {
    const inputs = [['a b'], ['a b c'], ['new year'], ['blue blue'], ['red green blue']];
    return exact(style, inputs, x => {
      if (style === 'snake' || style === 'kebab') return x.replaceAll(' ', style === 'snake' ? '_' : '-');
      return x.split(' ').map((w, i) => i || style === 'pascal' ? w[0].toUpperCase() + w.slice(1) : w).join('');
    });
  }

  if (/^(?:formats? (?:a )?number(?:s)? with (?:commas|thousands separators)|adds? commas to (?:a )?numbers?)$/.test(text)
    && integers(1) && rows.every(r => r.args[0] >= 0) && rows.some(r => r.args[0] >= 1000))
    return exact('thousands', [[0], [1], [999], [1000], [1001], [999999], [1000000]],
      x => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ','));

  if (/^(?:counts?|finds?|returns?) the longest (?:repeating )?(?:streak|run) of a character$/.test(text)
    && rows.every(r => r.args.length === 2 && r.args.every(s => typeof s === 'string')
      && /^[ -~]$/.test(r.args[1])) && rows.some(r => r.equals > 1)) {
    return exact('run-length', ['', 'b', 'a', 'aa', 'aba', 'baaab', 'aabaa', 'bbbaaaa'].map(s => [s, 'a']),
      (s, mark) => {
        let best = 0, current = 0;
        for (const ch of s) {
          current = ch === mark ? current + 1 : 0;
          best = Math.max(best, current);
        }
        return best;
      });
  }

  if (!rows.some(r => r.equals === true) || !rows.some(r => r.equals === false)) return;
  const builtIn = /^(?:(?:a |an )?(?:polyfill|shim) for )?\x60?(array[.#]isarray|number[.#]isinteger)\x60?(?: for (?:older |legacy )?browsers)?$/.exec(text);
  if (builtIn) text = 'checks if a value is ' + (builtIn[1].startsWith('array') ? 'array' : 'integer');
  const single = x => typeof x === 'string' && [...x].length === 1;
  if (/^checks? (?:if|whether) a character is (?:a )?white[ -]?space(?: character)?: \x60\\s\x60(?:, which equals .*)?$/.test(text)
      && unary(single))
    return exact('whitespace', [...' \t\n\r\v\f\u00a0\u200b\u2028\u2029\ufeffx.'].map(x => [x]), x => /\s/u.test(x));
  const predicate = /^(?:checks? (?:if|whether)|returns? true (?:if|when)) (?:the |an? )?(?:given )?(value|input|argument|number|integer|character|char) is (?:an? )?(?:(?:\(ascii\)|ascii) )?([a-z ]+)$/.exec(text);
  if (!predicate) return;
  const [, subject, kind] = predicate;
  if (['character', 'char'].includes(subject) && chars.has(kind)
      && unary(x => single(x) && (text.includes('ascii') || /^[ -~]$/.test(x))))
    return exact(kind, [...'0/Fg9:aZ@Gfz[A{'].map(x => [x]), x => chars.get(kind).test(x));
  if (['number', 'integer'].includes(subject) && ['even', 'odd'].includes(kind) && integers(1))
    return exact(kind, [[1], [2], [3], [18], [99], [100], [101]], x => Math.abs(x % 2) === (kind === 'odd' ? 1 : 0));
  if (['value', 'input', 'argument'].includes(subject) && types.has(kind) && unary())
    return exact(kind.replace(' ', '-'), [[], { length: 1 }, 0, '', false, null, [1], {}, 'x', true, 1.5, 2].map(x => [x]), types.get(kind));
}

export function oracles({ markdown, examples }) {
  const sections = descriptions(markdown);
  const direct = examples.filter(r => /^README:L\d+$/.test(r.source) && Array.isArray(r.args) &&
    !r.setup && !r.aliases && !r.inverse && !r.project);
  const groups = Map.groupBy(direct, r => JSON.stringify([r.mode, r.receiver, r.export]));
  const families = [];
  for (const rows of groups.values()) {
    const prose = new Set(sections.get(rows[0].export));
    if (groups.size === 1) for (const line of sections.get('') ?? []) prose.add(line);
    if ([...prose].some(line => /\b(?:only|except|excluding|unsupported|not|never|throws?|restricted)\b/.test(line))) continue;
    const claims = rows.filter(r => Object.hasOwn(r, 'equals'));
    if (!claims.length) continue;
    const matches = [...prose].map(line => derive(line, claims)).filter(Boolean);
    if (matches.length === 1) families.push(matches[0]);
  }
  const checks = [];
  for (let i = 0; families.some(f => i < f.length); i++)
    for (const family of families) if (family[i]) checks.push(family[i]);
  return checks;
}
