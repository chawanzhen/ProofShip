import assert from 'node:assert/strict';
import { replayPolicy } from './replay.mjs';

// The evidence directory cannot supply its own trust anchor.
const PIN = {
  sha256: '3dd216c939132bdeee4878874ab6a6e2c0bd3d44e0a2c6d2b8117658d41a18fc',
  stateRoot: 'sha256-94fc008e399ce325ce68777acb99442da15b675002ca22560ce04c0a75759c01',
};

export async function loadRuntimePolicy(profile, dir) {
  assert(['smoke', 'publish'].includes(profile), 'Unknown ProofShip runtime policy profile');
  assert(typeof dir === 'string' && dir.trim(), 'Runtime policy requires an evidence directory');
  const { rule, ...proof } = replayPolicy(profile, dir, PIN, 'runtime-rules');
  const { ruleText, minCalls, minExpected, runs, perEntry, required } = rule;
  assert.deepEqual(rule, { schema: 'proofship-runtime-policy-v2', profile, ruleText, minCalls, minExpected, runs, perEntry, required },
    'Unexpected runtime rule');
  assert(typeof ruleText === 'string' && ruleText.trim()
    && Number.isSafeInteger(minCalls) && minCalls > 0
    && Number.isSafeInteger(minExpected) && minExpected >= 0
    && [1, 2].includes(runs), 'Malformed runtime rule');
  assert(typeof perEntry === 'boolean' && Array.isArray(required), 'Missing behavior rules');
  const ids = new Set();
  for (const { id, package: name, check } of required) {
    assert(typeof id === 'string' && id && !ids.has(id) && typeof name === 'string' && name &&
      ['require', 'import'].includes(check.mode) && Array.isArray(check.args) &&
      !Object.hasOwn(check, 'source') && Object.hasOwn(check, 'equals'), 'Malformed behavior rule');
    ids.add(id);
  }
  return { profile, ...proof, ruleText, minCalls, minExpected, runs, perEntry, required };
}
