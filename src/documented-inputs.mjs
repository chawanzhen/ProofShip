const units = new Set(['years', 'months', 'weeks', 'days', 'hours', 'minutes', 'seconds', 'milliseconds']);

// Only expand abbreviated duration examples for functions that declare the full record.
function durationShape(files) {
  let shape;
  const returns = new Set();
  let budget = 512 * 1024;
  for (const [path, bytes] of files) {
    if (!/\.d\.[cm]?ts$/.test(path) || bytes.length > budget) continue;
    budget -= bytes.length;
    const text = bytes.toString('utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const fields = /export\s+interface\s+Duration\s*\{([^}]{1,512})\}/.exec(text)?.[1];
    if (fields) {
      const keys = fields.split(';').map(s => s.trim()).filter(Boolean)
        .map(s => /^(\w+)\s*:\s*number$/.exec(s)?.[1]);
      if (shape || keys.length < 3 || !keys.every(k => units.has(k))) return;
      shape = Object.fromEntries(keys.map(k => [k, 0]));
    }
    for (const m of text.matchAll(/export\s+(?:declare\s+)?(?:function\s+(\w+)\s*\([^)]{0,384}\)\s*:|const\s+(\w+)\s*:\s*\([^)]{0,384}\)\s*=>)\s*Duration\s*;/g))
      returns.add(m[1] ?? m[2]);
  }
  if (shape && returns.size) return { shape, returns };
}

export function documentedInputs(markdown, files, parsed) {
  const duration = durationShape(files);
  const clock = /current date(?: and time|\/time)/i.test(markdown) && /\bmasks?\b/i.test(markdown);
  const dateParser = /returns a Date object/i.test(markdown) && /string format/i.test(markdown);
  const limit = /only supports? ([1-9]) digits?\b/i.exec(markdown);
  const handled = new Set();
  const extra = [];
  const examples = [];
  for (const row of parsed) {
    const [value] = row.args;
    if (duration && duration.returns.has(row.export) && row.equals && typeof row.equals === 'object' &&
        !Array.isArray(row.equals) && Object.keys(row.equals).length &&
        Object.entries(row.equals).every(([k, v]) => Object.hasOwn(duration.shape, k) && typeof v === 'number')) {
      examples.push({ ...row, equals: { ...duration.shape, ...row.equals }, source: 'duration:' + row.source });
      continue;
    }
    if (clock && (!row.export || row.export === 'default') && !Object.hasOwn(row, 'equals')) {
      if (row.args.length < 2) {
        const fixed = { ...row, args: ['2024-02-29T12:34:56Z', ...row.args], source: 'fixed-date:' + row.source };
        examples.push(fixed);
        handled.add(fixed);
        continue;
      }
      handled.add(row);
    }
    if (dateParser && row.export === 'parse' && typeof value === 'string' &&
        typeof row.args[1] === 'string' && !Object.hasOwn(row, 'equals')) {
      const result = { ...row, project: 'isoDate' };
      examples.push(result);
      handled.add(result);
      continue;
    }
    if (limit && !row.source.startsWith('conditional:') && Number.isInteger(value) && value > 0) {
      handled.add(row);
      const max = 10 ** Number(limit[1]) - 1;
      for (const n of [1, 9, 10, 11, 19, 20, 21, 99, 100, 101, 1000, max - 1, max]) {
        if (n > 0 && n <= max) extra.push({ mode: row.mode, export: row.export, receiver: row.receiver, setup: row.setup,
          args: [n, ...row.args.slice(1)], aliases: row.aliases, source: 'digits:' + row.source });
      }
    }
    examples.push(row);
  }
  return { examples, extra, handled, duration: !!duration };
}
