import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const bundle = 'dist/proofship.cjs';
const { outputFiles, metafile } = await build({
  entryPoints: ['src/action.mjs'],
  outfile: bundle,
  platform: 'node',
  target: 'node24',
  format: 'cjs',
  bundle: true,
  treeShaking: true,
  metafile: true,
  write: false,
});

// yauzl adapts two MIT sources. Their permission terms match pend and yauzl respectively.
const credits = {
  pend: 'Also covers fd-slicer, adapted in yauzl/fd-slicer.js.\n',
  yauzl: 'Also covers buffer-crc32 0.2.13, adapted in yauzl/crc32.js.\nCopyright (c) 2013 Brian J. Brennan\n',
};
const inputs = Object.keys(metafile.outputs[bundle].inputs);
const packages = new Set(inputs.flatMap(path => path.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/) ?? []));
const notices = [];
for (const dir of [...packages].sort()) {
  const { name, version, license } = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
  const file = name === '@knolo/core' && license === 'Apache-2.0' ? 'LICENSE'
    : existsSync(`${dir}/LICENSE`) ? `${dir}/LICENSE` : `${dir}/LICENSE.md`;
  const text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  notices.push(`${name}@${version} (${license})\n${credits[name] ?? ''}\n${text}`);
}

const files = {
  [bundle]: outputFiles[0].contents,
  'dist/THIRD-PARTY.txt': Buffer.from(notices.join('\n')),
};
const check = process.argv.includes('--check');
if (!check) mkdirSync('dist', { recursive: true });
for (const [path, bytes] of Object.entries(files)) {
  if (existsSync(path) && readFileSync(path).equals(bytes)) continue;
  if (check) throw Error(`${path} is missing or stale. Run npm run bundle.`);
  writeFileSync(path, bytes);
}
