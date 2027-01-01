// Embed recorded results. Opening the report never runs a supplied build or archive.
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {report} from './validate.mjs';
const file = name => new URL(name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const data = JSON.stringify(report).replaceAll('<', '\\u003c');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
<title>ProofShip · CueFit</title>
<style>${read('style.css')}</style>
</head>
<body>
<header>
  <div class="brand"><span class="mark" aria-hidden="true"></span>ProofShip</div>
  <div id="edition"></div>
  <button id="language" type="button" lang="en">English</button>
</header>
<main>
  <h1 id="headline"></h1>
  <p id="intro"></p>
  <nav id="cases"></nav>
  <div class="stage">
    <section class="plot">
      <div class="row">
        <h2 id="timing"></h2>
        <button id="play" type="button"></button>
      </div>
      <div class="row measure">
        <strong><span id="delta"></span><small> ms</small></strong>
        <span id="comparison"></span>
      </div>
      <div class="graph">
        <div class="ticks" aria-hidden="true"></div>
        <div class="track">
          <div class="reading"><span id="reference"></span><b id="targetTime"></b></div>
          <div class="rail"><div class="strip"></div></div>
        </div>
        <div class="track observed">
          <div class="reading"><span id="candidate"></span><b id="candidateTime"></b></div>
          <div class="rail"><div class="strip"></div></div>
        </div>
        <div id="cursor"></div>
        <div id="ruler"></div>
      </div>
      <p id="scope"></p>
    </section>
    <section class="decision" id="decision">
      <div class="row">
        <h2 id="policyLabel"></h2>
        <div role="group" aria-labelledby="policyLabel" id="policy">
          <button type="button" id="preview"></button>
          <button type="button" id="release"></button>
        </div>
      </div>
      <div id="summary" aria-live="polite" aria-atomic="true">
        <div class="result"><strong id="verdict"></strong><code id="code"></code></div>
        <p id="story"></p>
      </div>
      <dl id="checks"></dl>
      <button type="button" id="next"></button>
    </section>
  </div>
  <section class="evidence">
    <div class="row"><h2 id="detailsTitle"></h2><code id="name"></code></div>
    <details>
      <summary id="contentTitle"></summary>
      <dl id="hashes"></dl>
      <div id="changes"></div>
    </details>
    <details>
      <summary id="receiptTitle"></summary>
      <pre id="rule" lang="en"></pre>
      <dl id="receipt"></dl>
    </details>
    <details>
      <summary id="jsonTitle"></summary>
      <pre id="raw"></pre>
    </details>
  </section>
  <footer id="footer"></footer>
</main>
<script id="records" type="application/json">${data}</script>
<script>${read('viewer.js')}</script>
</body>
</html>
`;
if (process.argv[2]) writeFileSync(join(process.argv[2], 'index.html'), html, {flag: 'wx'});
else writeFileSync(file('index.html'), html);
