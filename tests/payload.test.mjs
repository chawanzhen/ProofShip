import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, Zip, ZipPassThrough, zipSync } from 'fflate';
import { snapshot, validateFiles } from '../src/payload.mjs';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'proofship-payload-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function hash(input) {
  return createHash('sha256').update(input).digest('hex');
}

test('an unchanged nested tree survives repacking, ZIP order, codec and timestamps', async t => {
  const dir = await fixture(t);
  const site = join(dir, 'site');
  await mkdir(join(site, '音频'), { recursive: true });
  const data = strToU8('hello');
  const empty = new Uint8Array();
  await writeFile(join(site, '音频', 'a.txt'), data);
  await writeFile(join(site, 'empty'), empty);
  const files = [
    { path: 'empty', sha256: hash(empty), size: 0 },
    { path: '音频/a.txt', sha256: hash(data), size: data.length }
  ];
  const sha256 = hash(JSON.stringify(files));
  assert.deepEqual(await snapshot(site), { kind: 'directory', sha256, files });
  assert.equal(validateFiles(files), sha256);
  const a = join(dir, 'a.zip'), b = join(dir, 'b.ZIP');
  await writeFile(a, zipSync({ 音频: { 'a.txt': data }, empty }, { level: 0, mtime: new Date(2000, 1) }));
  await writeFile(b, zipSync({ empty, '音频/a.txt': data }, { level: 6, mtime: new Date(2015, 1) }));
  assert.notEqual(hash(await readFile(a)), hash(await readFile(b)));
  for (const path of [a, b]) assert.deepEqual(await snapshot(path), { kind: 'zip', sha256, files });
  await writeFile(join(site, '音频', 'a.txt'), 'HELLO');
  assert.notEqual((await snapshot(site)).sha256, sha256);
});

test('single-file paths use just the basename', async t => {
  const path = join(await fixture(t), 'report.html');
  await writeFile(path, 'sample');
  const files = [{ path: 'report.html', sha256: hash('sample'), size: 6 }];
  assert.deepEqual(await snapshot(path), { kind: 'file', sha256: hash(JSON.stringify(files)), files });
});

test('sort by UTF-8 bytes even when UTF-16 order differs and nested ZIPs are opaque', async t => {
  const path = join(await fixture(t), 'unicode.zip');
  const data = strToU8('opaque');
  await writeFile(path, zipSync({ '🎧.zip': data, '！.txt': data }));
  const { files } = await snapshot(path);
  assert.deepEqual(files.map(f => f.path), ['！.txt', '🎧.zip']);
  assert.equal(files[1].sha256, hash(data));
});

test('empty packages and linked trees cannot be attested', async t => {
  const dir = await fixture(t);
  await assert.rejects(snapshot(dir), /empty/i);
  const zip = join(dir, 'empty.zip');
  await writeFile(zip, zipSync({}));
  await assert.rejects(snapshot(zip), /empty/i);
  const linked = join(dir, 'linked');
  await symlink(dir, linked, 'junction');
  await assert.rejects(snapshot(linked), /link/i);
  await assert.rejects(snapshot(dir), /link/i);
});

test('ZIP entry names and kinds must identify one portable tree', async t => {
  const dir = await fixture(t);
  const zip = join(dir, 'issue.zip'), data = strToU8('foo');
  for (const contents of [
    { '../out.txt': data }, { 'a\\b': data }, { 'p/./q': data }, { 'p//q': data },
    { '/oops': data }, { 'C:/oops': data }, { 'com1.txt': data }, { 'test:stream': data },
    { 'a.': data }, { 'e\u0301': data }, { 'Draft/one': data, 'draft/two': data },
    { one: data, ONE: data }, { 'x/y': data, x: data }, { x: data, 'x/y': data },
    { link: [data, { os: 3, attrs: 0o120777 << 16 }] }, { 'fake/': data }
  ]) {
    await writeFile(zip, zipSync(contents));
    await assert.rejects(snapshot(zip), Error, Object.keys(contents).join(' '));
  }
  assert.deepEqual(await readdir(dir), ['issue.zip']);
});

test('ZIP body corruption and conflicting local header fail independently', async t => {
  const path = join(await fixture(t), 'app.zip');
  const zip = Buffer.from(zipSync({ 'index.html': strToU8('PAYLOAD') }, { level: 0 }));
  const changed = Buffer.from(zip);
  changed[changed.indexOf('PAYLOAD')] ^= 1;
  await writeFile(path, changed);
  await assert.rejects(snapshot(path), /CRC/i);
  zip[zip.indexOf('index.html')] ^= 1;
  await writeFile(path, zip);
  await assert.rejects(snapshot(path), /header/i);
});

test('streamed ZIP with deferred CRC and size resolves to the same file tree', async t => {
  const dir = await fixture(t);
  const parts = [];
  const writer = new Zip((err, data) => {
    assert.ifError(err);
    parts.push(data);
  });
  const file = new ZipPassThrough('index.txt');
  writer.add(file);
  file.push(strToU8('one'));
  file.push(strToU8('two'), true);
  writer.end();
  const encoded = Buffer.concat(parts);
  await writeFile(join(dir, 'stream.zip'), encoded);
  await writeFile(join(dir, 'index.txt'), 'onetwo');
  assert.equal((await snapshot(join(dir, 'stream.zip'))).sha256, (await snapshot(join(dir, 'index.txt'))).sha256);
  encoded[encoded.indexOf('onetwo') + 10] ^= 1;
  await writeFile(join(dir, 'stream.zip'), encoded);
  await assert.rejects(snapshot(join(dir, 'stream.zip')), /descriptor/i);
});

test('duplicate central names and an understated file count cannot hide a member', async t => {
  const path = join(await fixture(t), 'two.zip');
  const source = Buffer.from(zipSync({ 'first.txt': strToU8('one'), 'other.txt': strToU8('two') }));
  const renamed = Buffer.from(source);
  renamed.write('first.txt', source.indexOf('other.txt'));
  renamed.write('first.txt', source.lastIndexOf('other.txt'));
  await writeFile(path, renamed);
  await assert.rejects(snapshot(path), /duplicate/i);
  source.writeUInt16LE(1, source.length - 22 + 8);
  source.writeUInt16LE(1, source.length - 22 + 10);
  await writeFile(path, source);
  await assert.rejects(snapshot(path), /layout/i);
});

test('manifest validation rejects unsorted, duplicate, oversized and malformed rows', () => {
  const a = { path: 'a', sha256: hash('a'), size: 1 };
  const b = { ...a, path: 'b' };
  for (const rows of [[], null, [null], [b, a], [a, a], [a, { ...a, path: 'a/b' }],
    [{ ...a, path: '../x' }], [{ ...a, sha256: 'W'.repeat(64) }], [{ ...a, timestamp: 1 }],
    [{ ...a, size: -1 }], [{ ...a, size: 0.1 }], [{ ...a, size: 2 ** 30 }, b]]) {
    assert.throws(() => validateFiles(rows));
  }
});
