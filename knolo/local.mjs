import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('.', import.meta.url));
export const read = file => JSON.parse(readFileSync(file, 'utf8'));
export const save = (file, value) =>
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

export async function isolated(fn) {
  const home = mkdtempSync(join(tmpdir(), 'proofship-knolo-'));
  const env = { HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home };
  for (const key of ['PATH', 'SystemRoot', 'WINDIR', 'PATHEXT', 'COMSPEC', 'LANG']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const options = { env, cwd: home, windowsHide: true };
  function run(tool, ...args) {
    const script = tool === 'cli' ? 'knolo.mjs' : 'knolo-box.mjs';
    const bin = join(root, 'node_modules', '@knolo', tool, 'bin', script);
    return execFileSync(process.execPath, [bin, ...args], {
      ...options, encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'],
    });
  }
  try {
    return await fn({ home, options, run });
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}
