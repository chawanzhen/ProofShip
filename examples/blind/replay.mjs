import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [mode, input, output] = process.argv.slice(2);
if (!['generate', 'run-reviewed'].includes(mode) || !input || !output)
  throw Error('Use generate or run-reviewed, then the archive directory and the result directory.');
const cli = fileURLToPath(new URL('../../dist/proofship.cjs', import.meta.url));
const pins = JSON.parse(await readFile(new URL('pins.json', import.meta.url)));
const stage = join(output, mode);
await mkdir(output, { recursive: true });
await mkdir(stage);

async function verified(pin) {
  const file = join(input, basename(pin.url));
  const sha = createHash('sha256').update(await readFile(file)).digest('hex');
  if (sha !== pin.sha256) throw Error('Unexpected digest for ' + file);
  return file;
}

for (const { name, baseline, candidate } of pins) {
  const old = await verified(baseline);
  const suite = join(output, 'generate', name + '.json');
  const args = mode === 'generate'
    ? ['generate', old, '--out', suite]
    : ['diff', old, await verified(candidate), '--suite', suite,
      '--baseline-sha256', baseline.sha256, '--sha256', candidate.sha256];
  const child = spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8', windowsHide: true, timeout: 90000, maxBuffer: 12 * 1024 ** 2,
  });
  if (child.error) throw child.error;
  const result = JSON.parse(child.stdout);
  if (mode === 'generate') {
    if (child.status !== 0 || result.baselineSha256 !== baseline.sha256) throw Error(child.stdout);
    const calls = result.checks.filter(row => row.args);
    const documented = calls.filter(row => !row.inverse && 'equals' in row);
    console.log(name, result.checks.length, 'checks', calls.length, 'calls', documented.length, 'documented results');
  } else {
    if (result.schema !== 'proofship.diff.v1' ||
        child.status !== { UNCHANGED: 0, REVIEW: 1, FAILED: 1, UNVERIFIED: 3 }[result.verdict])
      throw Error(name + ': ' + child.stdout);
    const file = join(stage, name + '.json');
    await writeFile(file, JSON.stringify({ exit: child.status, ...result }, null, 2) + '\n', { flag: 'wx' });
    console.log(name, result.verdict, JSON.stringify(result.counts), result.message ?? '');
  }
}
