// Only navigate to our own generated fixture files. Never execute candidate archives.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { snapshot } from '../src/payload.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = execFileSync(process.execPath, ['scripts/demo.mjs', '--knolo', '--keep'], {
  cwd: project,
  encoding: 'utf8',
  env: { ...process.env, NODE_TEST_REPORTER: 'spec' },
});
const folder = output.match(/^Demo files: (.+)$/m)[1].trim();
const data = JSON.parse(await readFile(join(folder, 'cases.json'), 'utf8'));
const tests = execFileSync(
  process.execPath,
  ['--test', '--test-reporter=tap', 'examples/cuefit/src/test.mjs'],
  {
    cwd: project,
    encoding: 'utf8',
  },
);
data.sourceTests = Number(tests.match(/^# pass (\d+)/m)[1]);
assert.equal(data.sourceTests, 12);
data.atMs = 45000;
data.expectedMs = 46090;
const browser = await chromium.launch({
  headless: true,
  channel: process.env.PROOFSHIP_BROWSER || 'chrome',
});
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const c of data.cases) {
    const dir = join(
      folder,
      c.id === 'stale' ? 'old' : c.id === 'untested' ? 'limited/payload' : 'reference/payload',
    );
    assert.equal((await snapshot(dir)).sha256, c.actualPayloadSha256);
    await page.goto(pathToFileURL(join(dir, 'index.html')).href);
    assert.equal(Number(await page.locator('#time').inputValue()), data.atMs);
    c.observedMs = Number(await page.locator('#result').getAttribute('data-ms'));
    assert.equal(c.observedMs, c.id === 'stale' ? 45640 : data.expectedMs);
    console.log(c.file, c.results.release.verdict, c.observedMs + ' ms');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
const destination = join(project, 'showcase/data.json');
if (process.argv.includes('--verify')) {
  assert.deepEqual(data, JSON.parse(await readFile(destination, 'utf8')));
  console.log('Fresh decisions and browser measurements match the stored report.');
} else {
  await writeFile(destination, JSON.stringify(data, null, 2) + '\n');
}
