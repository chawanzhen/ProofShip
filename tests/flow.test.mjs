import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { mkdir, writeFile, readFile, rename, rm, mkdtemp, access, symlink } from 'node:fs/promises';
import { record, hashFile } from '../src/witness.mjs';
import { check } from '../src/check.mjs';
import { zipSync } from 'fflate';
const cli = fileURLToPath(new URL('../bin/proofship.mjs', import.meta.url));
const node = (script, ...args) => ['node', '-e', script, ...args];
const base = {
  inputs: ['src'],
  test: node("if(require('node:fs').readFileSync('src/page','utf8')!=='fresh')process.exit(8)"),
  build: node("require('node:fs').copyFileSync('src/page',process.argv[1]+'/index.html')", '{out}'),
  smoke: node(
    "if(require('node:fs').readFileSync(process.argv[1]+'/index.html','utf8')!=='fresh')process.exit(9)",
    '{out}',
  ),
};
async function setup(t, changes = {}) {
  const root = await mkdtemp(join(tmpdir(), 'proofship test '));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = name => join(root, name);
  await mkdir(path('src'));
  await writeFile(path('src/page'), 'fresh');
  const recipe = path('recipe.json'),
    dest = path('dist'),
    candidate = path('送审.zip');
  const body = { ...base, ...changes };
  await writeFile(recipe, JSON.stringify(body));
  const zip = items =>
    writeFile(
      candidate,
      zipSync(Object.fromEntries(Object.entries(items).map(([k, v]) => [k, Buffer.from(v)]))),
    );
  await zip({ 'index.html': 'fresh' });
  const invoke = (...args) => {
    const r = spawnSync(process.execPath, [cli, ...args, '--recipe', recipe, '--json'], {
      cwd: root,
      encoding: 'utf8',
    });
    return { exit: r.status, ...JSON.parse(r.stdout) };
  };
  return {
    root,
    path,
    recipe,
    dest,
    candidate,
    body,
    zip,
    invoke,
    capture: async () => ({ recipe, candidate, ...(await record(recipe, dest)) }),
  };
}

test('source passes, but the stale package changes exactly one file', async t => {
  const f = await setup(t),
    ref = await f.capture();
  assert.equal((await check(ref)).verdict, 'PASS');
  await f.zip({ 'index.html': 'old' });
  const r = await check(ref);
  assert.equal(r.verdict, 'MISMATCH');
  assert.deepEqual(r.reasons, ['PAYLOAD_CHANGED']);
  assert.deepEqual(
    r.changes.map(d => [d.path, d.type]),
    [['index.html', 'changed']],
  );
  await f.zip({ 'index2.html': 'fresh' });
  assert.deepEqual(
    (await check(ref)).changes.map(d => d.type),
    ['missing', 'added'],
  );
});
test('single-file checks use the basename on disk regardless of argument case', async t => {
  const f = await setup(t);
  const candidate = f.path('index.html');
  const upper = f.path('INDEX.HTML');
  await writeFile(candidate, 'fresh');
  if (!existsSync(upper)) return t.skip('requires case-insensitive lookup');
  const ref = await f.capture();
  assert.equal((await check({ ...ref, candidate: upper })).verdict, 'PASS');
  await rename(candidate, upper);
  const result = await check({ ...ref, candidate });
  assert.deepEqual(result.reasons, ['PAYLOAD_CHANGED']);
  assert.deepEqual(result.changes.map(d => d.path), ['index.html', 'INDEX.HTML']);
});
for (const [from, to, expected] of [
  ['src/page', 'src/PAGE', 'src/PAGE'],
  ['src', 'SRC', 'SRC/page'],
])
  test('case-only rename of ' + from + ' invalidates an explicit input', async t => {
    const f = await setup(t, { inputs: ['src/page'] });
    if (!existsSync(f.path(to))) return t.skip('requires case-insensitive lookup');
    const ref = await f.capture();
    await rename(f.path(from), f.path(to));
    const result = await check(ref);
    assert.deepEqual(result.reasons, ['INPUTS_CHANGED']);
    assert.deepEqual(result.inputChanges.map(d => d.path), ['src/page', expected]);
  });
