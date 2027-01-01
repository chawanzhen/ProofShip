const escapes = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' };

// Read only literal tokens. Leave the suffix for the caller to check separately.
function literals(text, kind, bindings) {
  let pos = 0;
  let remaining = 8192;
  const references = new Map();
  const aliases = [];
  function take(pattern) {
    pattern.lastIndex = pos;
    const match = pattern.exec(text);
    if (match) pos = pattern.lastIndex;
    return match?.[0].trimStart();
  }
  function string() {
    const raw = take(/\s*(?:'(?:[^'\\\r\n]|\\.)*'|"(?:[^"\\\r\n]|\\.)*")/y);
    return raw?.slice(1, -1).replace(/\\(x[\da-fA-F]{2}|u[\da-fA-F]{4}|u\{[\da-fA-F]{1,6}\}|.)/g, (_, code, offset, source) => {
      if (code.length > 1) return String.fromCodePoint(parseInt(code.slice(1).replace('{', ''), 16));
      if (code === '0' && /\d/.test(source[offset + 2])) throw new SyntaxError();
      if (/^[1-9xu]$/.test(code)) throw new SyntaxError();
      return escapes[code] ?? code;
    });
  }
  function value(depth, index) {
    if (depth > 24) throw new SyntaxError();
    if (take(/\s*\[/y)) return list(/\s*\]/y, depth + 1);
    if (take(/\s*\{/y)) return list(/\s*\}/y, depth + 1, true);
    const str = string();
    if (str !== undefined) return str;
    const token = take(/\s*(?:(?:true|false|null)(?![$\w])|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/y);
    if (!token && bindings) {
      const local = bindings.get(take(/\s*[$A-Za-z_][$\w]*/y));
      if (local?.value === undefined || (remaining -= local.size) < 0) throw new SyntaxError();
      if (local.value && typeof local.value === 'object') {
        const first = references.get(local.value);
        // A nested reference can be copied once, but only whole arguments can share identity.
        if (first === undefined) references.set(local.value, depth ? null : index);
        else if (depth || first === null) throw new SyntaxError();
        else aliases.push([index, first]);
      }
      return local.value;
    }
    if (!token) throw new SyntaxError();
    const val = JSON.parse(token);
    if (Number.isInteger(val) && !Number.isSafeInteger(val))
      throw Error('README contains an unsafe integer. Use a string for integers outside ±9007199254740991.');
    if (typeof val === 'number' && (!Number.isFinite(val) || Object.is(val, -0))) {
      if (kind !== 'expectation') throw new SyntaxError();
      throw Error('README numeric expectations must be finite and cannot be negative zero.');
    }
    return val;
  }
  function list(end, depth, object = false) {
    const out = object ? {} : [];
    while (!take(end)) {
      if (object) {
        const key = string() ?? take(/\s*[$A-Za-z_][$\w]*/y);
        if (key === undefined || key === '__proto__' || Object.hasOwn(out, key) || !take(/\s*:/y)) throw new SyntaxError();
        out[key] = value(depth);
      } else out.push(value(depth, out.length));
      if (!take(/\s*,/y)) {
        if (!take(end)) throw new SyntaxError();
        break;
      }
    }
    return out;
  }
  try {
    const result = kind === 'args' ? list(/\s*\)/y, 0) : value(0);
    return [result, text.slice(pos).trim(), aliases];
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof RangeError)) throw error;
    return [];
  }
}

