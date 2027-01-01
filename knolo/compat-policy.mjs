import assert from 'node:assert/strict';
import { COMPAT_PIN } from './compat-pin.mjs';
import { replayPolicy } from './replay.mjs';

export async function loadCompatPolicy(profile, dir) {
  assert(profile === 'compat', 'Unknown ProofShip compatibility policy profile');
  assert(typeof dir === 'string' && dir.trim(), 'Compatibility policy requires an evidence directory');
  const { rule, ...proof } = replayPolicy(profile, dir, COMPAT_PIN, 'compat-rules');
  const { schema, ruleText, ...policy } = rule;
  assert(schema === 'proofship-compat-v1' && typeof ruleText === 'string' && ruleText.trim(),
    'Malformed compatibility rule');
  assert.deepEqual(policy, {
    profile, subject: '@knolo/core', operation: 'verifyCortexAnswer', writer: '6.2.6',
    runs: 2, acceptOriginal: true, rejectOtherQuestion: true,
  }, 'Unexpected compatibility rule');
  return { ...policy, ...proof, ruleText };
}
