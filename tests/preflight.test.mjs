import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync, strToU8 } from 'fflate';
import { create } from 'tar';

const connect = fileURLToPath(new URL('../scripts/connect.mjs', import.meta.url));
const checker = '.github/actions/proofship/dist/proofship.cjs';
const archive = 'release 包.zip';
const bytes = zipSync({ 'index.html': strToU8('home'), 'lib/a.js': strToU8('a') });
const sha = createHash('sha256').update(bytes).digest('hex');

async function project(t) {
  const dir = await mkdtemp(join(tmpdir(), 'proofship kit '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  function run(args, env = {}) {
    const r = spawnSync(process.execPath, args, { cwd: dir, env: { ...process.env, ...env }, encoding: 'utf8' });
    assert.ifError(r.error);
    return r;
  }
  return { dir, run, install: () => run([connect, dir]) };
}

test('connect installs both skills and the local action once, without enabling a workflow', async t => {
  const { dir, install } = await project(t);
  assert.equal(install().status, 0);
  assert.match(install().stdout, /added 0 .* unchanged 12/);
  assert.deepEqual(await readdir(join(dir, '.github')), ['actions']);
  for (const path of ['.agents/skills/proofship', '.claude/skills/proofship'])
    assert.match(await readFile(join(dir, path, 'SKILL.md'), 'utf8'), /name: proofship/);
});

test('a conflicting skill or directory link stops installation before any planned writes', async t => {
  const { dir, install } = await project(t);
  const skill = join(dir, '.claude/skills/proofship');
  await mkdir(skill, { recursive: true });
  await writeFile(join(skill, 'SKILL.md'), 'local');
  assert.equal(install().status, 1);
  assert.equal(await readFile(join(skill, 'SKILL.md'), 'utf8'), 'local');
  assert.deepEqual(await readdir(dir), ['.claude']);
  await symlink(skill, join(dir, '.github'), 'junction');
  assert.match(install().stderr, /Expected a directory/);
  assert.deepEqual(await readdir(skill), ['SKILL.md']);
});

test('the installed skill command checks the archive and rejects ambiguous pins', async t => {
  const { dir, run, install } = await project(t);
  assert.equal(install().status, 0);
  await writeFile(join(dir, archive), bytes);
  for (const [args, code, verdict] of [
    [[], 3, 'UNVERIFIED'],
    [['--require', 'Index.html'], 1, 'MISSING'],
    [['--require', 'index.html', '--sha256', sha], 0, 'PRESENT'],
    [['--require', 'index.html', '--sha256', '0'.repeat(64)], 1, 'MISMATCH'],
    [['--sha256', sha, '--sha256', sha], 2, 'ERROR'],
    [['--sha256', ''], 2, 'ERROR'],
  ]) {
    const result = run([checker, 'inspect', archive, ...args], { GITHUB_ACTIONS: 'true' });
    assert.equal(result.status, code, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.schema, 'proofship.preflight.v1');
    assert.equal(report.verdict, verdict);
    if (code !== 2) assert.equal(report.sha256, sha);
  }
});

test('the action emits four outputs and stops on missing, unverifiable or changed input', async t => {
  const { dir, run, install } = await project(t);
  assert.equal(install().status, 0);
  await writeFile(join(dir, archive), bytes);
  const file = join(dir, 'github-output');
  const required = 'index.html\r\nlib/a.js\r\n';
  for (const [paths, expected, code, verdict] of [
    [required, 'unpinned', 0, 'PRESENT'],
    [required, sha, 0, 'PRESENT'],
    [required, '0'.repeat(64), 1, 'MISMATCH'],
    [required, '', 2, 'ERROR'],
    ['', sha, 3, 'UNVERIFIED'],
    ['##[warning]absent', sha, 1, 'MISSING'],
  ]) {
    await writeFile(file, '');
    const r = run([checker], {
      GITHUB_ACTIONS: 'true', GITHUB_OUTPUT: file, INPUT_ARCHIVE: archive,
      INPUT_REQUIRED: paths, 'INPUT_EXPECTED-SHA256': expected,
    });
    assert.equal(r.status, code, r.stdout);
    assert.doesNotMatch(r.stdout, /##\[|::/);
    assert.deepEqual((await readFile(file, 'utf8')).trim().split('\n'), [
      'verdict=' + verdict, 'sha256=' + (code === 2 ? '' : sha),
      'missing-count=' + Number(verdict === 'MISSING'), 'skipped-count=0',
    ]);
  }
});

test('a present npm entry cannot hide a skipped wildcard export', async t => {
  const { dir, run, install } = await project(t);
  assert.equal(install().status, 0);
  const manifest = { name: 'fixture', version: '1.0.0', main: 'lib.js', exports: { './*': './*.js' } };
  await mkdir(join(dir, 'package'));
  await writeFile(join(dir, 'package/package.json'), JSON.stringify(manifest));
  await writeFile(join(dir, 'package/lib.js'), 'throw Error("must never execute")');
  await create({ cwd: dir, file: join(dir, 'fixture.tgz'), gzip: true }, ['package']);
  const file = join(dir, 'github-output');
  const r = run([checker], { GITHUB_ACTIONS: 'true', GITHUB_OUTPUT: file, INPUT_ARCHIVE: 'fixture.tgz' });
  assert.equal(r.status, 3, r.stdout);
  assert.match(await readFile(file, 'utf8'), /verdict=UNVERIFIED\nsha256=[a-f0-9]{64}\nmissing-count=0\nskipped-count=1/);
});
