import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { loadCompatPolicy } from '../knolo/compat-policy.mjs';
import { evaluate } from '../knolo/compat-engine.mjs';
import { readFileSync } from 'node:fs';

const local = !process.argv[2];
const url = local ? pathToFileURL(resolve('.proofship/pages/index.html')).href : process.argv[2];
const browser = await chromium.launch({ channel: process.env.PROOFSHIP_BROWSER || 'chrome' });
try {
  const policy = await loadCompatPolicy('compat', resolve('knolo/compat-proof'));
  const text = readFileSync('lab/trace-core-6.2.6.json', 'utf8');
  const page = await browser.newPage({ offline: local });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.setDefaultTimeout(15000);
  await page.goto(url);
  async function check(sample, question) {
    await page.waitForSelector('#lab:is([data-state="error"], [data-state="ready"])');
    assert.equal(await page.locator('#lab').getAttribute('data-state'), 'ready',
      await page.locator('#summary').innerText());
    const result = await evaluate(policy, text, question, sample);
    assert.equal(await page.inputValue('#question'), result.question);
    assert.equal(await page.textContent('#sha256'), result.sha256);
    assert.equal(await page.textContent('#receipt'), policy.receiptId);
    assert.equal(await page.textContent('#policy-hash'), policy.sha256);
    assert.equal(await page.textContent('#state-root'), policy.stateRoot);
    const verdicts = await page.locator('#results article').evaluateAll(nodes =>
      nodes.map(node => [node.dataset.version, node.dataset.verdict, node.querySelector('.self').dataset.ok]));
    assert.deepEqual(verdicts, result.rows.map(r => [r.version, r.verdict, String(r.selfPassed)]));
    assert.deepEqual(verdicts.map(r => r[1]), question === undefined ?
      ['PASS', 'BLOCK', 'PASS'] : ['BLOCK', 'BLOCK', 'BLOCK']);
    const runs = await page.textContent('#runs');
    assert(runs.includes(question === undefined ? 'CORTEX_RECEIPT_MISMATCH' : 'CORTEX_ROOT_MISMATCH'));
    console.log(sample, JSON.stringify(result.question), verdicts.map(r => r[1]).join(' '));
  }
  for (const sample of ['upstream', 'fresh']) {
    if (sample === 'fresh') await page.selectOption('#fixture', sample);
    await check(sample);
    const original = await page.inputValue('#question');
    if (sample === 'upstream') await page.locator('#evidence summary').click();
    for (const width of [1366, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 850 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);
    }
    await page.click('#change');
    await check(sample, original + '?');
    await page.fill('#question', '');
    await page.click('#rerun');
    await check(sample, '');
    await page.click('#restore');
    await check(sample);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
