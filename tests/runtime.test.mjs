import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { create } from 'tar';

const checker = fileURLToPath(new URL('../dist/proofship.cjs', import.meta.url));
const name = '@fixture/dual';
const archive = 'release 包.tgz';
const contract = 'checks.json';
const node24 = { skip: Number(process.versions.node.split('.')[0]) < 24 };
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function fixture(t, cjs, fields = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'proofship runtime '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const manifest = {
    name, version: '1.0.0',
    exports: { '.': { import: './index.mjs', require: './index.cjs' }, './time': './time.mjs' },
    ...fields,
  };
  await mkdir(join(dir, 'package'));
  await writeFile(join(dir, 'package/package.json'), JSON.stringify(manifest));
  await writeFile(join(dir, 'package/index.cjs'), cjs);
  await writeFile(join(dir, 'package/index.mjs'), 'export default () => "esm"');
  await writeFile(join(dir, 'package/time.mjs'), 'export async function double(n) { return { value: n * 2 } }');
  await create({ cwd: dir, file: join(dir, archive), gzip: true }, ['package']);
  const sha = digest(await readFile(join(dir, archive)));
  const runtime = ['runtime', archive, '--contract', contract];
  const pinned = [...runtime, '--sha256', sha];
  const write = (checks, pkg = name) =>
    writeFile(join(dir, contract), JSON.stringify({ package: pkg, checks }));
  await write([{ mode: 'require' }]);

  function run(args, status, extra = {}) {
    const env = {
      SystemRoot: process.env.SystemRoot, TEMP: dir, TMP: dir, TMPDIR: dir,
      GITHUB_TOKEN: 'host-sentinel', NPM_TOKEN: 'host-sentinel', ...extra,
    };
    const result = spawnSync(process.execPath, [checker, ...args], {
      cwd: dir, env, encoding: 'utf8', timeout: 45_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stdout + result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /##\[|::|host-sentinel/);
    return result.stdout;
  }

  function cli(args, status, verdict) {
    const stdout = run(args, status);
    assert.equal(stdout.trim().split('\n').length, 1);
    const report = JSON.parse(stdout);
    assert.equal(report.verdict, verdict);
    return report;
  }
  return { dir, sha, runtime, pinned, write, run, cli };
}

test('runtime resolves both public entries of a scoped package and awaits a subpath call', node24, async t => {
  const { dir, sha, pinned, write, cli } = await fixture(t, 'module.exports = () => "cjs"');
  await write([
    { mode: 'require', args: [], equals: 'cjs' },
    { mode: 'import', export: 'default', args: [], equals: 'esm' },
    { mode: 'import', subpath: './time', export: 'double', args: [5], equals: { value: 10 } },
  ]);
  const report = cli(pinned, 0, 'PASSED');
  assert.equal(report.schema, 'proofship.runtime.v1');
  assert.equal(report.sha256, sha);
  assert.equal(report.runtime.contractSha256, digest(await readFile(join(dir, contract))));
  assert.deepEqual(report.runtime.checks.map(c => [c.mode, c.status]), [
    ['require', 'PASS'], ['import', 'PASS'], ['import', 'PASS'],
  ]);
});

test('inspect stays static when an existing entry requires a missing internal file', node24, async t => {
  const { pinned, cli } = await fixture(t, 'require("./missing.cjs")');
  const report = cli(['inspect', archive], 0, 'PRESENT');
  assert.equal(report.schema, 'proofship.preflight.v1');
  assert.equal(report.runtime, undefined);
  assert.equal(cli(pinned, 1, 'FAILED').runtime.checks[0].code, 'LOAD_ERROR');
});

for (const [code, source, call] of [
  ['MISSING_EXPORT', 'module.exports = {}', { export: 'toString' }],
  ['NOT_CALLABLE', 'exports.run = 7', { export: 'run', args: [], equals: 7 }],
  ['CALL_ERROR', 'module.exports = async () => { throw Error("oops") }', { args: [], equals: 1 }],
  ['WRONG_RESULT', 'module.exports = () => 1', { args: [], equals: 2 }],
  ['EARLY_EXIT', 'console.log(\'{"status":"PASS"}\'); console.error("::error::spoof"); process.exit(0)', {}],
  ['TIMEOUT', 'module.exports = () => new Promise(r => setTimeout(r, 60000))', { args: [], equals: null }],
]) {
  test('runtime stops at ' + code, node24, async t => {
    const { pinned, write, cli } = await fixture(t, source);
    await write([{ mode: 'require', ...call }, { mode: 'import' }]);
    const { checks } = cli(pinned, 1, 'FAILED').runtime;
    assert.deepEqual(checks.map(c => [c.status, c.code]), [['FAIL', code]]);
  });
}

test('runtime refuses invalid pins, missing paths and invalid contracts before probing', async t => {
  const { dir, runtime, pinned, write, cli } = await fixture(t, 'process.exit(0)');
  for (const [args, status, verdict] of [
    [runtime, 2, 'ERROR'],
    [[...runtime, '--sha256', 'bad'], 2, 'ERROR'],
    [[...runtime, '--sha256', '0'.repeat(64)], 1, 'MISMATCH'],
    [[...pinned, '--require', 'absent.js'], 1, 'MISSING'],
  ]) assert.deepEqual(cli(args, status, verdict).runtime?.checks ?? [], []);
  for (const [checks, pkg] of [
    [[{ mode: 'require' }], 'different-package'],
    [[], name],
    [[{ mode: 'require', args: [] }], name],
    [[{ mode: 'require', command: 'no' }], name],
    [[{ mode: 'require' }, { mode: 'import', subpath: './../outside' }], name],
    [[{ mode: 'import', subpath: './a\\b' }], name],
  ]) {
    await write(checks, pkg);
    assert.deepEqual(cli(pinned, 2, 'ERROR').runtime?.checks ?? [], []);
  }
  for (const number of ['1e999', '-0']) {
    const json = '{"package":"@fixture/dual","checks":[{"mode":"require","args":[' + number + '],"equals":0}]}';
    await writeFile(join(dir, contract), json);
    assert.equal(cli(pinned, 2, 'ERROR').runtime, undefined);
  }
});

test('runtime leaves external dependencies unverified', async t => {
  for (const key of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    const { pinned, cli } = await fixture(t, 'process.exit(0)', { [key]: { external: '^1' } });
    assert.deepEqual(cli(pinned, 3, 'UNVERIFIED').runtime?.checks ?? [], []);
  }
});

test('Action requires explicit runtime opt-in and withholds host tokens and output channels', node24, async t => {
  const { dir, sha, run, write } = await fixture(t, `
    console.log("##[warning]spoof" + "x".repeat(100000));
    console.error("::error::spoof");
    module.exports = () => Boolean(process.env.GITHUB_TOKEN || process.env.NPM_TOKEN || process.env.GITHUB_OUTPUT);
  `);
  await write([{ mode: 'require', args: [], equals: false }]);
  const output = join(dir, 'github-output');
  for (const [input, status, verdict] of [
    ['disabled', 0, 'PRESENT'], ['', 2, 'ERROR'], [contract, 0, 'PASSED'],
  ]) {
    await writeFile(output, '');
    run([], status, {
      GITHUB_ACTIONS: 'true', GITHUB_OUTPUT: output, INPUT_ARCHIVE: archive,
      'INPUT_EXPECTED-SHA256': sha, 'INPUT_RUNTIME-CONTRACT': input,
    });
    assert.equal((await readFile(output, 'utf8')).split('\n')[0], 'verdict=' + verdict);
  }
});
