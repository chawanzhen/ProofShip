import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { Header, Pax } from 'tar/core';
import { readNpm } from '../src/npm-archive.mjs';
import { inspect } from '../src/inspect.mjs';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function member(path, content = '', type = 'File') {
  const body = Buffer.from(content);
  const linkpath = type.endsWith('Link') ? 'package/package.json' : '';
  const header = new Header({ path, type, size: body.length, linkpath });
  header.encode();
  return Buffer.concat([header.block, body, Buffer.alloc((512 - body.length % 512) % 512)]);
}

const manifest = { name: '@demo/pkg', version: '1.0.0', main: './lib/main.js' };
const json = member('package/package.json', JSON.stringify(manifest));
const end = Buffer.alloc(1024);
const gzip = (...parts) => gzipSync(Buffer.concat(parts));

test('only runtime mode resolves unambiguous extensionless main or directory index', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'ps-resolve-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'base.tgz');
  for (const [paths, expected] of [[['lib.js'], 'PRESENT'], [['lib/index.js'], 'PRESENT'],
    [['lib/index.js', 'lib/package.json'], 'UNVERIFIED'], [['lib/index.js', 'lib.node'], 'UNVERIFIED']]) {
    const header = member('package/package.json', JSON.stringify({ ...manifest, main: './lib' }));
    await writeFile(file, gzip(header, ...paths.map(p => member('package/' + p)), end));
    assert.equal((await inspect(file)).verdict, 'UNVERIFIED');
    assert.equal((await inspect(file, { nodeIndex: true })).verdict, expected);
  }
});

test('only regular files under package/ count, including empty files and PAX names', () => {
  const longName = 'lib/' + 'a'.repeat(120) + '.js';
  const archive = gzip(
    member('package/', '', 'Directory'), member('package/lib/', '', 'Directory'),
    member('package/lib/main.js', 'throw new Error()'), json, member('package/empty'),
    new Pax({ path: 'package/' + longName }).encode(), member('package/short'), end, end,
  );
  assert.deepEqual(readNpm(archive), {
    manifest, names: new Set(['lib/main.js', 'package.json', 'empty', longName]),
  });
});

test('rejects unsafe, duplicate or conflicting names and nonregular members', () => {
  for (const path of [
    'other/x', 'package.json', '/package/x', 'package/../x', 'package/./x',
    'package/a\\b', 'package//x', 'package/package.json', 'package/package.json/x',
  ]) assert.throws(() => readNpm(gzip(json, member(path), end)), Error, path);
  const pax = new Pax({ path: 'package/../outside' }).encode();
  assert.throws(() => readNpm(gzip(json, pax, member('package/safe'), end)));
  for (const type of ['Link', 'SymbolicLink', 'FIFO', 'BlockDevice'])
    assert.throws(() => readNpm(gzip(json, member('package/x', '', type), end)), Error, type);
});

test('requires a valid UTF-8 package.json containing a name and version', () => {
  assert.throws(() => readNpm(gzip(member('package/lib/package.json', JSON.stringify(manifest)), end)));
  const invalid = Buffer.from(JSON.stringify(manifest));
  invalid[invalid.indexOf('@')] = 0xff;
  for (const content of ['', '{', 'null', '{}', '{"name":5,"version":"1"}', '{"name":"x","version":5}', invalid])
    assert.throws(() => readNpm(gzip(member('package/package.json', content), end)));
});

test('requires valid headers, gzip integrity and two or more full zero end blocks', () => {
  const corrupt = member('package/x');
  corrupt[8] ^= 1;
  const archive = gzip(json, end);
  for (const bad of [
    gzip(corrupt, json, end), archive.subarray(0, -1), gzip(json), gzip(json, Buffer.alloc(512)),
    gzip(json, Buffer.alloc(1023), Buffer.of(1)), gzip(json, end, Buffer.alloc(1)), gzip(json, end, json, end),
    Buffer.concat([archive, Buffer.from([0, 1])]),
  ]) assert.throws(() => readNpm(bad));
});

test('caps package.json at 1 MiB and counts directories toward the 10000-entry limit', () => {
  const padded = JSON.stringify(manifest).padEnd(1024 ** 2);
  assert.deepEqual(readNpm(gzip(member('package/package.json', padded), end)).manifest, manifest);
  assert.throws(() => readNpm(gzip(member('package/package.json', padded + ' '), end)));
  const files = Array.from({ length: 9999 }, (_, i) => member('package/' + i));
  assert.equal(readNpm(gzip(json, ...files, end)).names.size, 10000);
  assert.throws(() => readNpm(gzip(json, ...files, member('package/lib/', '', 'Directory'), end)));
});
