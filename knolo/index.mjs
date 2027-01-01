import assert from 'node:assert/strict';
import { join } from 'node:path';
import { root } from './local.mjs';
import { replayPolicy } from './replay.mjs';

// Keep the trust anchor outside the replaceable evidence directory.
const PIN = {
  sha256: '27418b1155ebe9a37f8fb1d683cbb6c27bafe427ab2b90b07084c432b7bb96f3',
  stateRoot: 'sha256-771e35d7ecf76ee9323c91432968c29a61789ab05c4f71dc060a82cbcb0ec34f',
};

export async function loadPolicy(profile, dir = join(root, 'proof')) {
  assert(['preview', 'release'].includes(profile), 'Unknown ProofShip policy profile');
  const { rule, ...proof } = replayPolicy(profile, dir, PIN, 'rules');
  assert(rule.schema === 'proofship-policy-v1' && rule.profile === profile
    && typeof rule.ruleText === 'string' && rule.ruleText.trim()
    && Array.isArray(rule.required) && rule.required.length > 0
    && new Set(rule.required).size === rule.required.length
    && rule.required.every(key => key === 'source' || key === 'artifact'),
    'Malformed release rule');
  return { profile, required: rule.required, ...proof, ruleText: rule.ruleText };
}
