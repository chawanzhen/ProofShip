import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const { values } = parseArgs({
  options: {
    download: { type: 'boolean' }, dir: { type: 'string' },
    json: { type: 'boolean' }, preflight: { type: 'boolean' },
  },
});
const dir = resolve(values.dir || '.proofship/field');
const entry = values.preflight ? '../../dist/proofship.cjs' : '../../bin/proofship.mjs';
const cli = fileURLToPath(new URL(entry, import.meta.url));
const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url)));
if (values.download) await mkdir(dir, { recursive: true });

async function acquire(c) {
  const url = new URL(c.url);
  assert(['https://registry.npmjs.org', 'https://files.pythonhosted.org'].includes(url.origin));
  const name = url.pathname.split('/').pop();
  assert(/^[\w.-]+\.(tgz|whl)$/.test(name));
  const file = join(dir, name);
  let bytes,
    fresh = false;
  try {
    bytes = await readFile(file);
  } catch (error) {
    if (error.code !== 'ENOENT' || !values.download) throw error;
    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw Error('HTTP ' + res.status);
    bytes = Buffer.from(await res.arrayBuffer());
    fresh = true;
  }
  assert.equal(createHash('sha256').update(bytes).digest('hex'), c.sha256, 'Archive digest mismatch');
  if (fresh) await writeFile(file, bytes, { flag: 'wx' });
  return file;
}

const rows = [];
for (const c of cases) {
  const id = c.name + '@' + c.version;
  try {
    const file = await acquire(c);
    const mode = values.preflight ? ['--sha256', c.sha256] : ['--json'];
    const args = [cli, 'inspect', file, ...mode, ...c.required.flatMap(p => ['--require', p])];
    const child = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 30000 });
    if (child.error) throw child.error;
    const result = JSON.parse(child.stdout);
    assert.equal(result.schema, values.preflight ? 'proofship.preflight.v1' : 'proofship.inspection.v1', result.message);
    if (values.preflight) assert.equal(result.expectedSha256, c.sha256);
    assert.equal(result.sha256, c.sha256);
    assert.equal(result.fileCount, c.files);
    if (file.endsWith('.tgz')) assert.deepEqual(result.package, { name: c.name, version: c.version });
    assert(result.targets.length > 0);
    const missing = result.targets.filter(t => !t.present).map(t => t.path);
    assert.deepEqual(missing, c.missing);
    assert.deepEqual(result.skipped,c.skipped || []);
    const status = missing.length ? 'MISSING' : c.skipped?.length ? 'UNVERIFIED' : 'PRESENT';
    assert.equal(result.verdict, status);
    assert.equal(child.status, { PRESENT: 0, MISSING: 1, UNVERIFIED: 3 }[status]);
    rows.push({ id, sample: c.sample, url: c.url, exit: child.status, ...result });
    if (!values.json) console.log(status.padEnd(11), id, missing.join(', '));
  } catch (error) {
    rows.push({ id, verdict: 'ERROR', message: error.message });
    console.error(id, error.message);
    process.exitCode = 1;
  }
}
if (values.json) console.log(JSON.stringify(rows, null, 2));
else
  console.log(
    Object.fromEntries(
      ['MISSING', 'PRESENT', 'UNVERIFIED', 'ERROR'].map(k => [k, rows.filter(r => r.verdict === k).length]),
    ),
  );
