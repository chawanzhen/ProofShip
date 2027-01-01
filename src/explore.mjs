import { boundaries } from './boundaries.mjs';
import { entryKey } from './requirements.mjs';

const effects = /^(?:enable|disable|extend|add|set|register|configure|reset|remove|delete|write|save|clear|read|create|install|start|stop|open|close|listen|connect|run|exec|send|load|watch|emit|on|off|bind|init|destroy|use|mount|unmount)(?:[A-Z_0-9]|$)/;
export const eligible = row => !row.export || (/^[a-z][$\w]*$/.test(row.export) && !effects.test(row.export));
const key = row => JSON.stringify([row.mode, row.export, row.receiver, row.args, row.aliases, row.setup, row.inverse]);

export function expand(suite, surface) {
  const fixed = suite.checks.filter(c => !c.source.startsWith('boundary:'));
  const prior = new Map(suite.checks.filter(c => c.source.startsWith('boundary:')).map(c => [key(c), c]));
  const seen = new Set(fixed.map(key));
  const groups = new Map();
  function group(row) {
    const id = entryKey(row);
    if (!groups.has(id)) groups.set(id, []);
    return groups.get(id);
  }
  function add(row, args) {
    const { mode, export: name, receiver, aliases } = row;
    const check = { mode, export: name, receiver, aliases, args, source: 'explore:edge' };
    const id = key(check);
    if (seen.has(id) || Buffer.byteLength(id) > 1024) return;
    seen.add(id);
    group(row).push(prior.get(id) ?? check);
  }

  const seeds = new Map();
  for (const row of fixed) {
    if (!row.args || !eligible(row) || row.setup || row.project || row.inverse || /^(conditional|roundtrip):/.test(row.source)) continue;
    const id = entryKey(row);
    if (!seeds.has(id) || seeds.get(id).args.length > row.args.length) seeds.set(id, row);
  }
  const untyped = surface.filter(row => row.arity <= 3 && eligible(row)).map(row => [row, boundaries(row)]);
  for (const [row, calls] of untyped) for (const args of calls.slice(0, 12)) add(row, args);
  for (const row of suite.checks) {
    if (row.source.startsWith('boundary:')) add(row, row.args);
  }
  for (const row of seeds.values()) {
    if (row.args.length <= 4) for (const args of boundaries(row)) add(row, args);
  }
  for (const [row, calls] of untyped) for (const args of calls.slice(12)) add(row, args);

  let remaining = 57000 - Buffer.byteLength(JSON.stringify(fixed, null, 2));
  const queues = [...groups.values()];
  for (let i = 0; fixed.length < 80 && queues.some(q => q[i]); i++) {
    for (const q of queues) {
      if (!q[i] || fixed.length === 80) continue;
      const size = Buffer.byteLength(JSON.stringify(q[i], null, 2)) + 40;
      if (size > remaining) continue;
      fixed.push(q[i]);
      remaining -= size;
    }
  }
  return { ...suite, checks: fixed };
}
