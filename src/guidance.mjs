import { isDeepStrictEqual as same } from 'node:util';
import { eligible } from './explore.mjs';
import { instrument } from './instrument.mjs';
import { traceBatch } from './probe.mjs';
import { withConsumer } from './runtime.mjs';

function neighbors(site, arg) {
  const n = site.value;
  if (typeof n === 'number') {
    if (Math.abs(n) > 10000 || Object.is(n, -0)) return [];
    const values = [n, n - 1, n + 1];
    if (!site.length) return values;
    return values.filter(x => Number.isInteger(x) && x >= 0 && x <= 96)
      .map(x => Array.isArray(arg) ? Array(x).fill(0) : 'a'.repeat(x));
  }
  if (typeof n === 'string') {
    if (n.length > 100 || !n.isWellFormed() || /[\x00-\x08]/.test(n)) return [];
    return [n, n.toUpperCase(), n.toLowerCase(), n + ' '];
  }
  if (typeof n === 'boolean') return [n, !n];
  return [null, 0, '', false, [], {}, true];
}

const key = c => JSON.stringify([c.mode, c.export, c.args]);
const plain = c => c.args?.length && c.args.length <= 3 && eligible(c) &&
  !c.setup && !c.receiver && !c.project && !c.inverse && !c.aliases &&
  !/^(conditional|roundtrip):/.test(c.source) && Buffer.byteLength(key(c)) <= 768;

// Only use the instrumented copy for input selection. Replaying a call on the
// unmodified baseline twice is still required by extendSuite.
export async function guided(npm, checks, first, second) {
  const { files, sites } = instrument(npm);
  const report = { sites: sites.length, initialEdges: 0, attempts: 0, newEdges: 0, discoveries: [] };
  const chosen = [];
  const seeds = checks.flatMap((c, i) => plain(c) && first[i]?.status === 'PASS' &&
    same(first[i], second[i]) ? [{ check: c, result: first[i] }] : []);
  if (!seeds.length || !sites.length) return { checks: chosen, report };

  await withConsumer({ ...npm, files }, (root, name) => {
    const trace = rows => traceBatch(root, name, rows, sites.length);
    const originals = trace(seeds.map(s => s.check));
    const covered = new Set(), frontier = new Map();
    for (const [i, { edges, ...result }] of originals.entries()) {
      if (!same(result, seeds[i].result)) continue;
      for (const edge of edges) {
        covered.add(edge);
        const seed = seeds[i].check;
        const id = JSON.stringify([seed.mode, seed.export, edge]);
        if (!frontier.has(id)) frontier.set(id, { seed, edge });
      }
    }
    report.initialEdges = covered.size;
    const seen = new Set(checks.map(key)), pending = [];
    for (const { seed, edge } of frontier.values()) {
      if (covered.has(edge ^ 1)) continue;
      const site = sites[edge >> 1];
      for (const [i, arg] of seed.args.entries()) {
        for (const value of neighbors(site, arg)) {
          const call = { mode: seed.mode, export: seed.export, args: seed.args.with(i, value),
            source: 'explore:path:' + (edge >> 1), returns: 'sync' };
          const id = key(call);
          if (seen.has(id) || Buffer.byteLength(id) > 1024) continue;
          seen.add(id);
          pending.push(call);
          if (pending.length === 96) break;
        }
        if (pending.length === 96) break;
      }
      if (pending.length === 96) break;
    }
    if (!pending.length) return;
    report.attempts = pending.length;
    const runs = trace(pending);
    for (const [i, { status, edges }] of runs.entries()) {
      if (status !== 'PASS') continue;
      const novel = edges.filter(edge => !covered.has(edge));
      if (!novel.length) continue;
      for (const edge of novel) covered.add(edge);
      const { returns, ...check } = pending[i];
      chosen.push(check);
      report.discoveries.push({ source: check.source, edges: novel.map(edge => {
        const { file, line } = sites[edge >> 1];
        return { site: edge >> 1, file, line, outcome: !!(edge & 1) };
      }) });
      report.newEdges += novel.length;
      if (chosen.length === 24) break;
    }
  });
  return { checks: chosen, report };
}
