import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zipSync } from 'fflate';
import { check } from '../src/check.mjs';
import { hashFile, record } from '../src/witness.mjs';
import assert from 'node:assert/strict';

const project = fileURLToPath(new URL('../', import.meta.url));
const recipe = join(project, 'proofship.json');
const withPack = process.argv.includes('--knolo');
const keep = process.argv.includes('--keep');
const parent = keep ? join(project, '.proofship') : tmpdir();
if (keep) await mkdir(parent, { recursive: true });
const root = await mkdtemp(join(parent, 'demo-'));

async function archive(dest, dir, level) {
  const html = await readFile(join(dir, 'index.html'));
  await writeFile(dest, zipSync({ 'index.html': html }, { level, mtime: new Date(2020, 0, 2) }));
}

try {
  const full = await record(recipe, join(root, 'reference'));
  const partial = JSON.parse(await readFile(recipe, 'utf8'));
  delete partial.smoke;
  // Run a real second build without smoke, preserving the same source tree.
  const fixture = join(root, 'examples', 'cuefit', 'src');
  await mkdir(fixture, { recursive: true });
  const body = JSON.parse(await readFile(full.evidence, 'utf8'));
  for (const { path } of body.inputs.files) await copyFile(join(project, path), join(root, path));
  const partialRecipe = join(root, 'preview.json');
  await writeFile(partialRecipe, JSON.stringify(partial, null, 2) + '\n');
  const limited = await record(partialRecipe, join(root, 'limited'));
  assert.equal(limited.payloadSha256, full.payloadSha256);

  const stale = join(root, 'old');
  await mkdir(stale);
  execFileSync(process.execPath, [join(fixture, 'build.mjs'), stale, '--stale']);
  const result = { policies: {}, cases: [] };
  for (const id of ['stale', 'untested', 'fixed', 'repacked']) {
    const file = id + '.zip',
      candidate = join(root, file);
    const missing = id === 'untested';
    const { evidence, pin } = missing ? limited : full;
    const dir = id === 'stale' ? stale : join(root, missing ? 'limited' : 'reference', 'payload');
    await archive(candidate, dir, id === 'repacked' ? 0 : 9);
    const entry = { id, file, archiveSha256: await hashFile(candidate), results: {} };
    for (const policy of withPack ? ['local', 'preview', 'release'] : ['local']) {
      const report = await check({
        recipe: missing ? partialRecipe : recipe,
        evidence,
        pin,
        candidate,
        policy,
      });
      result.policies[policy] = report.policy;
      for (const k of ['expectedPayloadSha256', 'actualPayloadSha256', 'sourceSha256', 'checks', 'changes'])
        entry[k] = report[k];
      const { verdict, reasons } = report;
      entry.results[policy] = { verdict, reasons };
      const expected =
        id === 'stale' ? 'MISMATCH' : missing && policy !== 'preview' ? 'UNVERIFIED' : 'PASS';
      assert.equal(verdict, expected);
      console.log(file.padEnd(18), policy.padEnd(9), verdict, reasons.join(', '));
    }
    result.cases.push(entry);
  }
  const [old, unproved, current, other] = result.cases;
  assert.equal(old.changes[0].path, 'index.html');
  assert.equal(unproved.archiveSha256, current.archiveSha256);
  assert.notEqual(other.archiveSha256, current.archiveSha256);
  assert.equal(other.actualPayloadSha256, current.actualPayloadSha256);
  assert.equal(new Set(result.cases.map(c => c.sourceSha256)).size, 1);
  if (keep) {
    await writeFile(join(root, 'cases.json'), JSON.stringify(result, null, 2) + '\n');
    console.log('Demo files: ' + root);
  }
} finally {
  if (!keep) await rm(root, { recursive: true, force: true });
}
