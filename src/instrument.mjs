import { isUtf8 } from 'node:buffer';
import { parse } from 'acorn';

const skip = /(?:^|\/)(?:__tests__|__fixtures__|tests?|specs?|examples?|fixtures?|bench(?:marks?)?|docs?)(?:\/|\.)|\.(?:test|spec|example|bench)\.[cm]?js$/i;
const reversed = { '<': '>', '<=': '>=', '>': '<', '>=': '<=', '==': '==', '===': '===', '!=': '!=', '!==': '!==' };

function literal(node) {
  if (node.type === 'Literal') {
    const value = node.value;
    if (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return value;
  }
  if (node.type === 'UnaryExpression' && ['+', '-'].includes(node.operator) &&
      node.argument.type === 'Literal' && Number.isFinite(node.argument.value))
    return node.operator === '-' ? -node.argument.value : node.argument.value;
}

function site(file, test) {
  const info = { file, line: test.loc.start.line };
  if (test.type !== 'BinaryExpression' || !Object.hasOwn(reversed, test.operator)) return info;
  const right = literal(test.right);
  const value = right ?? literal(test.left);
  if (value === undefined) return info;
  const subject = right === undefined ? test.right : test.left;
  const member = subject.type === 'ChainExpression' ? subject.expression : subject;
  const length = member.type === 'MemberExpression' &&
    (member.computed ? literal(member.property) : member.property.name) === 'length';
  const op = right === undefined ? reversed[test.operator] : test.operator;
  return { ...info, op, value, ...(length && { length }) };
}

function rewrite(source, options, file, base) {
  const tests = [];
  function visit(node) {
    if (!node?.type) return true;
    // A binding can shadow the trace global even before its declaration.
    if (node.type === 'WithStatement' || (node.type === 'Identifier' && node.name === 'globalThis') ||
        (node.type === 'CallExpression' && node.callee.name === 'eval')) return false;
    if (base + tests.length < 512) {
      if (node.type === 'IfStatement' || node.type === 'ConditionalExpression') tests.push(node.test);
      if (node.type === 'LogicalExpression' && node.operator !== '??') tests.push(node.left);
    }
    return Object.values(node).every(child => Array.isArray(child) ? child.every(visit) : visit(child));
  }
  if (!visit(parse(source, options)) || !tests.length) return;

  // Insert around whole expressions. Shared starts open outermost first.
  tests.sort((a, b) => a.start - b.start || b.end - a.end);
  const edits = tests.flatMap(({ start, end }, i) => [
    [start, ' globalThis.__proofshipTrace13(' + (base + i) + ', ('], [end, '))'],
  ]);
  let output = '', offset = 0;
  for (const [at, text] of edits.sort(([a], [b]) => a - b)) {
    output += source.slice(offset, at) + text;
    offset = at;
  }
  output += source.slice(offset);
  parse(output, options);
  return { bytes: Buffer.from(output), sites: tests.map(test => site(file, test)) };
}

export function instrument({ manifest, files }) {
  const copy = new Map(files);
  const sites = [];
  let remaining = 2 * 1024 ** 2;
  for (const file of [...files.keys()].sort()) {
    if (sites.length === 512 || !remaining) break;
    if (!/\.[cm]?js$/.test(file) || skip.test(file)) continue;
    const bytes = files.get(file);
    if (bytes.length > 512 * 1024 || bytes.length > remaining) continue;
    remaining -= bytes.length;
    if (!isUtf8(bytes)) continue;
    const type = file.endsWith('.mjs') ? 'module' : file.endsWith('.cjs') ? 'commonjs' : manifest.type;
    const modes = type === 'module' ? ['module'] : type === 'commonjs' ? ['script'] : ['script', 'module'];
    const source = bytes.toString();
    for (const sourceType of modes) {
      const options = { ecmaVersion: 'latest', locations: true, sourceType, allowReturnOutsideFunction: sourceType === 'script' };
      try {
        const result = rewrite(source, options, file, sites.length);
        if (result) {
          copy.set(file, result.bytes);
          sites.push(...result.sites);
        }
        break;
      } catch (error) {
        if (error instanceof RangeError) break;
        if (!(error instanceof SyntaxError)) throw error;
      }
    }
  }
  return { files: copy, sites };
}
