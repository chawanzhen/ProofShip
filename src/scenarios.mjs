import { isDeepStrictEqual } from 'node:util';
import { parse } from 'acorn';
import { posix } from 'node:path';
import { eligible } from './explore.mjs';
import { traceUsage } from './trace-usage.mjs';

const sample = /(?:^|\/)(?:__tests__|examples?|samples?|tests?|specs?|units?|demos?)(?:\/|[.-])|[.-](?:examples?|tests?|specs?|units?)\.[cm]?js$/i;
const excluded = /(?:^|\/)(?:node_modules|__fixtures__|fixtures?|__snapshots__|snapshots?|skipped|disabled)(?:\/|[.-])|[.-](?:skip|disabled|min)\.[cm]?js$/i;

function root({ manifest, files, external }, path, spec, mode) {
  if (typeof spec !== 'string') return false;
  if (spec === manifest.name) return true;
  if (external || !/^\.\.?(\/|$)/.test(spec) || (manifest.main != null && typeof manifest.main !== 'string')) return false;
  const target = posix.join(posix.dirname(path), spec).replace(/\/$/, '');
  const main = posix.normalize(manifest.main || 'index.js');
  let entry = manifest.exports ?? main;
  if (entry && typeof entry === 'object' && Object.hasOwn(entry, '.')) entry = entry['.'];
  while (entry && typeof entry === 'object')
    entry = Object.entries(entry).find(([key]) => [mode, 'node', 'default'].includes(key))?.[1];
  if (typeof entry !== 'string' || (manifest.exports != null && !entry.startsWith('./'))) return false;
  const resolve = p => files.has(p) ? p : files.has(p + '.js') ? p + '.js' : undefined;
  const dest = manifest.exports ? posix.normalize(entry) : resolve(main);
  if (!dest || !files.has(dest) || dest.startsWith('../')) return false;
  if (target !== '.' && spec.endsWith('/')) return false;
  if (mode === 'import') return target === dest;
  return resolve(target === '.' ? main : target) === dest;
}

export function literal(node, depth = 0) {
  if (!node || depth > 8) return;
  if (node.type === 'TemplateLiteral' && !node.expressions.length) {
    const text = node.quasis[0].value.cooked;
    if (text?.isWellFormed()) return text;
  }
  if (node.type === 'ArrayExpression') {
    const items = node.elements.map(n => literal(n, depth + 1));
    if (!items.includes(undefined)) return items;
  }
  if (node.type === 'ObjectExpression') {
    const obj = {};
    for (const p of node.properties) {
      if (p.kind !== 'init' || p.computed || p.method || p.shorthand) return;
      const key = p.key.name ?? p.key.value;
      if (typeof key !== 'string' || !key.isWellFormed() || ['constructor', 'prototype', '__proto__'].includes(key) ||
          Object.hasOwn(obj, key)) return;
      const v = literal(p.value, depth + 1);
      if (v === undefined) return;
      obj[key] = v;
    }
    return obj;
  }
  const v = node.type === 'Literal' ? node.value :
    node.operator === '-' && typeof node.argument?.value === 'number' ? -node.argument.value : undefined;
  if (v === null || typeof v === 'boolean' || (typeof v === 'string' && v.isWellFormed())) return v;
  if (Number.isFinite(v) && !Object.is(v, -0) && (!Number.isInteger(v) || Number.isSafeInteger(v))) return v;
}

// Only a unique file-level declaration can supply evidence. Count nested shadows
// and invalidate written bindings even when a callback runs out of source order.
function declarations(tree) {
  const counts = new Map();
  function mark(n, weight = 1) {
    if (!n) return;
    while (n.type === 'MemberExpression') {
      n = n.object;
      weight = 2;
    }
    if (weight === 2 && n.type === 'CallExpression') unsafe = true;
    if (n.type === 'Identifier') counts.set(n.name, (counts.get(n.name) ?? 0) + weight);
    if (n.type === 'AssignmentPattern') mark(n.left, weight);
    if (n.type === 'RestElement') mark(n.argument, weight);
    if (n.type === 'ObjectPattern') for (const p of n.properties) mark(p.value ?? p, weight);
    if (n.type === 'ArrayPattern') for (const p of n.elements) mark(p, weight);
  }
  let unsafe = false;
  const queue = [tree];
  while (queue.length) {
    const n = queue.pop();
    if (n.callee?.name === 'eval') return;
    mark(n.id ?? n.local ?? n.param);
    for (const p of n.params ?? []) mark(p);
    const alias = n.type === 'VariableDeclarator' ? n.init : n.type === 'AssignmentExpression' ? n.right : null;
    if (alias?.type === 'Identifier') mark(alias, 2);
    if (n.type === 'CallExpression')
      for (const arg of n.arguments) if (arg.type === 'Identifier') mark(arg, 2);
    if (['AssignmentExpression', 'ForInStatement', 'ForOfStatement'].includes(n.type)) mark(n.left, 2);
    if (n.type === 'UpdateExpression' || n.operator === 'delete') mark(n.argument, 2);
    for (const v of Object.values(n)) {
      if (Array.isArray(v)) { for (const child of v) if (child?.type) queue.push(child); }
      else if (v?.type) queue.push(v);
    }
  }
  if (!unsafe) return counts;
}

