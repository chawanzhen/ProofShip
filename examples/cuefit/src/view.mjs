import {readFileSync} from 'node:fs';
import {diagnose, preview} from './cue.mjs';

const cases = JSON.parse(readFileSync(new URL('cases.json', import.meta.url), 'utf8'));
const {anchors} = cases.find(c => c.rule === 'drift');

// Simulated old bundle. It applies the first offset even when the clocks diverge.
function firstOffset(anchors, ms) {
  const [cue, speech] = anchors[0];
  return ms + speech - cue;
}

function show(pairs, calculate) {
  function clock(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(3);
    return String(minutes).padStart(2, '0') + ':' + seconds.padStart(6, '0');
  }
  const slider = document.querySelector('#time');
  const result = document.querySelector('#result');
  function update() {
    const ms = Number(slider.value);
    const mapped = calculate(pairs, ms);
    result.textContent = clock(ms) + ' → ' + clock(mapped);
    result.dataset.ms = String(mapped);
  }
  slider.oninput = update;
  update();
}

export function script(stale) {
  return [
    diagnose.toString(),
    'const calculate = ' + (stale ? firstOffset : preview).toString() + ';',
    '(' + show.toString() + ')(' + JSON.stringify(anchors) + ', calculate);',
  ].join('\n').replaceAll('\r\n', '\n');
}
