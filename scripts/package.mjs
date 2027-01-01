import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { inspect } from '../src/inspect.mjs';
import { record } from '../src/witness.mjs';
import { check } from '../src/check.mjs';

const [step, out] = process.argv.slice(2);
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const name = pkg.name + '-' + pkg.version + '.tgz';
const recipe = 'package.recipe.json';

if (step === 'pack') {
  if (!process.env.npm_execpath) throw Error('Run the package recipe via npm run gate.');
  execFileSync(
    process.execPath,
    [
      process.env.npm_execpath,
      'pack',
      '--pack-destination',
      out,
      '--offline',
      '--ignore-scripts',
      '--silent',
    ],
    { stdio: 'inherit', windowsHide: true },
  );
} else if (step === 'inspect') {
  const required = [
    'action.yml',
    'lab/trace-core-6.2.6.json',
    'lab/NOTICE',
    'scripts/compat.mjs',
    'knolo/compat-proof/rules.v5',
    'knolo/compat-proof/compat.json',
    'knolo/compat-proof/verification.json',
    'knolo/compat-rules/compat/SKILL.md',
    'dist/proofship.cjs',
    'dist/THIRD-PARTY.txt',
    'scripts/connect.mjs',
    'integrations/npm-preflight.yml',
    'integrations/codex/proofship/SKILL.md',
    'integrations/codex/proofship/agents/openai.yaml',
    'integrations/claude/proofship/SKILL.md',
    'bin/proofship.mjs',
    'src/inspect.mjs',
    'src/action.mjs',
    'src/preflight.mjs',
    'src/runtime.mjs',
    'src/probe.mjs',
    'src/comparison.mjs',
    'src/generate.mjs',
    'src/version-cases.mjs',
    'src/readme.mjs',
    'src/documented-inputs.mjs',
    'src/evidence-rules.mjs',
    'src/value-rules.mjs',
    'src/reproduce.mjs',
    'src/handoff.mjs',
    'src/requirements.mjs',
    'src/learn.mjs',
    'src/oracles.mjs',
    'src/boundaries.mjs',
    'src/explore.mjs',
    'tests/boundaries.test.mjs',
    'tests/oracles.test.mjs',
    'tests/readme-results.test.mjs',
    'tests/explore.test.mjs',
    'knolo/independent.mjs',
    'examples/handoff/index.template.html',
    'examples/handoff/evidence/gaps.json',
    'examples/handoff/suites/strip-comments-gap.json',
    'examples/handoff/suites/strip-indent-gap.json',
    'tests/aliases.test.mjs',
    'tests/sync.test.mjs',
    'tests/requirements.test.mjs',
    'tests/learn.test.mjs',
    'tests/auto.test.mjs',
    'tests/docs-expectations.test.mjs',
    'tests/independent.test.mjs',
    'tests/audit.test.mjs',
    'tests/handoff.test.mjs',
    'tests/priority.test.mjs',
    'docs/handoff.md',
    'examples/handoff/repair.py',
    'examples/handoff/replay.mjs',
    'examples/handoff/index.html',
    'examples/handoff/verify.mjs',
    'examples/handoff/evidence/summary.json',
    'examples/handoff/pins.json',
    'examples/handoff/suites/strip-comments.json',
    'examples/handoff/suites/strip-indent.json',
    'knolo/runtime-policy.mjs',
    'knolo/replay.mjs',
    'knolo/runtime-rules/publish/SKILL.md',
    'knolo/runtime-rules/smoke/SKILL.md',
    'knolo/runtime-proof/pin.json',
    'knolo/runtime-proof/rules.v5',
    'knolo/runtime-proof/publish.json',
    'knolo/runtime-proof/smoke.json',
    'knolo/runtime-proof/verification.json',
    'docs/diff.md',
    'examples/blind/pins.json',
    'examples/blind/plan.json',
    'examples/blind/replay.mjs',
    'examples/blind/generate_decimal.py',
    'docs/runtime.md',
    'examples/runtime/cases.json',
    'examples/runtime/cycle.mjs',
    'tests/invocation.test.mjs',
    'tests/precision.test.mjs',
    'tests/context.test.mjs',
    'tests/derived.test.mjs',
    'tests/evidence-rules.test.mjs',
    'tests/value-rules.test.mjs',
    'tests/reproduce.test.mjs',
    'src/npm-archive.mjs',
    'src/declarations.mjs',
    'src/serve.mjs',
    'src/witness.mjs',
    'src/check.mjs',
    'src/payload.mjs',
    'inspect/index.html',
    'inspect/style.css',
    'inspect/viewer.js',
    'knolo/index.mjs',
    'knolo/local.mjs',
    'knolo/package.json',
    'knolo/proof/pin.json',
    'knolo/proof/rules.v5',
    'knolo/proof/release.json',
    'knolo/proof/preview.json',
  ];
  const report = await inspect(join(out, name), { required });
  if (report.verdict !== 'PRESENT') {
    console.error(JSON.stringify(report));
    process.exitCode = 1;
  } else console.log('Checked package entries:', report.targets.length);
} else if (!step) {
  await mkdir('.proofship', { recursive: true });
  const dir = join(await mkdtemp(join('.proofship', 'gate-')), 'build');
  const { evidence, pin } = await record(recipe, dir);
  const candidate = join(dir, 'payload', name);
  const result = await check({ candidate, evidence, pin, recipe, policy: 'release' });
  console.log(JSON.stringify({ candidate, evidence: relative('.', evidence), ...result }, null, 2));
  if (result.verdict !== 'PASS' || result.policy.profile !== 'release') process.exitCode = 1;
} else throw Error('Unknown package step');