function extract(pkg, path, tree, callable, add) {
  const counts = declarations(tree);
  if (!counts) return;
  const esm = path.endsWith('.mjs') || tree.body.some(s => s.type.startsWith('Import') || s.type.startsWith('Export')) ||
    (!pkg.external && path.endsWith('.js') && pkg.manifest.type === 'module');
  const bindings = new Map();
  function bind(local, spec, mode, key) {
    if (esm && mode === 'require' || !esm && mode === 'import' || (mode === 'import' && path.endsWith('.cjs'))) return;
    if (!local || counts.get(local) !== 1) return;
    if (/^(?:node:)?assert(?:\/strict)?$/.test(spec))
      bindings.set(local, { assert: true, strict: spec.endsWith('/strict') || key === 'strict', key });
    else if ((spec === 'tape' || spec === 'ava') && (!key || key === 'default'))
      bindings.set(local, { test: 'test', framework: spec });
    else if (spec === 'node:test') bindings.set(local, { test: key ?? 'test' });
    else if (root(pkg, path, spec, mode)) bindings.set(local, { mode, key });
  }
  function inspect(expr, depth = 0, context) {
    if (expr?.type === 'AwaitExpression') expr = expr.argument;
    if (expr?.type !== 'CallExpression' || expr.optional || depth > 8) return;
    const { callee, arguments: args } = expr;
    const member = callee.type === 'MemberExpression' && !callee.computed && callee.property.name;
    const name = member ? callee.object.name : callee.name;
    const owner = bindings.get(name);
    const runner = owner?.test ?? (!counts.has(name) && name);
    if (!member && ['describe', 'it', 'test', 'suite', 'default'].includes(runner) &&
        args.length === 2 && typeof args[0].value === 'string' &&
        ['FunctionExpression', 'ArrowFunctionExpression'].includes(args[1].type) && !args[1].generator) {
      const body = args[1].body;
      const param = args[1].params[0];
      const callback = owner?.framework && param?.type === 'Identifier' && !bindings.has(param.name) &&
        { name: param.name, framework: owner.framework };
      if (body.type !== 'BlockStatement') return inspect(body, depth + 1, callback);
      // Only accept a callback assertion from its own unchanged context.
      if (callback && body.body.some(s => s.type !== 'ExpressionStatement' ||
          s.expression.type !== 'CallExpression' || s.expression.callee.object?.name !== callback.name)) return;
      if (body.body.some(s => ['skip', 'todo'].includes(s.expression?.callee?.property?.name))) return;
      for (const s of body.body) {
        if (callback && s.expression.callee.property?.name === 'end') break;
        if (s.type === 'ExpressionStatement') inspect(s.expression, depth + 1, callback);
        else if (s.type === 'VariableDeclaration') declaration(s, depth + 1);
        else {
          if (s.type === 'ReturnStatement') inspect(s.argument, depth + 1);
          break;
        }
      }
      return;
    }
    const method = member || owner?.key;
    const harness = member && context?.name === name && context?.framework;
    const strict = (harness === 'tape' && ['equal', 'strictEqual'].includes(member)) ||
      (harness === 'ava' && ['is', 'deepEqual'].includes(member));
    const assertion = strict || owner?.assert && (['strictEqual', 'deepStrictEqual'].includes(method) ||
      owner.strict && ['equal', 'deepEqual'].includes(method)) &&
      (!member || [undefined, 'default', '*', 'strict'].includes(owner.key));
    // Coercive equality and truthiness only provide candidate inputs.
    const sample = (harness === 'tape' && ['deepEqual', 'ok', 'notOk'].includes(member)) ||
      (owner?.assert && ['equal', 'deepEqual', 'ok'].includes(member));
    const wrapped = assertion || sample || (name === 'console' && !counts.has(name) && member === 'log');
    const input = wrapped ? args[0] : expr;
    const call = input?.type === 'AwaitExpression' ? input.argument : input;
    if (call?.type !== 'CallExpression' || call.optional || call.arguments.length > 8 || call.end - call.start > 2048) return;
    const fn = call.callee;
    const prop = fn.type === 'MemberExpression' && !fn.computed && fn.property.name;
    const target = bindings.get(prop ? fn.object.name : fn.name);
    if (!target?.mode || (prop ? ![undefined, '*'].includes(target.key) : target.key === '*')) return;
    const key = prop || target.key;
    if (!callable.has(JSON.stringify([target.mode, key]))) return;
    const inputs = call.arguments.map(n => literal(n));
    if (inputs.includes(undefined)) return;
    const origin = pkg.consumer ? 'downstream:' + pkg.consumer + ':' :
      strict ? 'usage:runner:' + harness + ':' : 'usage:';
    const row = { mode: target.mode, args: inputs, source: origin + path + ':' + call.loc.start.line };
    if (key) row.export = key;
    if (prop) row.receiver = 'module';
    if (!pkg.consumer && assertion && (args.length === 2 || (args.length === 3 && typeof args[2].value === 'string')) &&
        args[1].end - args[1].start <= 2048) {
      const expected = literal(args[1]);
      if (expected !== undefined && (method.startsWith('deep') || !expected || typeof expected !== 'object'))
        row.equals = expected;
    }
    add(row);
  }
  function declaration(s, depth) {
    if (s.type === 'VariableDeclaration') for (const { id, init } of s.declarations) {
      const member = pkg.consumer && init?.type === 'MemberExpression' && !init.computed && !init.optional;
      const loader = member ? init.object : init;
      if (!counts.has('require') && loader?.type === 'CallExpression' && loader.callee.name === 'require' &&
          !loader.optional && loader.arguments.length === 1 && typeof loader.arguments[0].value === 'string') {
        const spec = loader.arguments[0].value;
        if (id.type === 'Identifier') bind(id.name, spec, 'require', member ? init.property.name : undefined);
        if (!member && id.type === 'ObjectPattern') for (const p of id.properties)
          if ((p.shorthand || pkg.consumer) && !p.computed && p.type === 'Property' && p.key.name && p.value.name)
            bind(p.value.name, spec, 'require', p.key.name);
      } else inspect(init, depth);
    }
  }
  for (const s of tree.body) {
    if (s.type === 'ImportDeclaration') for (const field of s.specifiers) {
      const key = field.imported?.name ?? (field.type === 'ImportDefaultSpecifier' ? 'default' : '*');
      if (pkg.consumer || !field.imported || key === field.local.name) bind(field.local.name, s.source.value, 'import', key);
    }
    declaration(s, 0);
    if (s.type === 'ExpressionStatement') inspect(s.expression);
    if (s.type === 'ThrowStatement') break;
  }
  for (const { line, depth, ...row } of traceUsage(tree, bindings, literal)) {
    if (!callable.has(JSON.stringify([row.mode, row.export]))) continue;
    const origin = pkg.consumer ? 'downstream:' + pkg.consumer + ':' : 'usage:';
    add({ ...row, source: origin + (depth ? 'flow' + depth + ':' : '') + path + ':' + line });
  }
  if (!pkg.consumer) return;
  // Literal arguments in a downstream function are useful seeds. The file
  // may contain dead code, so these never assert that the call was reached.
  const todo = [tree];
  while (todo.length) {
    const n = todo.pop();
    if (n.type === 'CallExpression') {
      if (['skip', 'todo'].includes(n.callee.property?.name)) continue;
      inspect(n);
    }
    for (const value of Object.values(n)) {
      if (Array.isArray(value)) { for (const child of value) if (child?.type) todo.push(child); }
      else if (value?.type) todo.push(value);
    }
  }
}

