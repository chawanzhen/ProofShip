import { gunzipSync } from 'node:zlib';
import { Parser } from 'tar/core';
import { namespace } from './payload.mjs';

export function readNpm(bytes, { collect = false } = {}) {
  const { buffer: tar, engine } = gunzipSync(bytes, { info: true, maxOutputLength: 128 * 1024 ** 2 });
  if (bytes.subarray(engine.bytesWritten).some(Boolean))
    throw new Error('Unexpected data after gzip stream');

  const parser = new Parser({ strict: true });
  parser.push(tar);
  parser.end();
  const reserve = namespace();
  const names = new Set();
  const contents = new Map();
  let chunks, event;
  while ((event = parser.next())) {
    if (event.type === 'end') break;
    if (event.type === 'body' && chunks) chunks.push(event.data);
    if (event.type !== 'entry') continue;

    const { path, type, size } = event.entry;
    const directory = type === 'Directory';
    if (!directory && type !== 'File' && type !== 'OldFile')
      throw new Error('Unsupported tar entry type: ' + type);
    if (!path.startsWith('package/') || path.includes('\uFFFD'))
      throw new Error('Invalid npm archive path');
    reserve(directory ? path.replace(/\/$/, '') : path, size, directory);
    chunks = undefined;
    if (directory) continue;
    const name = path.slice('package/'.length);
    if (name === 'package.json' && size > 1024 ** 2) throw new Error('package.json exceeds 1 MiB');
    names.add(name);
    if (collect || name === 'package.json') {
      chunks = [];
      contents.set(name, chunks);
    }
  }

  // Parser stops at the first zero block, even if more members follow it.
  const tail = tar.subarray(parser.position);
  if (tail.length < 1024 || tail.length % 512 || tail.some(Boolean))
    throw new Error('Invalid tar end blocks');
  if (!names.has('package.json')) throw new Error('Missing package/package.json');
  let manifest;
  try {
    const json = Buffer.concat(contents.get('package.json'));
    manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(json));
  } catch {
    throw new Error('Invalid UTF-8 JSON in package/package.json');
  }
  if (
    typeof manifest?.name !== 'string' ||
    !manifest.name.trim() ||
    typeof manifest.version !== 'string' ||
    !manifest.version.trim()
  )
    throw new Error('package.json requires a name and version');
  const result = { manifest, names };
  if (collect) result.files = new Map([...contents].map(([path, parts]) => [path, Buffer.concat(parts)]));
  return result;
}
