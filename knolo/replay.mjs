import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openKnowledgeImageV5, verifyKnoloReceiptBundleV1 } from '@knolo/core';

export function replayPolicy(profile, dir, pin, source) {
  const image = readFileSync(join(dir, 'rules.v5'));
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'pin.json'), 'utf8')), pin, 'Untrusted policy pin');
  assert.equal(createHash('sha256').update(image).digest('hex'), pin.sha256,
    'Policy image differs from the trusted pin');

  const bundle = JSON.parse(readFileSync(join(dir, profile + '.json'), 'utf8'));
  const report = verifyKnoloReceiptBundleV1(bundle, image);
  assert(report.ok && report.redactedCaller && report.integrity === 'record-and-replay'
    && report.principal === 'box:reader' && report.decision === 'allow'
    && report.stateRoot === pin.stateRoot && report.byteSha256 === pin.sha256,
    'Expected an authorized, redacted query against the pinned rules');

  // A genuine replay for a different channel is valid but irrelevant here.
  const { receipt } = bundle;
  const query = profile + ' candidate';
  assert.equal(receipt.query, query, 'Receipt for a different policy profile');
  assert.equal(receipt.imageId, 'skills');
  assert.equal(receipt.match, 'all');
  assert.deepEqual(receipt.queryResult.plan.textQuery, {
    mode: 'all', terms: query.split(' ').map(text => ({ text, phrase: false })), rank: 'relevance',
  }, 'Query plan does not match profile');
  assert.equal(receipt.hitCount, 1);
  assert.equal(receipt.queryResult.hits.length, 1, 'Policy must have exactly one result');
  const { objectId } = receipt.queryResult.hits[0];
  const chunk = openKnowledgeImageV5(image).getObject(objectId);
  assert(chunk?.kind === 'chunk' && chunk.meta.path === source + '/' + profile + '/SKILL.md',
    'Policy did not resolve to the intended source');
  assert.deepEqual(receipt.returned, [{ objectId, start: 0, end: chunk.bytes.length }],
    'Incomplete policy retrieval');

  const text = new TextDecoder('utf-8', { fatal: true }).decode(chunk.bytes);
  const match = text.match(/\n```json\n([^\n]+)\n```$/);
  assert(match, 'Missing policy object');
  return { rule: JSON.parse(match[1]), query, receiptId: report.receiptId, ...pin, objectId };
}