export function scenarios(pkg, surface) {
  const claims = new Map(), calls = new Map(), conflicts = new Set();
  const callable = new Set(surface.filter(eligible).map(row => JSON.stringify([row.mode, row.export])));
  let budget = 1024 * 1024;
  for (const [path, bytes] of pkg.files) {
    if (!/\.[cm]?js$/i.test(path) || (!pkg.external && !sample.test(path)) || excluded.test(path) ||
        bytes.length > Math.min(budget, 131072)) continue;
    budget -= bytes.length;
    let tree;
    try {
      tree = parse(new TextDecoder('utf8', { fatal: true }).decode(bytes),
        { ecmaVersion: 'latest', sourceType: 'module', locations: true });
    } catch { continue; }
    extract(pkg, path, tree, callable, row => {
      if (Buffer.byteLength(JSON.stringify(row, null, 2)) > 1024) return;
      const id = JSON.stringify([row.mode, row.export, row.receiver, row.args]);
      if (conflicts.has(id)) return;
      if (claims.has(id)) {
        if (Object.hasOwn(row, 'equals') && !isDeepStrictEqual(row.equals, claims.get(id).equals)) {
          claims.delete(id);
          conflicts.add(id);
        }
        return;
      }
      if (Object.hasOwn(row, 'equals') && claims.size + conflicts.size < 256) {
        calls.delete(id);
        claims.set(id, row);
      } else if (!calls.has(id) && calls.size < 32) calls.set(id, row);
    });
  }
  return [...claims.values(), ...calls.values()].slice(0, 32);
}
