import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, opendir } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { promisify } from 'node:util';
import { crc32 } from 'node:zlib';
import yauzl from 'yauzl';

const MAX_BYTES = 2 ** 30;
const MAX_ENTRIES = 10_000;
const compare = (a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path));

// Track implicit directories too. For example, "JS/a" and "js/b" refer to
// different directories on some machines and the same directory on others.
export function namespace() {
  const root = new Map();
  let bytes = 0, entries = 0;
  return (path, size, directory = false) => {
    if (++entries > MAX_ENTRIES) throw new Error('Payload exceeds 10000 entries');
    if (!Number.isSafeInteger(size) || size < 0 || (bytes += size) > MAX_BYTES)
      throw new Error('Invalid size or payload exceeds 1 GiB');
    if (typeof path !== 'string' || !path.isWellFormed() || path.normalize('NFC') !== path ||
        Buffer.byteLength(path) > 1024) throw new Error('Expected a short NFC UTF-8 payload path');
    const parts = path.split('/');
    if (parts.length > 64) throw new Error('Payload path exceeds 64 levels');
    let children = root;
    for (const [i, part] of parts.entries()) {
      if (!part || Buffer.byteLength(part) > 255 || /[\\:*?"<>|\x00-\x1f\x7f]|[. ]$/u.test(part) ||
          /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(\.|$)/i.test(part))
        throw new Error('Nonportable payload path: ' + JSON.stringify(path));
      const key = part.toUpperCase().normalize('NFC');
      const last = i === parts.length - 1;
      const folder = !last || directory;
      const item = children.get(key) ?? { part, folder, children: new Map() };
      if (item.part !== part || item.folder !== folder || (last && item.explicit))
        throw new Error('Duplicate or ambiguous payload path: ' + path);
      if (last) item.explicit = true;
      children.set(key, item);
      children = item.children;
    }
  };
}

export function validateFiles(files) {
  if (!Array.isArray(files) || !files.length) throw new Error('Empty or invalid payload manifest');
  const reserve = namespace();
  const rows = [];
  for (const row of files) {
    if (!row || Object.keys(row).length !== 3 || typeof row.sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(row.sha256)) throw new Error('Invalid payload file record');
    const { path, sha256, size } = row;
    reserve(path, size);
    if (rows.length && compare(rows.at(-1), row) >= 0) throw new Error('Payload paths must be in UTF-8 byte order');
    rows.push({ path, sha256, size });
  }
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}

async function digest(stream, path, size, expectedCRC) {
  const hash = createHash('sha256');
  let count = 0, crc = 0;
  for await (const chunk of stream) {
    count += chunk.length;
    if (count > size) throw new Error('Payload grew while reading: ' + path);
    hash.update(chunk);
    if (expectedCRC !== undefined) crc = crc32(chunk, crc);
  }
  if (count !== size) throw new Error('Payload size mismatch: ' + path);
  if (expectedCRC !== undefined && crc !== expectedCRC) throw new Error('ZIP CRC mismatch: ' + path);
  return { path, sha256: hash.digest('hex'), size };
}

async function readZip(target, files, reserve) {
  const zip = await yauzl.openPromise(target, { autoClose: false, strictFileNames: true });
  try {
    const ranges = [];
    // yauzl 3.4.0's Promise wrapper delegates to the high-level API.
    const readRange = promisify(zip.openReadStreamLowLevel.bind(zip));
    // Classic ZIPs end with a 22-byte record and an optional comment.
    // Subtract each central record to find where the member data should end.
    let central = zip.fileSize - 22 - zip.comment.length;
    for await (const entry of zip.eachEntry()) {
      central -= 46 + entry.fileNameLength + entry.extraFieldLength + entry.fileCommentLength;
      const { fileName, fileNameRaw, externalFileAttributes: attrs, generalPurposeBitFlag: flags } = entry;
      if (!fileNameRaw.equals(Buffer.from(fileName)) || (!(flags & 0x800) && /[^\x00-\x7f]/.test(fileName)))
        throw new Error('ZIP entry needs an unambiguous UTF-8 filename');
      const directory = fileName.endsWith('/');
      const path = directory ? fileName.slice(0, -1) : fileName;
      const type = attrs >>> 28;
      if ((type && type !== (directory ? 4 : 8)) || (attrs & 0x400) || (!directory && (attrs & 0x10)))
        throw new Error('Unsupported ZIP link or file type: ' + path);
      if (entry.isEncrypted() || (directory && entry.uncompressedSize !== 0))
        throw new Error('Encrypted ZIP entry or nonempty directory record: ' + path);
      reserve(path, entry.uncompressedSize, directory);

      // The central index selects a member. Local headers must agree, with
      // deferred size and CRC allowed for writers using a data descriptor.
      const local = await zip.readLocalFileHeaderPromise(entry);
      const localName = yauzl.getFileNameLowLevel(flags, local.fileName, yauzl.parseExtraFields(local.extraField), true);
      // Some stream writers (including fflate) set bit 3 only locally.
      // Require the actual descriptor bytes to match the final values.
      const deferred = local.generalPurposeBitFlag & 8;
      const differs = field => local[field] !== entry[field] && !(deferred && local[field] === 0);
      if (!local.fileName.equals(fileNameRaw) || localName !== fileName || (flags | deferred) !== local.generalPurposeBitFlag ||
          entry.compressionMethod !== local.compressionMethod || ['crc32', 'compressedSize', 'uncompressedSize'].some(differs))
        throw new Error('Inconsistent ZIP local header: ' + path);
      const end = local.fileDataStart + entry.compressedSize;
      if (end > central) throw new Error('ZIP entry overlaps central directory: ' + path);
      const descriptor = deferred && [entry.crc32, entry.compressedSize, entry.uncompressedSize];
      ranges.push([entry.relativeOffsetOfLocalHeader, end, descriptor]);
      const row = await digest(await zip.openReadStreamPromise(entry), path, entry.uncompressedSize, entry.crc32);
      if (!directory) files.push(row);
    }
    ranges.sort(([a], [b]) => a - b);
    // Reject unindexed members, prepended data and overlapping entries.
    // A classic ZIP data descriptor is 12 bytes, or 16 with its signature.
    if (ranges.length && ranges[0][0] !== 0) throw new Error('Unexpected ZIP prefix');
    for (const [i, [, end, descriptor]] of ranges.entries()) {
      const gap = (ranges[i + 1]?.[0] ?? central) - end;
      if (descriptor ? gap !== 12 && gap !== 16 : gap !== 0)
        throw new Error('Unexpected ZIP member layout or unsupported ZIP64');
      if (descriptor) {
        const data = await buffer(await readRange(end, gap, 0, gap, false, gap));
        if (gap === 16) descriptor.unshift(0x08074b50);
        if (descriptor.some((value, j) => value !== data.readUInt32LE(j * 4)))
          throw new Error('Inconsistent ZIP data descriptor');
      }
    }
  } finally {
    zip.close();
  }
}

// An argument can open a file under another spelling on case-insensitive volumes.
async function entryName(parent, part) {
  const exact = Buffer.from(part);
  const folded = part.toUpperCase();
  for await (const entry of await opendir(parent, { encoding: 'buffer' })) {
    if (entry.name.equals(exact)) return part;
    const name = entry.name.toString();
    if (name.toUpperCase() !== folded || !Buffer.from(name).equals(entry.name)) continue;
    const requested = await lstat(join(parent, part), { bigint: true });
    const actual = await lstat(join(parent, name), { bigint: true });
    if (requested.dev === actual.dev && requested.ino === actual.ino) return name;
  }
  throw new Error('Cannot identify directory entry: ' + part);
}

export async function snapshot(target, {raw = false, asZip = false, inputRoot} = {}) {
  const root = resolve(inputRoot ?? '', target);
  const files = [];
  const reserve = namespace();
  const initial = await lstat(root);
  const kind = initial.isDirectory() ? 'directory' : !raw && (asZip || /\.zip$/i.test(root)) ? 'zip' : 'file';
  async function visit(full, path, stat) {
    if (stat.isSymbolicLink() || (stat.isFile() && stat.nlink > 1))
      throw new Error('Linked payload entry: ' + path);
    if (stat.isDirectory()) {
      if (full !== root) reserve(path, 0, true);
      for await (const item of await opendir(full, { encoding: 'buffer' })) {
        const name = item.name.toString();
        if (!Buffer.from(name).equals(item.name)) throw new Error('Invalid UTF-8 filename');
        const child = join(full, name);
        await visit(child, path ? path + '/' + name : name, await lstat(child));
      }
    } else if (!stat.isFile()) {
      throw new Error('Unsupported payload type: ' + path);
    } else if (kind === 'zip') {
      if (stat.size > MAX_BYTES + 64 * 1024 ** 2) throw new Error('ZIP exceeds 1088 MiB');
      await readZip(full, files, reserve);
    } else {
      reserve(path, stat.size);
      files.push(await digest(createReadStream(full), path, stat.size));
    }
    const after = await lstat(full);
    if (stat.ino !== after.ino || stat.size !== after.size || stat.ctimeMs !== after.ctimeMs)
      throw new Error('Payload changed while reading: ' + path);
  }
  let path = kind === 'zip' ? basename(root) : '';
  if (inputRoot || kind === 'file') {
    let parent = inputRoot ?? dirname(root);
    const parts = inputRoot ? target.split('/') : [basename(root)];
    const names = [];
    for (const part of parts) {
      names.push(await entryName(parent, part));
      parent = join(parent, part);
    }
    path = names.join('/');
  }
  await visit(root, path, initial);
  files.sort(compare);
  return { kind, sha256: validateFiles(files), files };
}
