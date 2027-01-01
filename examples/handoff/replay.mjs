import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [mode, input, output, consent, ...extra] = process.argv.slice(2);
if (!['send', 'review'].includes(mode) || !input || !output || consent !== '--run-reviewed' || extra.length)
  throw Error('Use node examples/handoff/replay.mjs send|review INPUT OUTPUT --run-reviewed');
if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Use Node 24 or later.');

const here = fileURLToPath(new URL('.', import.meta.url));
const cli = join(here, '../../dist/proofship.cjs');
const proof = join(here, '../../knolo/runtime-proof');
const pins = JSON.parse(readFileSync(join(here, 'pins.json'), 'utf8'));
const review = mode === 'review';
const packetPins = review && JSON.parse(readFileSync(join(input, 'packet-pins.json'), 'utf8'));
const summary = join(output, mode + '.json');
const expected = {
  original: { exit: 1, verdict: 'FAILED', cleared: false },
  repaired: { exit: 0, verdict: review ? 'PASSED' : 'HANDOFF', cleared: review },
};

const jobs = [];
for (const name of ['strip-comments', 'strip-indent']) {
  const pin = pins[name];
  const suite = join(here, 'suites', name + '.json');
  for (const variant of Object.keys(expected)) {
    const filename = name + '-' + variant + '.json';
    if (review) assert.match(packetPins[filename], /^[0-9a-f]{64}$/, 'Missing or invalid approval for ' + filename);
    const archive = join(input, variant, name + '.tgz');
    const sha256 = pin[variant + 'Sha256'];
    const packet = join(output, filename);
    const args = [review ? 'review' : 'handoff', archive, '--sha256', sha256,
      '--suite', suite, '--suite-sha256', pin.suiteSha256, '--proof', proof, '--policy', 'publish',
      ...(review ? ['--packet', packet, '--pin', packetPins[filename]] : ['--out', packet])];
    jobs.push({ args, filename, packet, pin, sha256, variant });
  }
}

if (!review) mkdirSync(output);
if (existsSync(summary)) throw Error('Refusing to overwrite ' + summary);
const reports = {};
for (const { args, filename, packet, pin, sha256, variant } of jobs) {
  const child = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
  if (child.error) throw child.error;
  assert.equal(child.status, expected[variant].exit, filename + ' ' + child.stdout + child.stderr);
  const report = JSON.parse(child.stdout);
  assert.equal(report.verdict, expected[variant].verdict, filename + ' ' + child.stdout);
  assert.equal(report.cleared, expected[variant].cleared, filename);
  assert.equal(report.candidateSha256, sha256);
  assert.equal(report.baselineSha256, pin.baselineSha256);
  assert.equal(report.suiteSha256, pin.suiteSha256);
  assert.equal(report.packetSha256, review ? packetPins[filename] : createHash('sha256').update(readFileSync(packet)).digest('hex'));
  reports[filename] = { exit: child.status, ...report };
  console.log(filename, report.verdict, 'cleared=' + report.cleared, report.packetSha256);
}
writeFileSync(summary, JSON.stringify(reports, null, 2) + '\n', { flag: 'wx' });
