import { chunkDomain } from './math-reference.mjs';
import { basename } from 'node:path';
import { downstream } from './consumers.mjs';
import { constrained } from './constraints.mjs';
import { scenarios } from './scenarios.mjs';
import { guided } from './guidance.mjs';
import { appendFileSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { inspect } from './inspect.mjs';
import { runContract, unsupportedReason, validateChecks, withConsumer } from './runtime.mjs';
import { discover, runObservations } from './probe.mjs';
import { entryKey } from './requirements.mjs';
import { followUps } from './followups.mjs';
import { expand } from './explore.mjs';
import { extendSuite, learnSuite, suiteText } from './learn.mjs';
import { hashFile } from './witness.mjs';
import { compare, diffSchema, baselineSchema } from './comparison.mjs';
import { generate, rootModes } from './generate.mjs';
import { reproduce, reproductionSchema } from './reproduce.mjs';
import { handoff, handoffSchema } from './handoff.mjs';

const schema = 'proofship.preflight.v1';
const runtimeSchema = 'proofship.runtime.v1';
const exitCodes = { PRESENT: 0, PASSED: 0, HANDOFF: 0, SMOKE_PASSED: 0, READY: 0, UNCHANGED: 0, REVIEW: 1, FAILED: 1, MISSING: 1, MISMATCH: 1, ERROR: 2, UNVERIFIED: 3 };

function options(args, spec) {
  const { values, tokens } = parseArgs({ args, options: spec, tokens: true });
  if (tokens.some(t => t.kind !== 'option')) throw Error('Unexpected argument.');
  const names = tokens.map(t => t.name).filter(name => name !== 'require');
  if (new Set(names).size !== names.length) throw Error('Duplicate option.');
  return values;
}

async function generateFile([file, ...args], learn) {
  const values = options(args, learn ? { discover: { type: 'string' }, consumers: { type: 'string' }, usage: { type: 'string' }, report: { type: 'string' }, out: { type: 'string' }, sha256: { type: 'string' } } : {
    out: { type: 'string' }, 'runtime-contract': { type: 'boolean' }, 'decimal-strings': { type: 'boolean' },
  });
  if (values['runtime-contract'] && values['decimal-strings']) throw Error('Choose one generation mode.');
  if (!file || file.startsWith('-') || !/\.(tgz|tar\.gz)$/i.test(file)) throw Error('Expected a baseline npm tarball.');
  const { npm, sha256, verdict } = await inspect(file, { collect: true, nodeIndex: learn });
  if (learn && (sha256 !== values.sha256 || verdict !== 'PRESENT'))
    throw Error('Learning requires a pinned, present baseline.');
  let suite;
  if (learn) {
    const reason = unsupportedReason(npm);
    if (reason) throw Error(reason);
    const modes = rootModes(npm.manifest);
    const surface = await withConsumer(npm, (root, name) => discover(root, name, modes));
    const usage = scenarios(npm, surface);
    const consumers = await downstream(values.consumers, npm.manifest, surface, values.discover);
    usage.push(...consumers.calls);
    if (values.usage !== undefined) {
      const stat = lstatSync(values.usage);
      if (!stat.isFile() || stat.size > 131072 || !/\.[cm]?js$/i.test(values.usage))
        throw Error('Expected a regular consumer JS file up to 128 KiB.');
      const files = new Map([['consumer/' + basename(values.usage), readFileSync(values.usage)]]);
      usage.unshift(...scenarios({ manifest: npm.manifest, files, external: true }, surface));
    }
    suite = expand(generate(npm, sha256, false, true, surface, usage), surface);
    const withinDomain = chunkDomain(suite.checks);
    suite.checks = suite.checks.filter(withinDomain);
    validateChecks(suite.checks, true);
    const run = checks => withConsumer(npm, (root, name) => runObservations(root, name,
      checks.map(check => check.args && !check.returns && !Object.hasOwn(check, 'equals')
        ? { ...check, returns: 'sync' } : check)));
    const first = await run(suite.checks), second = await run(suite.checks);
    const guide = surface.length > 80 ? { checks: [], report: { skipped: 'surface' } }
      : await guided(npm, suite.checks, first, second);
    const key = c => JSON.stringify([c.mode, c.export, c.receiver, c.args]);
    const planned = surface.length > 80 ? [] : constrained(npm, suite, surface, first, second);
    const seen = new Set(suite.checks.map(key));
    const extra = [];
    if (surface.length <= 80) {
      for (const c of [...guide.checks, ...planned, ...followUps(suite, surface, first, second)]) {
        const id = key(c);
        if (seen.has(id) || !withinDomain(c)) continue;
        seen.add(id);
        extra.push(c);
        if (extra.length === 240) break;
      }
    }
    suite = learnSuite(suite, first, second, surface.map(entryKey), 'proofship.suite.v4');
    if (extra.length) {
      validateChecks(extra, true, true);
      suite = extendSuite(suite, extra, await run(extra), await run(extra));
    }
    validateChecks(suite.checks, true, true);
    if (await hashFile(file) !== sha256) throw Error('Baseline changed during learning.');
    if (values.report !== undefined) {
      const count = prefix => suite.checks.filter(c => c.source.startsWith(prefix)).length;
      const report = { baselineSha256: sha256, usageCandidates: usage.length,
        exactUsage: count('usage:'), observedUsage: count('observed:explore:usage:'),
        consumers: consumers.sources, retainedConsumers: count('observed:explore:downstream:'),
        discovery: consumers.discovery,
        retainedFlows: suite.checks.filter(c => /^observed:explore:(?:usage|downstream:[a-f0-9]{64}):flow[1-8]:/.test(c.source)).length,
        retainedReferences: count('oracle:math:') + count('oracle:text:'),
        constraintCandidates: planned.length, retainedConstraints: count('observed:explore:constraint:'),
        retainedPaths: count('observed:explore:path:'), ...guide.report };
      writeFileSync(values.report, JSON.stringify(report) + '\n', { flag: 'wx' });
    }
  } else suite = generate(npm, sha256, values['decimal-strings']);
  if (values['runtime-contract']) {
    const checks = suite.checks.filter(c => Object.hasOwn(c, 'equals') && c.source.startsWith('README:'))
      .slice(0, 12).map(({ source, ...check }) => check);
    if (!checks.length) throw Error('No literal README expectations found. Review a comparison suite instead.');
    suite = { package: suite.package, checks };
  }
  if (values.out !== undefined) writeFileSync(values.out, suiteText(suite), { flag: 'wx' });
  console.log(safeJson(suite));
  return 0;
}

function cliInputs([verb, archive, ...args]) {
  if (verb === 'handoff' || verb === 'review') {
    const string = { type: 'string' };
    const v = options(args, {
      suite: string, 'suite-sha256': string, sha256: string, policy: string, proof: string,
      ...(verb === 'handoff' ? { out: string } : { packet: string, pin: string }),
    });
    return { archive, expected: v.sha256, suite: v.suite, suiteSha256: v['suite-sha256'],
      profile: v.policy, proof: v.proof, out: v.out, packet: v.packet, pin: v.pin };
  }
  if (verb === 'baseline') {
    if (!archive || archive.startsWith('-')) throw Error('Supply one baseline archive.');
    const v = options(args, { suite: { type: 'string' }, sha256: { type: 'string' } });
    return { baselineOnly: true, baseline: archive, archive, suite: v.suite, baselineSha256: v.sha256, expected: v.sha256 };
  }
  if (verb === 'diff') {
    const next = args.shift();
    if (!archive || !next || archive.startsWith('-') || next.startsWith('-')) throw Error('Supply two archives.');
    const string = { type: 'string' };
    const v = options(args, { suite: string, 'baseline-sha256': string, sha256: string, require: { ...string, multiple: true } });
    return { baseline: archive, archive: next, suite: v.suite, baselineSha256: v['baseline-sha256'], expected: v.sha256, required: v.require };
  }
  if (!['inspect', 'runtime'].includes(verb) || !archive || archive.startsWith('-'))
    throw Error('Use inspect <archive> or runtime <archive> --contract <file> --sha256 <digest>.');
  const values = options(args, {
    require: { type: 'string', multiple: true },
    sha256: { type: 'string' },
    ...(verb === 'runtime' && { contract: { type: 'string' } }),
  });
  if (verb === 'runtime' && !values.contract) throw Error('Supply exactly one --contract.');
  return { archive, required: values.require, expected: values.sha256, contract: values.contract };
}

function actionInputs(env) {
  function input(name, disabled = 'disabled') {
    const keys = new Set(['INPUT_' + name, 'INPUT_' + name.replaceAll('-', '_')]);
    const values = [...keys].map(key => env[key]).filter(v => v !== undefined);
    if (values.length > 1) throw Error('Duplicate ' + name);
    return values[0] === disabled ? undefined : values[0];
  }
  return {
    archive: env.INPUT_ARCHIVE,
    required: (env.INPUT_REQUIRED ?? '').split(/\r?\n/).filter(Boolean),
    expected: input('EXPECTED-SHA256', 'unpinned'),
    contract: input('RUNTIME-CONTRACT'),
    suite: input('SUITE'),
    baseline: input('BASELINE'),
    baselineSha256: input('BASELINE-SHA256'),
    suiteSha256: input('SUITE-SHA256'),
    proof: input('KNOLO-PROOF'),
    packet: input('PACKET'),
    pin: input('PACKET-SHA256'),
  };
}

async function preflight({ archive, required, expected, contract }) {
  if (!archive?.trim() || /[\r\n]/.test(archive)) throw Error('Provide one literal archive path.');
  if (expected !== undefined && !/^[0-9a-f]{64}$/.test(expected))
    throw Error('Expected a SHA-256 digest of 64 lowercase hexadecimal characters.');
  const execute = contract !== undefined;
  if (execute && (!contract.trim() || /[\r\n]/.test(contract) || !expected || !/\.(tgz|tar\.gz)$/i.test(archive)))
    throw Error('Runtime requires a trusted npm tarball, a contract path and an approved SHA-256.');
  const { npm, ...result } = await inspect(archive, { required, collect: execute });
  const mismatch = expected !== undefined && expected !== result.sha256;
  const report = {
    ...result,
    schema: execute ? runtimeSchema : schema,
    verdict: mismatch ? 'MISMATCH' : result.verdict,
    expectedSha256: expected,
  };
  if (!execute || report.verdict !== 'PRESENT') return report;
  const checked = await runContract(contract, npm);
  const current = await hashFile(archive);
  if (current !== expected)
    return { ...report, ...checked, verdict: 'MISMATCH', sha256: current, message: 'Archive changed during runtime checks.' };
  return { ...report, ...checked };
}

// Escape GitHub Actions command markers even inside JSON strings.
function safeJson(value) {
  return JSON.stringify(value).replaceAll('##[', '\\u0023#[').replaceAll('::', '\\u003a\\u003a');
}

function writeAction({ verdict, sha256 = '', targets = [], skipped = [], message, expectedSha256, runtime,
  schema, stage, profile, cleared, packetSha256, coverage, runs }) {
  const missing = targets.filter(t => !t.present);
  if (schema === handoffSchema) {
    appendFileSync(process.env.GITHUB_OUTPUT,
      'stage=' + (stage ?? 'review') + '\nprofile=' + (profile ?? 'publish') +
      '\ncleared=' + (cleared === true) + '\npacket-sha256=' + (packetSha256 ?? '') + '\n');
  }
  appendFileSync(process.env.GITHUB_OUTPUT,
    'verdict=' + verdict + '\nsha256=' + sha256 +
    '\nmissing-count=' + missing.length + '\nskipped-count=' + skipped.length + '\n');
  if (schema === handoffSchema) {
    console.log('ProofShip publish review', verdict, '|', runs ?? 0, 'runs |',
      coverage?.calls ?? 0, 'successful calls |', coverage?.expected ?? 0, 'matched expectations');
    if (message) console.log(safeJson(message));
    return;
  }
  console.log('ProofShip', verdict, '|', targets.length, 'checked |', missing.length, 'missing |', skipped.length, 'skipped');
  if (message) console.log(safeJson(message));
  if (sha256) console.log('SHA-256', sha256);
  if (runtime) {
    console.log('Runtime', runtime.node, '| contract SHA-256', runtime.contractSha256);
    for (const check of runtime.checks) console.log('Check', safeJson(check));
  }
  if (verdict === 'MISMATCH' && expectedSha256) console.log('Expected SHA-256', expectedSha256);
  for (const { path, fields } of missing) console.log('Missing', safeJson(path), safeJson(fields));
  for (const field of skipped) console.log('Skipped', safeJson(field));
  if (!targets.length && !message) console.log('No paths checked. Set the required input.');
}

export async function preflightMain(args) {
  const action = !args.length && process.env.GITHUB_ACTIONS === 'true';
  let outputSchema = args[0] === 'baseline' ? baselineSchema :
    args[0] === 'diff' ? diffSchema : args[0] === 'runtime' ? runtimeSchema : schema;
  let report;
  try {
    if (['generate', 'learn'].includes(args[0])) return await generateFile(args.slice(1), args[0] === 'learn');
    if (args[0] === 'reproduce') {
      outputSchema = reproductionSchema;
      const string = { type: 'string' };
      const v = options(args.slice(2), { suite: string, sha256: string, out: string, case: string });
      console.log(safeJson(await reproduce(args[1], v)));
      return 0;
    }
    const input = action ? actionInputs(process.env) : cliInputs(args);
    if (['handoff', 'review'].includes(args[0]) ||
        [input.suiteSha256, input.proof, input.packet, input.pin].some(v => v !== undefined)) {
      outputSchema = handoffSchema;
      if (action) {
        if (input.required.length || [input.contract, input.baseline, input.baselineSha256].some(v => v !== undefined))
          throw Error('Run the handoff review separately from static, contract and baseline options.');
        input.profile = 'publish';
      }
      report = await handoff(input);
    } else if ([input.baseline, input.baselineSha256, input.suite].some(v => v !== undefined)) {
      outputSchema = input.baselineOnly ? baselineSchema : diffSchema;
      if (input.contract !== undefined) throw Error('Run comparison and runtime checks in separate steps.');
      report = await compare(input);
    } else {
      if (input.contract !== undefined) outputSchema = runtimeSchema;
      report = await preflight(input);
    }
  } catch (error) {
    report = { schema: outputSchema, verdict: 'ERROR', message: error.message };
  }
  if (action && report.schema === handoffSchema) {
    writeAction({ ...report, sha256: report.candidateSha256 });
    console.log('Knolo review', safeJson(report));
  } else if (action && report.candidate) {
    writeAction({ ...report.candidate, verdict: report.verdict, message: report.message });
    console.log('Baseline SHA-256', report.baseline.sha256, '| suite SHA-256', report.suiteSha256);
    if (report.baselineCheck) console.log('Baseline check', safeJson(report.baselineCheck));
    console.log('Comparison', safeJson(report.counts));
    for (const [i, row] of report.cases.entries())
      if (row.outcome !== 'UNCHANGED') console.log('Check', i + 1, row.outcome, safeJson(row.check.source));
  } else if (action) writeAction(report);
  else console.log(safeJson(report));
  return exitCodes[report.verdict];
}
