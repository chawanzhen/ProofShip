import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const keys = Object.keys(value).filter(key => value[key] !== undefined).sort();
  return '{' + keys.map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
}

export function fingerprint({ source, ...check }, schema) {
  if (schema === 'proofship.suite.v4') return createHash('sha256').update(canonical({ source, ...check })).digest('hex');
  return createHash('sha256').update((source?.startsWith('observed:') ? 'observed:' : '') + canonical(check)).digest('hex');
}

function snapshot(check, first, second) {
  if (first?.status !== 'PASS' || !['sync', 'promise'].includes(first.returns)) return;
  const { value, returns } = first;
  if (check.returns && check.returns !== returns) return;
  if (check.project && typeof value !== 'string') return;
  try {
    if (check.project === 'isoDate' && new Date(value).toISOString() !== value) return;
    const json = JSON.stringify(value);
    if (!json || Buffer.byteLength(json) > 8192) return;
    // readChecks rejects unsafe integers even when JSON.stringify preserves them.
    const equals = JSON.parse(json, (_, item) => {
      if (Number.isInteger(item) && !Number.isSafeInteger(item)) throw RangeError();
      return item;
    });
    if (isDeepStrictEqual(equals, value) && isDeepStrictEqual(first, second))
      return { ...check, source: 'observed:' + check.source, equals, returns };
  } catch {}
}

export function suiteText(suite) {
  return JSON.stringify(suite, null, suite.schema === 'proofship.suite.v4' ? 0 : 2) + '\n';
}
const fits = suite => Buffer.byteLength(suiteText(suite)) <= 65536;

// Preserve the entire first pass. Extra calls never displace an existing
// requirement, even when a large answer consumes the remaining byte budget.
export function extendSuite(suite, checks, first, second) {
  let result = suite;
  for (const [i, check] of checks.entries()) {
    const row = snapshot(check, first[i], second[i]);
    if (!row) continue;
    const id = fingerprint(row, suite.schema);
    if (result.required.includes(id)) continue;
    const next = { ...result, checks: [...result.checks, row], required: [...result.required, id] };
    if (fits(next)) result = next;
  }
  return { ...result, required: result.required.toSorted() };
}

export function learnSuite(suite, first, second, entries = [], schema = 'proofship.suite.v3') {
  const identify = row => fingerprint(row, schema);
  const checks = JSON.parse(JSON.stringify(suite.checks));
  const exact = checks.filter(row => Object.hasOwn(row, 'equals'));
  const conflicts = checks.filter((row, i) => Object.hasOwn(row, 'equals') &&
    [first[i], second[i]].some(result => result?.status !== 'PASS' ||
      !isDeepStrictEqual(row.equals, result.value) || (row.returns && row.returns !== result.returns)));
  let result = {
    schema, package: suite.package, baselineSha256: suite.baselineSha256,
    entries: [...new Set(entries)].sort(), conflicts: [...new Set(conflicts.map(identify))].sort(),
    checks, required: [...new Set(exact.map(identify))],
  };
  if (!fits(result)) throw Error('The original checks and required fingerprints exceed 64 KiB.');

  for (const [i, check] of checks.entries()) {
    if (!check.args || Object.hasOwn(check, 'equals')) continue;
    const learned = snapshot(check, first[i], second[i]);
    if (!learned) continue;
    const trial = { ...result, checks: result.checks.with(i, learned),
      required: [...new Set([...result.required, identify(learned)])] };
    if (fits(trial)) result = trial;
  }
  result.checks = result.checks.filter(c => !c.source.startsWith('explore:'));
  result.required.sort();
  return result;
}
