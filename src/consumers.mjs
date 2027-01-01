import { lstat, readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import satisfies from 'semver/functions/satisfies.js';
import { inspect } from './inspect.mjs';
import { scenarios } from './scenarios.mjs';

// Archives are data only. The package under test is the only code executed.
async function pinned(file) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > 16384) throw Error('Expected a small consumer manifest.');
  const pins = JSON.parse(await readFile(file, 'utf8'));
  const hashes = new Set();
  if (!Array.isArray(pins) || !pins.length || pins.length > 8)
    throw Error('Supply between one and eight pinned consumer archives.');
  for (const pin of pins) {
    if (typeof pin?.file !== 'string' || !/^[\w-][\w.-]*\.tgz$/.test(pin.file) ||
        typeof pin.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(pin.sha256) || hashes.has(pin.sha256))
      throw Error('Invalid or duplicate consumer pin.');
    hashes.add(pin.sha256);
  }
  return pins;
}

async function inventory(directory) {
  if (!(await lstat(directory)).isDirectory()) throw Error('Expected a consumer directory.');
  const names = (await readdir(directory)).filter(name => name.endsWith('.tgz')).sort();
  if (names.length > 256) throw Error('Discover accepts at most 256 archives.');
  let size = 0;
  for (const name of names) size += (await lstat(join(directory, name))).size;
  if (size > 128 * 1024 * 1024) throw Error('Consumer directory exceeds 128 MiB.');
  return names.map(file => ({ file }));
}

export async function downstream(file, target, surface, directory) {
  const auto = directory !== undefined;
  if (auto && file !== undefined) throw Error('Choose --consumers or --discover.');
  if (!auto && file === undefined) return { calls: [], sources: [] };
  const pins = auto ? await inventory(directory) : await pinned(file);
  const discovery = { scanned: pins.length, invalid: 0, compatible: 0 };
  const matches = [];
  for (const pin of pins) {
    let archive;
    try {
      archive = await inspect(join(directory ?? dirname(file), pin.file), { collect: true });
    } catch (error) {
      if (!auto) throw error;
      discovery.invalid++;
      continue;
    }
    const { npm, sha256 } = archive;
    if (!auto && sha256 !== pin.sha256) throw Error('Consumer archive digest mismatch.');
    const { name, version, dependencies, peerDependencies, optionalDependencies } = npm.manifest;
    const range = optionalDependencies?.[target.name] ?? dependencies?.[target.name] ?? peerDependencies?.[target.name];
    if (name === target.name || typeof range !== 'string' || !range.trim() || range.length > 256) {
      if (auto) continue;
      throw Error('Expected a downstream project declaring the target package.');
    }
    const compatible = satisfies(target.version, range);
    if (auto && !compatible) continue;
    if (compatible) discovery.compatible++;
    const files = new Map();
    if (compatible) for (const [path, bytes] of npm.files) {
      if (/\.[cm]?js$/i.test(path) && bytes.length <= 131072 && bytes.includes(target.name)) files.set(path, bytes);
    }
    const rows = scenarios({ manifest: target, files, external: true, consumer: sha256 }, surface);
    matches.push({ rows, source: { name, version, sha256, range, compatible, files: files.size, candidates: rows.length } });
  }
  // Prefer useful examples and independent projects over versions of one package.
  if (auto) matches.sort((a, b) => b.rows.length - a.rows.length);
  const sources = [], groups = [];
  for (const { rows, source } of matches) {
    if (auto && sources.some(s => s.name === source.name)) continue;
    groups.push(rows);
    sources.push(source);
    if (sources.length === 8) break;
  }
  // Interleave consumers so one large application cannot exhaust the budget.
  const calls = [], seen = new Set();
  for (let i = 0; i < 32 && calls.length < 32; i++) {
    for (const group of groups) {
      const row = group[i];
      if (!row || calls.length === 32) continue;
      const id = JSON.stringify([row.mode, row.export, row.receiver, row.args]);
      if (seen.has(id)) continue;
      seen.add(id);
      calls.push(row);
    }
  }
  return { calls, sources, ...(auto && { discovery }) };
}
