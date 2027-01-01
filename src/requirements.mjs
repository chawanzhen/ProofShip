import { isDeepStrictEqual as equal } from 'node:util';
import { fingerprint } from './learn.mjs';

export function entryKey(row) {
  const key = row.export === undefined ? '<module>' :
    row.export.replaceAll('%', '%25').replaceAll('<', '%3C');
  return row.mode + ':' + key;
}

// One literal example can anchor a compatibility check only for a simple scalar API.
// Different arguments with the same constant output are insufficient evidence.
function corroborated(claim, matching) {
  const direct = c => !c.receiver && !c.setup && !c.aliases && !c.project && c.args.length === 1;
  if (!direct(claim) || !/^README:L\d+$/.test(claim.source) ||
      !['number', 'string'].includes(typeof claim.args[0]) ||
      !['number', 'string', 'boolean'].includes(typeof claim.equals)) return false;
  const rows = matching.filter(c => direct(c) && c.source === 'observed:explore:feedback' &&
    c.returns && (!claim.returns || c.returns === claim.returns) &&
    typeof c.args[0] === typeof claim.args[0] && c.args[0] !== claim.args[0] &&
    typeof c.equals === typeof claim.equals);
  return new Set(rows.map(c => c.args[0])).size >= 12 && new Set(rows.map(c => c.equals)).size >= 2;
}

export function evidenceGaps(checks, entries, schema) {
  const exact = checks.filter(c => c.args && Object.hasOwn(c, 'equals') && !c.inverse);
  const gaps = [];
  const adaptive = schema === 'proofship.suite.v4';
  if (adaptive && entries.length > 80) gaps.push('partial:surface');
  for (const id of new Set([...entries, ...checks.filter(c => c.args || c.callable).map(entryKey)])) {
    const matching = exact.filter(c => entryKey(c) === id);
    const claims = matching.filter(c => !c.source.startsWith('observed:'));
    if (!claims.length) gaps.push('independent:' + id);
    // Multiple synthesized values from the same prose are a single hypothesis.
    // Require a separate contract example before it can authorize publishing.
    else if (adaptive && claims.every(c => /^(usage:runner:|oracle:(?:math|text):)/.test(c.source)))
      gaps.push('corroboration:' + id);
    else if (claims.some(c => c.args.length) && claims.every(c => equal(c.args, claims[0].args)) &&
        !(adaptive && claims.some(c => corroborated(c, matching))))
      gaps.push('diversity:' + id);
  }
  return gaps;
}

export function autoGaps(checks, required = [], schema) {
  if (!required.length && schema !== 'proofship.suite.v4') return [];
  const present = new Set(checks.filter(c => Object.hasOwn(c, 'equals')).map(c => fingerprint(c, schema)));
  const gaps = required.filter(id => !present.has(id)).map(id => 'auto:' + id);
  if (schema === 'proofship.suite.v4')
    for (const id of present) if (!required.includes(id)) gaps.push('unsealed:' + id);
  return gaps;
}

export function missingRequirements(name, checks, policy) {
  const missing = new Set();
  const rows = checks.map(({ source, ...row }) => row);
  for (const { id, package: target, check } of policy.required) {
    if (target === name && !rows.some(row => equal(row, check))) missing.add(id);
  }
  if (policy.perEntry) {
    const exact = rows.filter(row => Object.hasOwn(row, 'equals'));
    for (const { mode, export: key, args } of rows) {
      if (args && !exact.some(row => row.mode === mode && row.export === key))
        missing.add('entry:' + entryKey({ mode, export: key }));
    }
  }
  return [...missing].sort();
}
