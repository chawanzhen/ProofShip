// Offline browser smoke test for the generated, self-contained report.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const url = process.argv[2] ? pathToFileURL(join(process.argv[2], 'index.html')).href
  : new URL('./index.html', import.meta.url).href;
const report = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const widths = [1440, 1280, 1024, 768, 390, 320];
const shots = process.env.PROOFSHIP_SCREENSHOTS;
const errors = [];
const browser = await chromium.launch({channel: process.env.PROOFSHIP_BROWSER || 'chrome'});
try {
  const page = await browser.newPage({offline: true, reducedMotion: 'reduce'});
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => {
    if (!req.url().startsWith('file:')) errors.push(req.url());
  });
  const content = id => page.locator(id).textContent();
  for (const width of widths) {
    await page.setViewportSize({width, height: width < 768 ? 844 : 960});
    await page.goto(url);
    assert.deepEqual(JSON.parse(await content('#records')), report);
    assert.equal(await content('#code'), 'MISMATCH');
    assert.equal(await content('#delta'), '450');
    assert.equal(await content('#candidateTime'), '00:45.640');
    assert.equal(await content('#targetTime'), '00:46.090');
    if (shots && (width === 1440 || width === 390)) {
      await page.screenshot({path: join(shots, width === 1440 ? 'actual.png' : 'mobile.png'), fullPage: true});
    }
    for (const summary of await page.locator('summary').all()) await summary.click();
    for (const lang of ['zh-CN', 'en']) {
      if (lang === 'en') await page.click('#language');
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      for (const [i, c] of report.cases.entries()) {
        await page.locator('#cases button').nth(i).click();
        if (shots && lang === 'en' && width === 1440 && i === 0) {
          await page.screenshot({path: join(shots, 'intro.png'), clip: {x: 0, y: 0, width, height: 765}});
        }
        assert.equal(await content('#name'), c.file);
        assert.equal(await content('#delta'), String(Math.abs(report.expectedMs - c.observedMs)));
        assert.deepEqual(JSON.parse(await content('#raw')), c);
        assert.ok((await content('#hashes')).includes(c.archiveSha256));
        for (const change of c.changes) assert.ok((await content('#changes')).includes(change.path));
        for (const policy of ['preview', 'release']) {
          await page.click('#' + policy);
          const context = [width, lang, c.id, policy].join(' ');
          assert.equal(await content('#code'), c.results[policy].verdict, context);
          assert.equal(await content('#rule'), report.policies[policy].ruleText, context);
          assert.ok((await content('#receipt')).includes(report.policies[policy].receiptId), context);
          const overflow = await page.evaluate(() => [...document.querySelectorAll('html, body, section, .row, nav, dl, pre')]
            .filter(el => el.scrollWidth > el.clientWidth + 1)
            .map(el => el.id || el.className || el.tagName));
          assert.deepEqual(overflow, [], context);
        }
      }
    }
    await page.click('#next');
    assert.equal(await content('#name'), report.cases[0].file);
    await page.click('#play');
    await page.locator('#cursor').waitFor({state:'visible'});
    await page.click('#play');
    await page.locator('#cursor').waitFor({state:'hidden'});
  }
  await page.goto('about:blank');
  await page.goto(url + '#en');
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.deepEqual(errors, []);
  console.log('Offline showcase passed at widths', widths.join(', '), 'in Chinese and English.');
} finally {
  await browser.close();
}
