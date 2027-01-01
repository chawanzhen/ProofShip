import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { generate } from '../src/generate.mjs';
import { readChecks } from '../src/runtime.mjs';

async function contract(t, args, equals) {
  const dir = await mkdtemp(join(tmpdir(), 'proofship-precision-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'checks.json');
  await writeFile(file, `{"package":"ids","checks":[{"mode":"require","args":[${args}],"equals":${equals}}]}`);
  return (await readChecks(file)).contract.checks[0];
}

function fromReadme(call) {
  const text = ['~~~js', "const read = require('ids')", call, '~~~'].join('\n');
  const files = new Map([['README.md', Buffer.from(text)]]);
  return generate({ manifest: { name: 'ids' }, files }, 'a'.repeat(64)).checks;
}

for (const [args, equals] of [
  ['', '9007199254740993'],
  ['9007199254740992', '0'],
  ['{"ids":[-9.007199254740993e15]}', '0'],
  ['1', '[{"id":90071992547409920e-1}]'],
]) {
  test(`contracts reject unsafe integers in [${args}] => ${equals}`, async t => {
    await assert.rejects(contract(t, args, equals), /safe integer.*string/i);
  });

  test(`generation rejects unsafe integers in read(${args}) => ${equals}`, () => {
    assert.throws(() => fromReadme(`read(${args}) //=> ${equals}`), /README.*safe integer.*string/i);
  });
}

test('generation never drops an overflowing or negative zero expectation', () => {
  for (const token of ['1e500', '-0'])
    assert.throws(() => fromReadme('read(1)\n//=> ' + token), /README.*finite/i);
});

test('safe integer limits, finite decimals and large digit strings survive both parsers', async t => {
  const args = '9007199254740991,-9007199254740991,1.25e-2,"9007199254740993"';
  const equals = '{"id":"9007199254740993"}';
  const expected = {
    mode: 'require', args: [Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER, 0.0125, '9007199254740993'],
    equals: { id: '9007199254740993' },
  };
  assert.deepEqual(await contract(t, args, equals), expected);
  const row = fromReadme(`read(${args}) //=> ${equals}`).find(c => c.source === 'README:L3');
  assert.deepEqual(row.args, expected.args);
  assert.deepEqual(row.equals, expected.equals);
});
