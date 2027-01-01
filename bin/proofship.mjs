#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { record } from '../src/witness.mjs';
import { check, policyFor } from '../src/check.mjs';
import { snapshot } from '../src/payload.mjs';

const help = `ProofShip 0.15.1  |  check what actually shipped

  proofship inspect <file> [--require <path>]... [--json]
  proofship generate <baseline.tgz> [--out suite.json] [--runtime-contract | --decimal-strings]
  proofship learn <trusted-baseline.tgz> --sha256 <digest> [--usage consumer.js] [--discover directory | --consumers pins.json] [--report paths.json] [--out suite.json]
  proofship baseline <trusted.tgz> --suite <file> --sha256 <digest>
  proofship handoff <trusted.tgz> --suite <file> --suite-sha256 <digest> --sha256 <digest> --policy publish|smoke --proof <dir> --out packet.json
  proofship review <trusted.tgz> --suite <file> --suite-sha256 <digest> --sha256 <digest> --policy publish|smoke --proof <dir> --packet packet.json --pin <digest>
  proofship reproduce <trusted.tgz> --suite <file> --sha256 <digest> --out failure.mjs [--case N]
  proofship diff <trusted-old.tgz> <trusted-new.tgz> --suite <file> --baseline-sha256 <old> --sha256 <new>
  proofship runtime <trusted.tgz> --contract <file.json> --sha256 <digest> [--require <path>]...
  proofship serve [--open]
  proofship record <new-directory> [--recipe proofship.json] [--json]
  proofship check <zip|folder|file> --evidence <file> --pin <sha256> [options]
  proofship rebuild <zip|folder|file> [options]

inspect checks path presence only. It does not approve a release.
generate only reads files. learn, baseline, diff, reproduce and runtime EXECUTE trusted package code.
handoff and review also EXECUTE code. Only a PASSED publish review clears a handoff.
  npm .tgz and .tar.gz use package.json. For ZIP and WHL use --require.
serve starts the local inspector. --open launches the default browser.

Build options: --recipe <path>  --policy local|preview|release  --json
Default local requires source + artifact. Preview and release replay Knolo.
record and rebuild EXECUTE the recipe. Use only trusted code.
check does not execute a recipe or the candidate. Keep the pin independently.
Exit: 0 present/pass/recorded/unchanged/generated, 1 missing/mismatch/failed/review, 2 invalid/error, 3 unverified.`;

function emitInspection(report) {
  const missing = report.targets.filter(target => !target.present);
  console.log(
    report.verdict + '  ·  ' + report.targets.length + ' checked  ·  ' + missing.length + ' missing',
  );
  console.log('SHA-256  ' + report.sha256);
  for (const { path, fields } of missing)
    console.log('Missing  ' + JSON.stringify(path) + '  ' + JSON.stringify(fields));
  for (const field of report.skipped) console.log('Skipped  ' + JSON.stringify(field));
  if (!report.targets.length) console.log('No paths checked. Add --require <path>.');
  console.log('Path presence only. This does not approve a release.');
}

async function startViewer(open) {
  const { serve } = await import('../src/serve.mjs');
  const server = await serve();
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  process.once('SIGINT', () => server.close());
  console.log(url);
  console.log('Press Ctrl+C to stop the local inspector.');
  if (open) {
    const [command, ...args] =
      process.platform === 'win32'
        ? ['rundll32', 'url.dll,FileProtocolHandler', url]
        : [process.platform === 'darwin' ? 'open' : 'xdg-open', url];
    const browser = spawn(command, args, { stdio: 'ignore', windowsHide: true });
    const failed = () => console.error('Could not launch the browser. Open the URL above.');
    browser.once('error', failed);
    browser.once('exit', code => {
      if (code !== 0) failed();
    });
    browser.unref();
  }
  return 0;
}

