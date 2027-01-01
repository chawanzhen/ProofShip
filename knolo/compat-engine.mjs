import { buildPack as pack6 } from 'core626';
import { buildPack as pack7 } from 'core627';
import { buildPack as pack8 } from 'core628';
import { askCortex as ask6, createCortexSession as session6, verifyCortexAnswer as verify6 } from 'core626/cortex';
import { askCortex as ask7, createCortexSession as session7, verifyCortexAnswer as verify7 } from 'core627/cortex';
import { askCortex as ask8, createCortexSession as session8, verifyCortexAnswer as verify8 } from 'core628/cortex';

const readers = [
  { version: '6.2.6', pack: pack6, session: session6, ask: ask6, verify: verify6 },
  { version: '6.2.7', pack: pack7, session: session7, ask: ask7, verify: verify7 },
  { version: '6.2.8', pack: pack8, session: session8, ask: ask8, verify: verify8 },
];

const fixturePin = '05607f64e5428f31fc30988a9bbeb1b8ba464d3a5aa4927985d30797302e1707';
const bytes = text => new TextEncoder().encode(text);
export async function sha256(input) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', input);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

async function writeExample(core) {
  const image = await core.pack([
    { id: 'guide', text: 'The rollback guide is in the release manual.' },
  ], { format: 4 });
  const session = await core.session({ image });
  const trace = await core.ask(session, {
    question: 'rollback guide', createdAt: '2026-12-14T12:30:00.000Z',
  });
  return { writtenBy: '@knolo/core ' + core.version, image: btoa(String.fromCharCode(...image)), trace };
}

async function replay(core, record, question) {
  const result = await core.verify({
    image: Uint8Array.from(atob(record.image), c => c.charCodeAt(0)),
    question, result: structuredClone(record.trace),
  });
  if (result.ok === false && result.code) return { ok: false, code: result.code, message: result.message };
  if (result.ok !== true || ['traceRoot', 'answerRoot', 'evidenceRoot'].some(key =>
      !record.trace.receipt[key] || result[key] !== record.trace.receipt[key]))
    throw Error('Unexpected or incomplete Cortex receipt from ' + core.version);
  return { ok: true, code: 'OK', message: 'The saved answer and its receipt replayed.' };
}

export function decision(policy, runs, controlRejected, selfPassed) {
  if (runs.length !== policy.runs || !runs.length ||
      runs.some(r => typeof r.ok !== 'boolean' || r.code !== runs[0].code || r.ok !== runs[0].ok) ||
      typeof controlRejected !== 'boolean' || typeof selfPassed !== 'boolean') return 'UNVERIFIED';
  return selfPassed && runs[0].ok === policy.acceptOriginal &&
    controlRejected === policy.rejectOtherQuestion ? 'PASS' : 'BLOCK';
}

export async function evaluate(policy, fixtureText, question, fixture = 'upstream') {
  if (policy.subject !== '@knolo/core' || policy.operation !== 'verifyCortexAnswer' ||
      policy.profile !== 'compat' || policy.writer !== readers[0].version || policy.runs !== 2 ||
      policy.acceptOriginal !== true || policy.rejectOtherQuestion !== true)
    throw Error('Incompatible replay contract');
  if (!['upstream', 'fresh'].includes(fixture)) throw Error('Unknown example');
  if (await sha256(bytes(fixtureText)) !== fixturePin) throw Error('Upstream fixture digest changed');
  const input = fixture === 'upstream' ? fixtureText : JSON.stringify(await writeExample(readers[0]));
  const record = JSON.parse(input);
  if (record.writtenBy !== policy.subject + ' ' + policy.writer || record.trace.image.kind !== 'v4-pack')
    throw Error('Unexpected writer or image');
  const original = record.trace.question;
  const submitted = question === undefined ? original : question;
  if (typeof submitted !== 'string') throw Error('Expected a text question');
  const rows = [];
  for (const core of readers) {
    const own = await writeExample(core);
    const selfPassed = (await replay(core, own, own.trace.question)).ok;
    const runs = [];
    const controls = [];
    for (let i = 0; i < policy.runs; i++) {
      runs.push(await replay(core, record, submitted));
      controls.push(await replay(core, record, original + ' (different question)'));
    }
    const controlRejected = controls.every(r => !r.ok && r.code === 'CORTEX_ROOT_MISMATCH');
    const verdict = decision(policy, runs, controlRejected, selfPassed);
    rows.push({ version: core.version, verdict, selfPassed, runs, controls, controlRejected });
  }
  return { question: submitted, original, sha256: await sha256(bytes(input)), rows, policy };
}
