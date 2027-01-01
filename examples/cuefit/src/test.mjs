import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {diagnose, preview} from './cue.mjs';

const cases = JSON.parse(readFileSync(new URL('cases.json', import.meta.url), 'utf8'));
for (const [i, c] of cases.entries()) {
  test(c.name, () => {
    assert.equal(diagnose(c.anchors).rule, c.rule);
    assert.equal(preview(c.anchors, 45000), [45640, 46090, null, null][i]);
  });
}

test('same endpoints, different advice', () => {
  const [, drift, edit, ends] = cases;
  for (const c of [drift, edit]) {
    assert.deepEqual([c.anchors[0], c.anchors.at(-1)], ends.anchors);
  }
  assert.deepEqual(diagnose(edit.anchors).breaks, [
    {between: [30000, 60000], before: 640, after: 1540},
  ]);
});

test('negative correction', () => {
  assert.equal(preview([[500, 10], [1000, 510], [1500, 1010]], 850), 360);
});

test('no extrapolation', () => assert.equal(preview(cases[1].anchors, 90001), null));
test('inclusive tolerance', () => {
  assert.equal(diagnose([[0, 0], [1000, 1080], [2000, 2000]]).shift, 40);
});

test('mixed edits are not a safe linear fit', () => {
  assert.equal(diagnose([[0, 0], [1000, 1300], [2000, 2000], [3000, 3600]]).rule, 'resample');
});

test('linear and step both plausible', () => {
  assert.equal(diagnose([[0, 0], [10, 10], [999, 1199], [1000, 1200]]).rule, 'resample');
});

test('bad clock data', () => {
  for (const a of [[[0, 0], [0, 1]], [[1, 3], [2, 2]], [[1, -5]], [[1.5, 90]], [[1]], [[0, 86400001]]]) {
    assert.throws(() => diagnose(a), RangeError);
  }
  assert.throws(() => diagnose([], -1));
});

test('jitter across 100 shift fixtures', () => {
  for (let n = 0; n < 100; n++) {
    const anchors = Array.from({length: 6}, (_, i) => [i * 9000, i * 9000 + 512 + (n * 37 + i * 71) % 81 - 40]);
    const d = diagnose(anchors);
    assert.equal(d.rule, 'shift');
    for (const [x, y] of anchors) assert(Math.abs(x + d.shift - y) <= 40);
  }
});