function emit(result, json) {
  if (json) return console.log(JSON.stringify(result, null, 2));
  if (result.evidence) {
    console.log('RECORDED  ' + result.evidence);
    console.log('Checks    ' + result.checks.join(', '));
    console.log('Pin       ' + result.pin);
    return;
  }
  console.log(
    result.verdict +
      '  ·  ' +
      result.policy.profile +
      '  ·  ' +
      result.fileCount +
      (result.fileCount === 1 ? ' file' : ' files'),
  );
  console.log('Expected  ' + result.expectedPayloadSha256);
  console.log('Observed  ' + result.actualPayloadSha256);
  if (result.policy.receiptId) console.log('Policy    ' + result.policy.receiptId);
  for (const [name, changes] of [
    ['input', result.inputChanges],
    ['payload', result.changes],
  ]) {
    for (const d of changes.slice(0, 20))
      console.log('  ' + name + ' ' + d.type + '  ' + JSON.stringify(d.path));
    if (changes.length > 20) console.log('  ... use --json for the remaining changes');
  }
  for (const [i, action] of result.actions.entries()) console.log(result.reasons[i] + '  ' + action);
  if (result.verdict === 'PASS' && result.checks.artifact === 'MISSING')
    console.log('Preview only. No artifact test was recorded.');
}

export async function main(argv) {
  const [verb, ...args] = argv;
  if (!verb || ['--help', '-h', 'help'].includes(verb)) {
    console.log(help);
    return 0;
  }
  if (['runtime', 'generate', 'learn', 'baseline', 'diff', 'reproduce', 'handoff', 'review'].includes(verb)) {
    const { preflightMain } = await import('../src/preflight.mjs');
    return preflightMain(argv);
  }
  const json = { type: 'boolean' };
  const recipe = { type: 'string', default: 'proofship.json' };
  const policy = { type: 'string', default: 'local' };
  const commands = {
    inspect: { json, require: { type: 'string', multiple: true, default: [] } },
    serve: { open: { type: 'boolean' } },
    record: { json, recipe },
    rebuild: { json, recipe, policy },
    check: { json, recipe, policy, evidence: { type: 'string' }, pin: { type: 'string' } },
  };
  if (!Object.hasOwn(commands, verb)) throw Error('Unknown command. See --help.');
  const {
    positionals,
    values: v,
    tokens,
  } = parseArgs({ args, options: commands[verb], allowPositionals: verb !== 'serve', tokens: true });
  const names = tokens.filter(t => t.kind === 'option' && t.name !== 'require').map(t => t.name);
  if (new Set(names).size !== names.length) throw Error('Duplicate option.');
  if (verb === 'serve') return startViewer(v.open);
  if (positionals.length !== 1 || !positionals[0] || (verb === 'check' && !v.evidence))
    throw Error('Missing or unexpected argument. See --help.');
  const [target] = positionals;
  if (verb === 'inspect') {
    const { inspect } = await import('../src/inspect.mjs');
    const report = await inspect(target, { required: v.require });
    if (v.json) console.log(JSON.stringify(report, null, 2));
    else emitInspection(report);
    return { PRESENT: 0, MISSING: 1, UNVERIFIED: 3 }[report.verdict];
  }
  if (verb === 'record') {
    emit(await record(v.recipe, target), v.json);
    return 0;
  }
  if (verb === 'rebuild') await policyFor(v.policy);
  const scratch = verb === 'rebuild' ? await mkdtemp(join(tmpdir(), 'proofship-')) : null;
  try {
    const beforeBuild = scratch ? await snapshot(target) : null;
    const ref = scratch ? await record(v.recipe, join(scratch, 'reference')) : v;
    const result = await check({
      recipe: v.recipe,
      evidence: ref.evidence,
      candidate: target,
      pin: ref.pin,
      policy: v.policy,
      beforeBuild,
    });
    emit(result, v.json);
    return { PASS: 0, MISMATCH: 1, UNVERIFIED: 3 }[result.verdict];
  } finally {
    if (scratch) await rm(scratch, { recursive: true, force: true });
  }
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  const response = { verdict: 'ERROR', message: error.message };
  if (process.argv.includes('--json')) console.log(JSON.stringify(response));
  else console.error('ERROR  ' + JSON.stringify(error.message));
  process.exitCode = 2;
}
