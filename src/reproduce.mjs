import { writeFile } from 'node:fs/promises';
import { isDeepStrictEqual as equal } from 'node:util';
import { inspect } from './inspect.mjs';
import { readSuite } from './comparison.mjs';
import { withConsumer, unsupportedReason } from './runtime.mjs';
import { runObservations } from './probe.mjs';
import { hashFile } from './witness.mjs';

export const reproductionSchema = 'proofship.reproduction.v1';

function reductions(check) {
  const [s, option] = check.args;
  if (typeof s !== 'string' || check.aliases) return [];
  const smaller = [];
  if (check.source?.startsWith('rule:blank-lines:') && check.equals === '' && /^[ \t\r\n]+$/.test(s)) {
    // Preserve the presence of a final newline and the multiline case.
    const end = s.endsWith('\n') ? '\n' : '';
    const body = end ? s.slice(0, -1) : s;
    for (const pad of [' ', '\t']) if (body.includes(pad)) {
      const text = (body.includes('\n') ? '\n' : '') + pad + end;
      if (text.length < s.length) smaller.push({ ...check, args: [text] });
    }
  }
  if (check.source?.startsWith('rule:comment-preserve:') && check.equals === s &&
      option && Object.keys(option).length === 1 && Object.values(option)[0] === false) {
    const comment = /(?:\/\/(\w+)|\/\*(\w+)\*\/)$/.exec(s);
    if (comment) {
      const text = comment[1] ? '//' + comment[1][0] : '/*' + comment[2][0] + '*/';
      if (text.length < s.length) smaller.push({ ...check, args: [text, option], equals: text });
    }
  }
  return smaller;
}

function script(name, sha256, check) {
  const data = JSON.stringify(JSON.stringify({ name, ...check }));
  return `// Run beside node_modules after installing the reviewed package. This script executes it.
// Source archive SHA-256 (record only, verify before installation): ${sha256}
import { createRequire } from 'node:module';
import { isDeepStrictEqual, types } from 'node:util';
const test = JSON.parse(${data});
for (const [to, from] of test.aliases ?? []) test.args[to] = test.args[from];
const api = test.mode === 'import' ? await import(test.name) : createRequire(import.meta.url)(test.name);
const owner = test.receiver === 'default' ? api.default : api;
const fn = test.export === undefined ? owner : owner[test.export];
const result = Reflect.apply(fn, test.receiver ? owner : undefined, test.args);
let actual = result;
if (test.returns !== 'sync' || types.isPromise(result)) actual = await result;
else {
  const then = result?.then;
  if (typeof then === 'function') actual = await { then: (...args) => Reflect.apply(then, result, args) };
}
const expected = test.equals;
console.log(JSON.stringify({ expected, actual }));
if (!isDeepStrictEqual(actual, expected)) process.exitCode = 1;
`;
}

export async function reproduce(file, { suite, sha256, out, case: index }) {
  if (!file || !/\.(tgz|tar\.gz)$/i.test(file) || !suite || !/^[0-9a-f]{64}$/.test(sha256) ||
      !out?.endsWith('.mjs') || (index !== undefined && !/^[1-9]\d*$/.test(index)))
    throw Error('Supply a trusted npm archive, --sha256, --suite, --out file.mjs and optionally --case N (one-based).');
  const { contract, hash } = await readSuite(suite);
  const { npm, ...report } = await inspect(file, { collect: true, nodeIndex: true });
  if (sha256 !== report.sha256 || report.verdict !== 'PRESENT' || report.package.name !== contract.package ||
      !/^[0-9a-f]{64}$/.test(contract.baselineSha256)) throw Error('Check the archive pin, package, suite and static paths.');
  const reason = unsupportedReason(npm);
  if (reason) throw Error(reason);
  const rows = contract.checks.map((check, i) => ({ check, caseIndex: i + 1 })).filter(({ check: c, caseIndex }) =>
    (!index || caseIndex === Number(index)) && c.args && Object.hasOwn(c, 'equals') &&
    !c.setup && !c.project && c.inverse === undefined &&
    !(contract.required && c.source.startsWith('observed:')));
  if (!rows.length) throw Error('Select a direct call with a JSON expected value.');
  let attempts = 0;
  function observe(checks) {
    attempts++;
    return withConsumer(npm, (root, name) => runObservations(root, name, checks));
  }
  const fails = (c, result) => result.status === 'PASS' && !equal(result.value, c.equals);
  async function confirm(check) {
    const [a] = await observe([check]);
    if (fails(check, a) && equal(a, (await observe([check]))[0])) return { check, actual: a.value };
  }
  const results = await observe(rows.map(r => r.check));
  const failures = rows.filter((r, i) => fails(r.check, results[i]));
  const rank = ({ check }) => reductions(check).length ? check.args[0].length : 0;
  const selected = failures.sort((a, b) => rank(b) - rank(a))[0];
  const original = selected && await confirm(selected.check);
  if (!original) throw Error('No stable independent value mismatch for the selected case. Try another --case.');
  let reduced = original;
  for (const candidate of reductions(original.check)) {
    const verified = await confirm(candidate);
    if (verified) { reduced = verified; break; }
  }
  if (await hashFile(file) !== sha256 || await hashFile(suite) !== hash) throw Error('Input changed during reproduction.');
  await writeFile(out, script(contract.package, sha256, reduced.check), { flag: 'wx' });
  return { schema: reproductionSchema, verdict: 'REPRODUCED', candidateSha256: sha256, suiteSha256: hash,
    caseIndex: selected.caseIndex, original, reduced, attempts, verifiedRuns: 2 };
}
