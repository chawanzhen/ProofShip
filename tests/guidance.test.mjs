import test from 'node:test';
import assert from 'node:assert/strict';
import { guided } from '../src/guidance.mjs';
import { runObservations } from '../src/probe.mjs';
import { withConsumer } from '../src/runtime.mjs';
import { learnSuite, extendSuite } from '../src/learn.mjs';

const subject = source => {
  const manifest = { name: 'rescale', version: '1.0.0', main: 'index.js' };
  return { manifest, files: new Map([['index.js', Buffer.from(source)], ['package.json', Buffer.from(JSON.stringify(manifest))]]) };
};
const run = (npm, checks) => withConsumer(npm, (root, name) => runObservations(root, name, checks));
const seeds = [4, 'x'].map(v => ({mode:'require',args:[v],source:'explore:edge',returns:'sync'}));

test('measured branches nominate inputs, and only the original program supplies the frozen value', async () => {
  const npm = subject('module.exports=x=>{if(x===317)return 12;if(x.length===17)return 22;return 8}');
  const before = Buffer.from(npm.files.get('index.js'));
  const first = await run(npm, seeds);
  const { checks, report } = await guided(npm, seeds, first, first);
  assert.ok(report.initialEdges > 0);
  assert.ok(report.newEdges >= 2);
  assert.ok(checks.some(c=>c.args[0]===317));
  assert.ok(checks.some(c=>c.args[0].length===17));
  assert.ok(checks.every(c=>!('equals' in c) && c.source.startsWith('explore:path:')));
  assert.deepEqual(npm.files.get('index.js'), before);
  const base = learnSuite({checks:seeds},first,first,[], 'proofship.suite.v4');
  const learned = extendSuite(base,checks,await run(npm,checks),await run(npm,checks));
  assert.ok(learned.checks.some(c=>c.equals===12 && c.source.startsWith('observed:explore:path:')));
  assert.ok(learned.checks.some(c=>c.equals===22));
});

test('no path is claimed from an unchanged trace or unstable original observations', async () => {
  const npm = subject('module.exports=x=>x===317?12:8');
  const first = await run(npm,seeds);
  const different = first.map(a=>({...a,value:123}));
  assert.deepEqual((await guided(npm,seeds,first,different)).checks,[]);
  assert.deepEqual((await guided(subject('module.exports=x=>8'),seeds,first,first)).checks,[]);
  const both=[...seeds,{...seeds[0],args:[317]}];
  const obs=await run(npm,both);
  assert.deepEqual((await guided(npm,both,obs,obs)).checks,[]);
});