test('absent and substituted evidence pins never clear a shipment', async t => {
  const ref = await (await setup(t)).capture();
  assert.equal((await check({ ...ref, pin: null })).verdict, 'UNVERIFIED');
  assert.deepEqual((await check({ ...ref, pin: '0'.repeat(64) })).reasons, ['PIN_MISMATCH']);
  const v = JSON.parse(await readFile(ref.evidence));
  v.payload.files[0].size++;
  await writeFile(ref.evidence, JSON.stringify(v));
  await assert.rejects(check(ref), /inconsistent/);
});
test('dirty inputs and changed test plans invalidate a matching ZIP', async t => {
  const f = await setup(t),
    ref = await f.capture();
  await writeFile(f.path('src/page'), 'other');
  const r = await check(ref);
  assert.deepEqual(r.reasons, ['INPUTS_CHANGED']);
  assert.equal(r.inputChanges[0].path, 'src/page');
  await writeFile(
    f.recipe,
    JSON.stringify({ ...base, test: node("require('node:fs').writeFileSync('EXECUTED','1')") }),
  );
  const after = await check(ref);
  assert(after.reasons.includes('RECIPE_CHANGED'));
  await assert.rejects(access(f.path('EXECUTED')), { code: 'ENOENT' });
});
test('source-only cannot assert artifact coverage', async t => {
  const f = await setup(t, { smoke: undefined }),
    ref = await f.capture();
  assert.deepEqual((await check(ref)).reasons, ['ARTIFACT_MISSING']);
  const body = JSON.parse(await readFile(ref.evidence));
  body.runs.push({ ...body.runs[0], step: 'artifact' });
  await writeFile(ref.evidence, JSON.stringify(body));
  await assert.rejects(check({ ...ref, pin: await hashFile(ref.evidence) }), /steps/);
});
for (const step of ['test', 'build', 'smoke'])
  test('no record after failed ' + step, async t => {
    const f = await setup(t, { [step]: node('process.exit(7)', '{out}') });
    await assert.rejects(f.capture(), /failed/);
    await assert.rejects(access(f.path('dist/evidence.json')), { code: 'ENOENT' });
  });
test('snapshot rejects source mutation during tests', async t => {
  const f = await setup(t, { test: node("require('node:fs').writeFileSync('src/page','different')") });
  await assert.rejects(f.capture(), /changed/);
});
test('smoke check cannot repair the tested artifact in place', async t => {
  const f = await setup(t, {
    smoke: node("require('node:fs').writeFileSync(process.argv[1]+'/index.html','different')", '{out}'),
  });
  await assert.rejects(f.capture(), /changed/);
});
test('refuse preexisting build directories and overlapping inputs', async t => {
  const f = await setup(t);
  await assert.rejects(record(f.recipe, f.path('src/out')), /outside/);
  await mkdir(f.dest);
  await assert.rejects(f.capture(), { code: 'EEXIST' });
});
test('reject output through an alias of a declared input before creating it', async t => {
  const f = await setup(t);
  await symlink(f.path('src'), f.path('alias'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(record(f.recipe, f.path('alias/out')), /outside/);
  assert.equal(existsSync(f.path('src/out')), false);
});
test('CLI JSON is clean and exit codes separate all four outcomes', async t => {
  const f = await setup(t);
  const { evidence, pin, exit } = f.invoke('record', f.dest);
  assert.equal(exit, 0);
  const args = ['check', f.candidate, '--evidence', evidence];
  assert.equal(f.invoke(...args).exit, 3);
  assert.equal(f.invoke(...args, '--pin', pin).exit, 0);
  assert.equal(f.invoke(...args, '--pin', pin, '--policy', 'typo').exit, 2);
  await f.zip({ 'other.txt': 'added' });
  assert.equal(f.invoke(...args, '--pin', pin).exit, 1);
  assert.equal(f.invoke('rebuild', f.candidate).exit, 1);
});
test('rebuild refuses to overwrite a stale candidate and then approve it', async t => {
  const f = await setup(t, {
    build: node(
      "const fs=require('node:fs');fs.copyFileSync('src/page','index.html');fs.copyFileSync('src/page',process.argv[1]+'/index.html')",
      '{out}',
    ),
  });
  await writeFile(f.path('index.html'), 'stale');
  const result = f.invoke('rebuild', 'index.html');
  assert.equal(result.exit, 2);
  assert.match(result.message, /Candidate changed/);
});

test('an undeclared build script cannot silently change', async t => {
  const f = await setup(t, { test: ['node', '--test', 'test.js'] });
  await assert.rejects(f.capture(), /script in recipe inputs/);
});

test('a comma-separated step name is not a chain of passing checks', async t => {
  const ref = await (await setup(t)).capture();
  const v = JSON.parse(await readFile(ref.evidence));
  v.runs = [{ ...v.runs[0], step: 'source,build' }, v.runs[2]];
  await writeFile(ref.evidence, JSON.stringify(v));
  await assert.rejects(check({ ...ref, pin: await hashFile(ref.evidence) }), /Malformed evidence/);
});

test('unknown policy stops a rebuild before any recipe runs', async t => {
  const f = await setup(t, { test: node("require('node:fs').writeFileSync('ran','1')") });
  assert.equal(f.invoke('rebuild', f.candidate, '--policy', 'unknown').exit, 2);
  await assert.rejects(access(f.path('ran')), { code: 'ENOENT' });
});

test('a file declared as a build input is read as raw bytes, even when named .zip', async t => {
  const f = await setup(t, { inputs: ['src/page', 'opaque.zip'] });
  await writeFile(f.path('opaque.zip'), 'input');
  const ref = await f.capture();
  assert.equal((await check(ref)).verdict, 'PASS');
  await writeFile(f.path('opaque.zip'), 'update');
  assert.deepEqual((await check(ref)).reasons, ['INPUTS_CHANGED']);
});
