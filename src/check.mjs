import { snapshot } from './payload.mjs';
import { recipeAt, inputsFor, evidenceAt } from './witness.mjs';

export async function policyFor(profile = 'local') {
  if (profile === 'local') return { profile, required: ['source', 'artifact'] };
  if (!['preview', 'release'].includes(profile)) throw Error('Unknown policy: ' + profile);
  try {
    const { loadPolicy } = await import('../knolo/index.mjs');
    const policy = await loadPolicy(profile);
    if (
      policy.profile !== profile ||
      !Array.isArray(policy.required) ||
      !policy.required.includes('source') ||
      policy.required.some(k => !['source', 'artifact'].includes(k))
    )
      throw Error('Unsupported policy response');
    return policy;
  } catch (err) {
    throw Error('Knolo policy unavailable. No fallback. Check knolo/README.md. ' + err.message);
  }
}

export function diff(expected, actual) {
  const before = new Map(expected.map(f => [f.path, f]));
  const after = new Map(actual.map(f => [f.path, f]));
  const delta = [];
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(path),
      b = after.get(path);
    if (a?.sha256 !== b?.sha256 || a?.size !== b?.size)
      delta.push({
        path,
        type: !a ? 'added' : !b ? 'missing' : 'changed',
        expected: a?.sha256 ?? null,
        actual: b?.sha256 ?? null,
      });
  }
  return delta;
}

export const guidance = {
  NO_PIN: 'Obtain the expected evidence SHA-256 from the trusted build, or rebuild locally.',
  PIN_MISMATCH: 'Recover the original record from the trusted build. Do not repin the supplied record.',
  RECIPE_CHANGED: 'Review the changed recipe, then record the intended build again.',
  INPUTS_CHANGED: 'Restore the tested inputs or rebuild and repeat the checks.',
  PAYLOAD_CHANGED: 'Repackage the tested payload, then compare again. Inspect the changed paths first.',
  ARTIFACT_MISSING: 'Add a smoke command that exercises {out}, then record again.',
};

// No recipe commands, candidate code, or command strings from evidence are run here.
export async function check({ recipe, evidence, candidate, pin, policy = 'local', beforeBuild }) {
  const selected = await policyFor(policy);
  const config = await recipeAt(recipe);
  const { body, pin: observedPin } = await evidenceAt(evidence);
  const inputs = await inputsFor(config);
  const payload = await snapshot(candidate);
  if (beforeBuild && (beforeBuild.sha256 !== payload.sha256 || beforeBuild.kind !== payload.kind))
    throw Error('Candidate changed during rebuild. Use a separate copy outside the build tree.');
  const changes = diff(body.payload.files, payload.files);
  const inputChanges = diff(body.inputs.files, inputs.files);
  const reasons = [];
  if (!pin) reasons.push('NO_PIN');
  else if (observedPin !== pin) reasons.push('PIN_MISMATCH');
  if (config.sha256 !== body.recipeSha256) reasons.push('RECIPE_CHANGED');
  if (inputs.sha256 !== body.inputs.sha256) reasons.push('INPUTS_CHANGED');
  if (body.payload.sha256 !== payload.sha256) reasons.push('PAYLOAD_CHANGED');
  const checks = {
    source: 'PASS',
    artifact: body.runs.some(r => r.step === 'artifact') ? 'PASS' : 'MISSING',
  };
  if (config.sha256 === body.recipeSha256 && Boolean(config.smoke) !== (checks.artifact === 'PASS'))
    throw Error('Evidence steps do not match the declared recipe.');
  if (selected.required.includes('artifact') && checks.artifact === 'MISSING')
    reasons.push('ARTIFACT_MISSING');
  const verdict = !reasons.length
    ? 'PASS'
    : pin === observedPin && reasons.some(r => r.endsWith('_CHANGED'))
      ? 'MISMATCH'
      : 'UNVERIFIED';
  return {
    schema: 'proofship.verdict.v1',
    verdict,
    reasons,
    actions: reasons.map(r => guidance[r]),
    policy: selected,
    checks,
    pin: observedPin,
    pinMatched: pin === observedPin,
    sourceSha256: inputs.sha256,
    expectedSourceSha256: body.inputs.sha256,
    expectedPayloadSha256: body.payload.sha256,
    actualPayloadSha256: payload.sha256,
    kind: payload.kind,
    fileCount: payload.files.length,
    inputChanges,
    changes,
  };
}
