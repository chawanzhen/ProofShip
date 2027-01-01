import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {script} from './view.mjs';

const html = readFileSync(join(process.argv[2], 'index.html'), 'utf8');
const embedded = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
// Execute only locally generated fixture code after matching the embedded bytes.
const trusted = [script(false), script(true)].find(s => s === embedded);
if (!trusted) throw new Error('Unrecognized CueFit script');

const value = html.match(/<input id="time"[^>]* value="(\d+)"/)?.[1];
if (value !== '45000') throw new Error('Missing 45 s sample');
const controls = {'#time': {value}, '#result': {dataset: {}}};
runInNewContext(trusted, {document: {querySelector: key => controls[key]}}, {timeout: 1000});
const output = controls['#result'];
console.log(output.textContent);
if (output.dataset.ms !== '46090' || output.textContent !== '00:45.000 → 00:46.090') {
  console.error('Expected 46090 ms, observed ' + output.dataset.ms + ' ms');
  process.exitCode = 1;
}
