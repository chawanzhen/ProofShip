export function declarations(manifest, names) {
  const byPath = new Map();
  const skipped = [];
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const safe = path =>
    !/[\\:*?"<>|#%\[\]{}\x00-\x1f\x7f]/.test(path) &&
    path.split('/').every(s => s && s === s.trim() && !s.endsWith('.') && !/^node_modules$/i.test(s));

  function add(field, value, exact = false) {
    if (value === null) return;
    if (typeof value !== 'string') return skipped.push(field);
    const path = value.replace(/^\.\//, '');
    if (!safe(path)) return skipped.push(field);
    if (!exact && !names.has(path)) {
      if (!/[^/.]\.[^/.]+$/.test(path)) return skipped.push(field);
      if (['.js', '.json', '.node', '.mjs', '.cjs', '.ts', '.d.ts'].some(ext => names.has(path + ext)))
        return skipped.push(field);
      for (const name of names) if (name.startsWith(path + '/')) return skipped.push(field);
    }
    if (!byPath.has(path)) byPath.set(path, []);
    byPath.get(path).push(field);
  }

  function visit(field, value, depth) {
    if (value === null) return;
    if (typeof value === 'string' && value.startsWith('./')) return add(field, value, true);
    if (!record(value) || depth > 64) return skipped.push(field);
    const keys = Object.keys(value);
    if (!keys.length) return skipped.push(field);
    const subpaths = keys.some(k => k.startsWith('.'));
    if (subpaths && (depth || keys.some(k => !k.startsWith('.')))) return skipped.push(field);
    for (const key of keys) {
      if (value[key] === null) continue;
      const label = field + '[' + key + ']';
      const valid = subpaths
        ? key === '.' || (key.startsWith('./') && safe(key.slice(2)))
        : safe(key) && !/^\d+$/.test(key);
      if (label.length > 2048) throw new Error('Excessive export label');
      if (valid) visit(label, value[key], depth + 1);
      else skipped.push(label);
    }
  }

  for (const field of ['main', 'module', 'types', 'typings']) {
    if (Object.hasOwn(manifest, field)) add(field, manifest[field]);
  }
  if (record(manifest.bin)) {
    for (const [name, value] of Object.entries(manifest.bin)) {
      const field = 'bin[' + name + ']';
      if (safe(name) && !name.includes('/')) add(field, value, true);
      else skipped.push(field);
    }
  } else if (Object.hasOwn(manifest, 'bin')) add('bin', manifest.bin, true);
  if (Object.hasOwn(manifest, 'exports')) visit('exports', manifest.exports, 0);

  const targets = [...byPath.keys()].sort().map(path => ({ path, fields: byPath.get(path).sort() }));
  return { targets, skipped: skipped.sort() };
}
