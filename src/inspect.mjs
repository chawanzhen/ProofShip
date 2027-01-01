import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { snapshot } from './payload.mjs';
import { hashFile } from './witness.mjs';
import { declarations } from './declarations.mjs';
import { readNpm } from './npm-archive.mjs';

export const MAX_ARCHIVE = 32 * 1024 * 1024;

export async function inspect(file, { format, required = [], collect = false, nodeIndex = false } = {}) {
  format ??= /\.tar\.gz$/i.test(file) ? 'tgz' : extname(file).slice(1).toLowerCase();
  if (!['tgz', 'zip', 'whl'].includes(format))
    throw Error('Expected an npm .tgz, .tar.gz, .zip or .whl file.');
  if (
    !Array.isArray(required) ||
    required.length > 512 ||
    required.some(
      path =>
        typeof path !== 'string' ||
        path.length > 1024 ||
        /[\\:\x00-\x1f]/.test(path) ||
        path.split('/').some(s => !s || s === '.' || s === '..'),
    )
  )
    throw Error('Use up to 512 exact relative file paths with forward slashes.');

  const info = await lstat(file);
  if (!info.isFile() || info.size > MAX_ARCHIVE) throw Error('Expected a regular archive up to 32 MiB.');
  let names, manifest, sha256, files;
  if (format === 'tgz') {
    const bytes = await readFile(file);
    sha256 = createHash('sha256').update(bytes).digest('hex');
    ({ names, manifest, files } = readNpm(bytes, { collect }));
  } else {
    sha256 = await hashFile(file);
    const tree = await snapshot(file, { asZip: true });
    names = new Set(tree.files.map(row => row.path));
  }
  const end = await lstat(file);
  if (info.ino !== end.ino || info.size !== end.size || info.ctimeMs !== end.ctimeMs)
    throw Error('Candidate changed during inspection.');

  const main = nodeIndex && manifest && !manifest.exports &&
    (manifest.main === undefined ? 'index' : typeof manifest.main === 'string' && manifest.main.replace(/^\.\//, ''));
  let resolved;
  if (main && /^(?:[\w-]+\/)*[\w-]+$/.test(main) && !main.split('/').some(s => /^node_modules$/i.test(s)) && !names.has(main)) {
    if (names.has(main + '.js')) resolved = main + '.js';
    else if (manifest.main && !['.json', '.node', '/package.json'].some(s => names.has(main + s)) && names.has(main + '/index.js'))
      resolved = main + '/index.js';
  }
  const { targets, skipped } = declarations(resolved ? { ...manifest, main: resolved } : manifest ?? {}, names);
  if (resolved) {
    const fields = targets.find(t => t.path === resolved).fields;
    fields[fields.indexOf('main')] = 'Node ' + resolved + ' fallback';
  }
  const byPath = new Map(targets.map(({ path, fields }) => [path, fields]));
  for (const path of new Set(required)) {
    if (!byPath.has(path)) byPath.set(path, []);
    byPath.get(path).push('required');
  }
  const results = [...byPath.keys()].sort().map(path => ({
    path,
    fields: byPath.get(path),
    present: names.has(path),
  }));
  const verdict = results.some(row => !row.present)
    ? 'MISSING'
    : !results.length || skipped.length
      ? 'UNVERIFIED'
      : 'PRESENT';
  return {
    schema: 'proofship.inspection.v1',
    verdict,
    format,
    sha256,
    package: manifest ? { name: manifest.name, version: manifest.version } : null,
    fileCount: names.size,
    ...(files && { npm: { manifest, files } }),
    targets: results,
    skipped,
  };
}
