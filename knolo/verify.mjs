import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isolated, root } from './local.mjs';
import { loadPolicy } from './index.mjs';
import { loadRuntimePolicy } from './runtime-policy.mjs';
import { loadCompatPolicy } from './compat-policy.mjs';

const releasePack = { profiles: ['preview', 'release'], source: 'rules', load: loadPolicy };
export const runtimePack = { profiles: ['smoke', 'publish'], source: 'runtime-rules', load: loadRuntimePolicy };
export const compatPack = { profiles: ['compat'], source: 'compat-rules', load: loadCompatPolicy };

export function packArgs(args) {
  if (args[0] === '--compat') return { pack: compatPack, path: args[1], proof: 'compat-proof' };
  if (args[0] === '--runtime') return { pack: runtimePack, path: args[1], proof: 'runtime-proof' };
  return { pack: releasePack, path: args[0], proof: 'proof' };
}

export async function verifyProof(dir, pack = releasePack) {
  return isolated(async ({ run }) => {
    const results = {};
    for (const profile of pack.profiles) {
      const policy = await pack.load(profile, dir);
      const command = action => JSON.parse(run('cli', 'receipt', action,
        join(dir, profile + '.json'), '--pack', join(dir, 'rules.v5')));
      const verify = command('verify');
      const cite = command('cite');
      assert.equal(verify.ok, true);
      assert.equal(verify.receiptId, policy.receiptId);
      assert.equal(cite.pack.byteSha256, policy.sha256);
      assert.equal(cite.pack.stateRoot, policy.stateRoot);
      results[profile] = { policy, verify, cite };
    }
    return results;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pack, path, proof } = packArgs(process.argv.slice(2));
  const dir = resolve(path || join(root, proof));
  console.log(JSON.stringify(await verifyProof(dir, pack), null, 2));
}