export function declaration(line, name, bindings, allowSubpath = false, auto = false) {
  const esm = /^import\s+([$\w{*][$\w{},*\s]*?)\bfrom\s*(['"])([^'"]+)\2\s*;?\s*(?:\/\/.*)?$/.exec(line);
  const cjs = /^(?:const|let|var)\s+([$\w{][$\w{},:\s]*)=\s*require\(\s*(['"])([^'"]+)\2\s*\)(?:\.([$\w]+))?\s*;?\s*(?:\/\/.*)?$/.exec(line);
  if (!esm && !cjs) return false;
  const [, clause, , pkg, member] = esm ?? cjs;
  const mode = esm ? 'import' : 'require';
  function bind(local, key) {
    let binding = null;
    if (!bindings.has(local)) {
      if (pkg === name) binding = { mode, key };
      else if (auto && /^(?:node:)?assert(?:\/strict)?$/.test(pkg) && [undefined, 'default', '*', 'strict'].includes(key))
        binding = { nodeAssert: key === 'strict' || pkg.endsWith('/strict') ? 'strict' : 'legacy' };
      else if (allowSubpath && esm && key === 'default' && pkg.startsWith(name + '/') &&
          pkg.slice(name.length + 1).split('/').every(s => /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(s)))
        binding = { from: '.' + pkg.slice(name.length) };
    }
    bindings.set(local, binding);
  }
  let rest = clause.trim();
  const direct = /^([$\w]+)(?:\s*,\s*|$)/.exec(rest);
  if (direct) {
    bind(direct[1], esm ? 'default' : member);
    rest = rest.slice(direct[0].length);
  }
  const ns = /^\*\s+as\s+([$\w]+)$/.exec(rest);
  if (ns && esm) bind(ns[1], '*');
  if (!member && rest.startsWith('{') && rest.endsWith('}')) {
    for (const field of rest.slice(1, -1).split(',')) {
      const pair = field.trim().match(esm ? /^([$\w]+)(?:\s+as\s+([$\w]+))?$/ : /^([$\w]+)(?:\s*:\s*([$\w]+))?$/);
      if (pair) bind(pair[2] ?? pair[1], pair[1]);
    }
  }
  return true;
}

function assertionPrefix(line, bindings) {
  const match = /^([$\w]+)\.(equal|strictEqual|deepEqual|deepStrictEqual)\s*\(\s*/.exec(line);
  if (!match) return;
  const [, owner, method] = match;
  const binding = bindings.get(owner)?.nodeAssert;
  if (!binding) return;
  if (binding !== 'strict' && (method === 'equal' || method === 'deepEqual')) return;
  return match;
}

function commentEnd(lines, index) {
  for (let i = index; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^(?:~~~|```)/.test(line)) return;
    const end = line.indexOf('*/', i === index ? 2 : 0);
    if (end >= 0) return line.slice(end + 2).trim() ? undefined : i;
  }
}

function continued(lines, index, strict = false) {
  while (++index < lines.length) {
    const line = lines[index].trim();
    if (!line || line.startsWith('//')) continue;
    if (!line.startsWith('/*')) return /^[.(\[+*%?:&|^/<>=!-]/.test(line) ||
      (strict && /^(?:`(?!``)|(?:in|instanceof)\b)/.test(line));
    index = commentEnd(lines, index);
    if (index === undefined) return true;
  }
  return false;
}

// A bare comment can be prose. Require the literal input to corroborate
// every output line, with only a common leading indent removed.
function multilineOutput(lines, start, args) {
  if (lines[start] !== '/*' || args.length !== 1 || typeof args[0] !== 'string') return;
  const input = args[0].split('\n');
  const end = start + input.length + 1;
  if (input.length < 2 || lines[end] !== '*/' || commentEnd(lines, start) !== end) return;
  const output = lines.slice(start + 1, end);
  const indent = input[0].slice(0, input[0].length - output[0].length);
  if (!/^[ \t]+$/.test(indent) || !output.every((line, i) => line.trim() && indent + line === input[i])) return;
  return output.join('\n');
}

function localLiteral(lines, i, bindings) {
  const match = /^\s*(?:const|let|var)\s+([$A-Za-z_][$\w]*)\s*=\s*(.*)$/.exec(lines[i]);
  if (!match) return;
  const key = match[1];
  let input = match[2];
  if (/^[\[{]\s*$/.test(input)) {
    let depth = 1;
    while (depth && ++i < lines.length) {
      const line = lines[i];
      if (input.length + line.length >= 8192 || /^\s*(?:~~~|```)/.test(line)) return;
      input += '\n' + line;
      for (const ch of line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, '')) {
        if (ch === '{' || ch === '[') depth++;
        if (ch === '}' || ch === ']') depth--;
      }
    }
  }
  const [value, tail] = literals(input, 'local');
  if (value === undefined || !/^;?\s*(?:\/\/.*)?$/.test(tail) || (!tail.startsWith(';') && continued(lines, i))) return;
  bindings.set(key, bindings.has(key) ? null : { value, size: input.length });
  return i;
}

function labeledResult(lines, i, comment, terminated) {
  const label = /^\/\/(?:\/<)?\s*(?:output\s*:|(?:returns|outputs)(?:\s*:|\s))/i.exec(comment);
  if (!label || (!terminated && continued(lines, i, true))) return;
  while (--i >= 0) {
    const prior = lines[i].trim();
    if (!prior || prior.startsWith('//')) continue;
    if (/[=+*%?:&|^<>!,-]\s*(?:\/\/.*)?$/.test(prior)) return;
    break;
  }
  const [expected, tail] = literals(comment.slice(label[0].length), 'expectation');
  if (tail === '') return expected;
}

const targetId = target => target.mode + ':' + (target.key ?? '');

function propertyWrite(lines, i, bindings, aliases, setups) {
  const line = lines[i].trim();
  const mutation = /^([$\w]+)(?:\s*\.\s*[$\w]+|\s*\[[^\]]*\])+\s*(?:[+*/%&|^?<>-]*=(?![=>])|\+\+|--)/.exec(line);
  if (!mutation) return false;
  const local = mutation[1];
  const target = (bindings.has(local) ? bindings : aliases).get(local);
  if (target?.mode) {
    const exact = /^[$\w]+\s*\.\s*([$A-Za-z_][$\w]*)\s*=\s*([$A-Za-z_][$\w]*)\s*(;?)\s*(?:\/\/.*)?$/.exec(line);
    const from = bindings.get(exact?.[2])?.from;
    const property = exact?.[1];
    const id = targetId(target);
    const supported = bindings.has(local) && target.mode === 'import' && target.key === 'default' &&
      !setups.has(id) && from && !['constructor', 'prototype', '__proto__'].includes(property) &&
      (exact[3] || !continued(lines, i));
    setups.set(id, supported ? { property, from, export: 'default' } : null);
  } else {
    if (target?.from) for (const [id, setup] of setups) if (setup?.from === target.from) setups.set(id, null);
    bindings.set(local, null);
  }
  return true;
}

export function readmeChecks(name, markdown, hints) {
  const rows = [];
  const aliases = new Map();
  if (hints) {
    if (/^[$a-zA-Z_][\w$]*$/.test(name))
      aliases.set(name, { mode: hints.mode, key: hints.mode === 'import' ? 'default' : undefined });
    for (const row of hints.typed) if (row.export) aliases.set(row.export, { mode: row.mode, key: row.export });
  }
  const lines = markdown.split(/\r\n?|\n/);
  const setups = new Map();
  let fence, bindings, conditional = false;
  for (let i = 0; i < lines.length && rows.length < 80; i++) {
    const line = lines[i].trim();
    if (!fence) {
      const open = /^(`{3,}|~{3,})\s*(\S*)/.exec(line);
      if (!open) continue;
      fence = open[1];
      if (/^(?:[cm]?js|javascript|typescript|[jt]sx|ts|node(?:js)?)?$/i.test(open[2])) bindings = new Map();
      continue;
    }
    if (line.startsWith(fence) && /^(?:`+|~+)$/.test(line)) {
      fence = bindings = undefined;
      setups.clear();
      conditional = false;
      continue;
    }
    if (!bindings || !line) continue;
    if (line.startsWith('/*')) {
      const end = commentEnd(lines, i);
      if (end === undefined) bindings = undefined;
      else i = end;
      continue;
    }
    if (line.startsWith('//')) {
      if (/^\/\/\s*on (?:a |the )?(?:platform|system|machine)\b/i.test(line)) conditional = true;
      continue;
    }
    const platformSpecific = conditional;
    conditional = false;
    const last = line.length <= 8192 ? localLiteral(lines, i, bindings) : undefined;
    if (last !== undefined) {
      i = last;
      continue;
    }
    // Stop at unsupported multiline syntax. Ignore delimiters inside quoted literals.
    if (line.length > 8192 || /\/\*|`|[({\[]\s*$/.test(line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\/\/.*|\/\*.*?\*\//g, ''))) {
      bindings = undefined;
      continue;
    }
    if (declaration(line, name, bindings, true, hints?.auto)) {
      if (hints) for (const [alias, binding] of bindings) aliases.set(alias, binding?.mode ? binding : null);
      continue;
    }
    if (propertyWrite(lines, i, bindings, aliases, setups)) continue;
    const edited = /^(?:\+\+|--)\s*([$\w]+)/.exec(line)?.[1] ??
      /^([$\w]+)\s*(?:[.\[]|\+\+|--|[+*/%&|^?<>-]+=)/.exec(line)?.[1];
    if (bindings.get(edited)?.value !== undefined) bindings.set(edited, null);
    if (hints?.auto && bindings.get(edited)?.mode && !/^[$\w]+\s*[.\[]/.test(line))
      bindings.get(edited).reassigned = true;
    const assertion = hints?.auto && assertionPrefix(line, bindings);
    const expression = assertion ? line.slice(assertion[0].length) : line;
    const call = /^(?:(?:(?:const|let|var)\s+)?[$\w]+\s*=\s*)?(console\.log\(\s*)?(await\s+)?([$\w]+)(?:\.([$\w]+))?\s*\(/.exec(expression);
    const alias = call?.[3];
    const inferred = !bindings.has(alias);
    const target = (inferred ? aliases : bindings).get(alias);
    const assign = /^(?:(?:const|let|var)\s+)?([$\w]+)\s*=(?!=|>)/.exec(expression);
    if (assertion && (!call || assign || inferred || call[1])) continue;
    if (assign) {
      const copy = /^\s*([$\w]+)\s*;?\s*(?:\/\/.*)?$/.exec(line.slice(assign[0].length))?.[1];
      if (typeof bindings.get(copy)?.value === 'object') bindings.set(copy, null);
      bindings.set(assign[1], null);
    }
    if (!target?.mode) continue;
    const [, prefix, awaited, , member] = call;
    if (member ? target.key && !['*', 'default'].includes(target.key) : target.key === '*') continue;
    let [args, suffix, shared] = literals(expression.slice(call[0].length), 'args', bindings);
    if (!args || (prefix && !suffix.startsWith(')'))) continue;
    if (prefix) suffix = suffix.slice(1).trim();
    let asserted;
    if (assertion) {
      if (!suffix.startsWith(',')) continue;
      const [expected, tail] = literals(suffix.slice(1), 'expectation');
      if (expected === undefined || !/^\)\s*;?$/.test(tail) || (!tail.endsWith(';') && continued(lines, i))) continue;
      if (expected && typeof expected === 'object' && !assertion[2].startsWith('deep')) continue;
      asserted = expected;
      suffix = '';
    }
    const terminated = suffix.startsWith(';');
    suffix = suffix.replace(/^;\s*/, '');
    if (suffix && !/^(?:\/\/|=>|→|===)/.test(suffix)) continue;
    if (!suffix && /^\s*(?:\??\.|\[|\()/.test(lines[i + 1] ?? '')) continue;
    const row = { mode: target.mode, args, source: (inferred ? 'inferred:' : '') + 'README:L' + (i + 1) };
    if (shared.length) row.aliases = shared;
    if (member ?? target.key) row.export = member ?? target.key;
    if (member) row.receiver = target.key === 'default' ? 'default' : 'module';
    const comment = suffix || lines[i + 1]?.trim() || '';
    const setup = setups.get(targetId(target));
    if (setup) row.setup = setup;
    if (platformSpecific || setup === null) row.source = 'conditional:' + row.source;
    else if (assertion) row.equals = asserted;
    else if (hints?.auto && !inferred && !assign && !suffix && comment === '/*' && !continued(lines, i)) {
      const output = multilineOutput(lines, i + 1, args);
      if (output !== undefined) row.equals = output;
    } else if (comment.length <= 8192 && /^(?:\/\/|=>|→|===)/.test(comment)) {
      const [expected, tail] = literals(comment.replace(/^(?:\/\/\s*)?(?:===|=>|→|=)?\s*/, ''), 'expectation');
      if (tail === '' || tail === ';' || (hints?.decimalStrings && typeof expected === 'number' &&
          /^,\s*not\s+-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(tail))) row.equals = expected;
      else if (hints?.auto && !inferred && !assign && !target.reassigned && (!prefix || !bindings.has('console'))) {
        const output = labeledResult(lines, i, comment, terminated);
        if (output !== undefined) row.equals = output;
      }
    }
    if (!awaited && Object.hasOwn(row, 'equals')) row.returns = 'sync';
    rows.push(row);
  }
  return rows;
}
