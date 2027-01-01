// Follow straight-line calls only. A frame captures the declaration scope,
// never the caller's locals. No input expression is executed or folded.
export function traceUsage(tree, bindings, literal) {
  const rows = [], active = new Set(), escaped = new WeakSet();
  const root = new Map();
  for (const [name, target] of bindings) if (target.mode) root.set(name, { target });
  if (!root.size) return rows;
  let budget = 4096;

  function block(body, scope, depth) {
    if ((budget -= body.length) < 0) return false;
    const statements = body.map(s => {
      if (s.type === 'ExportNamedDeclaration') return s.declaration;
      if (s.type !== 'ExportDefaultDeclaration') return s;
      return s.declaration.type === 'FunctionDeclaration' ? s.declaration
        : { type: 'ExpressionStatement', expression: s.declaration };
    });
    for (const s of statements) {
      if (!s || ['ImportDeclaration', 'EmptyStatement', 'ExpressionStatement', 'ReturnStatement'].includes(s.type)) continue;
      if (s.type === 'FunctionDeclaration') {
        if (s.id) scope.set(s.id.name, { fn: s, scope });
      } else if (s.type === 'VariableDeclaration' && s.kind === 'const') {
        for (const d of s.declarations) {
          if (d.id.type === 'Identifier') scope.set(d.id.name, undefined);
          else {
            if (depth || d.id.type !== 'ObjectPattern') return false;
            for (const p of d.id.properties) {
              if (p.computed || !root.has(p.value?.name)) return false;
              scope.set(p.value.name, undefined);
            }
          }
        }
      } else return false;
    }
    for (const s of statements) {
      if (!s) continue;
      if (s.type === 'ReturnStatement') return !s.argument || expression(s.argument, scope, depth);
      if (s.type === 'ExpressionStatement' && !expression(s.expression, scope, depth)) return false;
      if (s.type !== 'VariableDeclaration') continue;
      for (const { id, init } of s.declarations) {
        if (--budget < 0) return false;
        const loader = init.type === 'MemberExpression' && !init.computed ? init.object : init;
        if (!depth && loader.type === 'CallExpression' && loader.callee.name === 'require' &&
            loader.arguments.length === 1 && typeof loader.arguments[0].value === 'string') {
          if (id.name) scope.set(id.name, root.get(id.name));
          else for (const p of id.properties) scope.set(p.value.name, root.get(p.value.name));
          continue;
        }
        if (!id.name) return false;
        if (['ArrowFunctionExpression', 'FunctionExpression'].includes(init.type)) {
          scope.set(id.name, { fn: init, scope });
        } else if (init.type === 'CallExpression') {
          if (!expression(init, scope, depth)) return false;
        } else {
          const value = read(init, scope);
          if (value === undefined) return false;
          scope.set(id.name, { value });
        }
      }
    }
    return true;
  }

  function read(node, scope) {
    if (node.end - node.start > 2048) return;
    const value = node.type === 'Identifier' ? scope.get(node.name)?.value : literal(node);
    if (!escaped.has(value)) return value;
  }

  function expression(node, scope, depth, nesting = 0) {
    if (--budget < 0 || rows.length >= 32 || nesting > 8) return false;
    if (node.type !== 'CallExpression') return read(node, scope) !== undefined;
    if (node.optional || node.arguments.length > 8 || node.end - node.start > 2048) return false;
    const callee = node.callee;
    const member = callee.type === 'MemberExpression' && !callee.computed && !callee.optional && callee.property.name;
    const owner = scope.get(member ? callee.object.name : callee.name);
    // The first argument is evaluated before its parent call. Its result is unknown.
    if (node.arguments[0]?.type === 'CallExpression' && (owner?.target || owner?.fn ||
        member === 'log' && callee.object.name === 'console' && !scope.has('console'))) {
      expression(node.arguments[0], scope, depth, nesting + 1);
      return false;
    }
    const args = node.arguments.map(arg => read(arg, scope));
    if (args.includes(undefined)) return false;
    if (owner?.target) {
      const { mode, key } = owner.target;
      if (member ? ![undefined, '*'].includes(key) : key === '*') return false;
      const row = { mode, args, line: node.loc.start.line, depth };
      if (member || key) row.export = member || key;
      if (member) row.receiver = 'module';
      for (const value of args) if (value && typeof value === 'object') {
        if (escaped.has(value)) return false;
        escaped.add(value);
      }
      rows.push(row);
      return true;
    }
    const fn = owner?.fn;
    if (member || !fn || fn.async || fn.generator || active.has(fn) || depth >= 8 ||
        fn.params.length !== args.length || fn.params.some(p => p.type !== 'Identifier')) return false;
    const locals = new Map(owner.scope);
    if (fn.id) locals.set(fn.id.name, owner);
    if (fn.type !== 'ArrowFunctionExpression') locals.set('arguments', undefined);
    fn.params.forEach((p, i) => locals.set(p.name, { value: args[i] }));
    active.add(fn);
    const ok = fn.body.type === 'BlockStatement'
      ? block(fn.body.body, locals, depth + 1) : expression(fn.body, locals, depth + 1);
    active.delete(fn);
    return ok;
  }

  block(tree.body, new Map(root), 0);
  return rows;
}
