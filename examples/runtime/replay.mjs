import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const [dir, consent] = process.argv.slice(2);
if (!dir || consent !== '--run-reviewed') throw Error('Supply a directory of trusted archives and --run-reviewed.');
const cli = fileURLToPath(new URL('../../dist/proofship.cjs', import.meta.url));
const cases = JSON.parse(await readFile(new URL('cases.json', import.meta.url)));
const reports = [];
for (const c of cases) {
  const archive = join(dir, basename(c.url));
  const contract = fileURLToPath(new URL(c.contract, import.meta.url));
  function check(args, status) {
    const child = spawnSync(process.execPath, [cli, ...args, '--sha256', c.sha256], {
      encoding: 'utf8', windowsHide: true, timeout: 45000,
    });
    assert.ifError(child.error);
    assert.equal(child.status, status, child.stdout + child.stderr);
    const result = JSON.parse(child.stdout);
    assert.equal(result.sha256, c.sha256);
    return result;
  }
  const files = check(['inspect', archive], 0);
  assert.equal(files.verdict, 'PRESENT');
  const report = check(['runtime', archive, '--contract', contract], c.verdict === 'PASSED' ? 0 : 1);
  assert.equal(report.schema, 'proofship.runtime.v1');
  assert.equal(report.verdict, c.verdict);
  const [observed] = report.runtime.checks;
  assert.equal(observed.code, c.code);
  if (c.code === 'WRONG_RESULT') assert.deepEqual(observed.actual, c.actual);
  if (c.code === 'LOAD_ERROR') assert.match(observed.message, /ERR_MODULE_NOT_FOUND|ERR_UNSUPPORTED_DIR_IMPORT/);
  reports.push({ file: basename(archive), static: files.verdict, ...report });
}
console.log(JSON.stringify(reports, null, 2));
