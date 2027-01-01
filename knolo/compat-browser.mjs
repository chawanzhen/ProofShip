import { verifyKnoloReceiptBundleV1, openKnowledgeImageV5 } from '@knolo/core';
import { COMPAT_PIN } from './compat-pin.mjs';
import { sha256 } from './compat-engine.mjs';

export async function browserPolicy(image, bundle) {
  const { sha256: digest, stateRoot } = COMPAT_PIN;
  if (await sha256(image) !== digest) throw Error('Wrong policy image');
  const verified = verifyKnoloReceiptBundleV1(bundle, image);
  const { receipt } = bundle;
  if (!verified.ok || verified.stateRoot !== stateRoot || verified.byteSha256 !== digest ||
      verified.principal !== 'box:reader' || verified.decision !== 'allow' ||
      !verified.redactedCaller || verified.integrity !== 'record-and-replay' ||
      receipt.query !== 'compat candidate' || receipt.imageId !== 'skills' ||
      receipt.match !== 'all' || receipt.hitCount !== 1 || receipt.queryResult.hits.length !== 1)
    throw Error('Invalid compatibility receipt');
  const { objectId } = receipt.queryResult.hits[0];
  const chunk = openKnowledgeImageV5(image).getObject(objectId);
  const range = receipt.returned[0];
  if (chunk?.kind !== 'chunk' || chunk.meta.path !== 'compat-rules/compat/SKILL.md' ||
      receipt.returned.length !== 1 || range.objectId !== objectId ||
      range.start !== 0 || range.end !== chunk.bytes.length) throw Error('Missing or partial rule');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(chunk.bytes);
  const line = text.split('\n').find(s => s.startsWith('{'));
  const { schema, ...rule } = JSON.parse(line);
  if (schema !== 'proofship-compat-v1') throw Error('Unexpected policy format');
  return { ...rule, ...COMPAT_PIN, objectId, query: receipt.query, receiptId: verified.receiptId };
}
