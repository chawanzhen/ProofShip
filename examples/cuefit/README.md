# CueFit release fixture

A reviewer sees 12 green source tests and receives a web page built from an older timing algorithm. At the selected cue, the page is 450 ms early.

Four synthetic anchors describe a 90-second clip. The corresponding speech spans 90,900 ms, a 1% stretch. The first spoken word starts 640 ms after its subtitle. The current algorithm maps 45,000 ms to `640 + 1.01 × 45000 = 46090` ms. The simulated old bundle only adds 640 ms and returns 45,640 ms.

## Reproduce

From this directory, use Node.js 22.2+ and two fresh directories. No packages or network are needed.

```sh
node --test src/test.mjs
node src/build.mjs .proofship/current
node src/build.mjs .proofship/old --stale
node src/smoke.mjs .proofship/current
node src/smoke.mjs .proofship/old
```

The final command intentionally exits 1. Both builds create a single offline `index.html` and refuse to overwrite an existing file. The `--stale` switch embeds the simulated old algorithm while leaving the tested source unchanged. Both pages compute their results from the same anchors.

The sample smoke test matches the page script byte for byte against the two known versions, then runs the matching locally generated code with a minimal DOM stand-in. It checks the initial conversion and doesn't load arbitrary candidate code. Use the smoke test with this trusted fixture only.

To check browser behavior separately, open each generated page. The initial `#result` text should read `00:45.000 → 00:46.090` for current or `00:45.000 → 00:45.640` for old. Drag the slider to 90 seconds and compare 01:31.540 with 01:30.640. The `data-ms` attribute reports the mapped time as an integer.
