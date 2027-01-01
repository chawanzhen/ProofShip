import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { serve } from '../../src/serve.mjs';

const dir = resolve(process.argv[2] || '.proofship/field');
const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url)));
const shots = process.env.PROOFSHIP_SCREENSHOTS;
const server = await serve();
const url = 'http://127.0.0.1:' + server.address().port + '/';
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PROOFSHIP_BROWSER || 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1370, height: 940 } });
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (!r.url().startsWith(url)) errors.push(r.url());
  });
  await page.goto(url);
  const text = id => page.locator(id).textContent();
  for (const c of cases) {
    const name = new URL(c.url).pathname.split('/').pop();
    const path = join(dir, name);
    const response = page.waitForResponse(r => r.url().startsWith(url + 'inspect?'));
    if (name === 'sdk-1.32.3.tgz') {
      const bytes = await readFile(path);
      await page.locator('#drop').evaluate(
        (el, { name, base64 }) => {
          const dt = new DataTransfer();
          dt.items.add(new File([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], name));
          el.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt }));
        },
        { name, base64: bytes.toString('base64') },
      );
    } else {
      await page.setInputFiles('#file', path);
    }
    if (c.required.length) {
      await page.fill('#paths', c.required.join('\n'));
      await page.click('#check');
    }
    const reply = await response;
    assert.equal(reply.status(), 200, name);
    await page.waitForFunction(sha => document.querySelector('#sha256').textContent === sha, c.sha256);
    assert((await text('#meta')).includes('包内文件 ' + c.files + ' ·'));
    const skipped = c.skipped || [];
    assert.deepEqual(await page.locator('#skipped li').allTextContents(), skipped.map(k => '已跳过 · ' + k));
    assert.equal(await text('#verdict'), c.missing.length ? 'MISSING' : skipped.length ? 'UNVERIFIED' : 'PRESENT');
    assert.deepEqual(await page.locator('#targets li:has(.missing) code').allTextContents(), c.missing);
    if (name === 'react-onesignal-3.5.2.tgz') {
      const saved = page.waitForEvent('download');
      await page.click('#save');
      const download = await saved;
      const data = JSON.parse(await readFile(await download.path()));
      assert.equal(data.sha256, c.sha256);
      assert.deepEqual(
        data.targets.filter(t => !t.present).map(t => t.path),
        c.missing,
      );
      if (shots) await page.screenshot({ path: join(shots, 'inspector.png'), fullPage: true });
      for (const lang of ['zh-CN', 'en']) {
        assert.equal(await page.getAttribute('html', 'lang'), lang);
        for (const width of [320, 390, 800, 1370]) {
          await page.setViewportSize({ width, height: 940 });
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),lang + width);
        }
        await page.click('#language');
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    'Browser matched all ' +
      cases.length +
      ' public archives. Drag/drop, saved JSON and mobile layout passed.',
  );
} finally {
  await browser?.close();
  server.close();
}
