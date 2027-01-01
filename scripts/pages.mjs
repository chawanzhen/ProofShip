import { build } from 'esbuild';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const out = '.proofship/pages';
await mkdir(join(out, 'handoff'), { recursive: true });
const names = ['index.html', 'lab.css', 'licenses.txt', 'view.js', 'handoff'];
for (const [folder, allowed] of [[out, names], [join(out, 'handoff'), ['index.html']]]) {
  for (const item of await readdir(folder, { withFileTypes: true })) {
    if (!allowed.includes(item.name) || item.isSymbolicLink()) throw Error('Unexpected site file: ' + item.name);
  }
}

const { metafile } = await build({
  entryPoints: ['lab/view.mjs'], outfile: join(out, 'view.js'), target: 'es2022',
  platform: 'browser', format: 'iife', bundle: true, minify: true, metafile: true,
  loader: { '.v5': 'binary' },
  plugins: [{
    name: 'original-trace-bytes',
    setup(build) {
      build.onLoad({ filter: /trace-core-6\.2\.6\.json$/ }, async ({ path }) =>
        ({ contents: await readFile(path), loader: 'text' }));
    },
  }],
});
const packages = new Set(Object.keys(metafile.inputs)
  .filter(path => path.startsWith('knolo/node_modules/'))
  .map(path => path.split('/dist/')[0]));
const licenses = [];
for (const packageDir of [...packages].sort()) {
  const p = JSON.parse(await readFile(packageDir + '/package.json', 'utf8'));
  if (p.name !== '@knolo/core' || p.license !== 'Apache-2.0') throw Error('Review new dependency: ' + p.name);
  licenses.push(p.name + ' ' + p.version);
}
if (licenses.length !== 4) throw Error('Expected the rule reader and three Cortex readers');
const notice = await readFile('lab/NOTICE', 'utf8');
const license = await readFile('LICENSE', 'utf8');
await writeFile(join(out, 'licenses.txt'), [
  'ProofShip · Apache-2.0', 'Includes bundled and minified modules from ' + licenses.join(', '),
  'and the unmodified V4 example record from Knolo Core, commit 97292b8797ca248dbdace958f6fbc1118e253492.',
  'https://github.com/HiveForensics-AI/knolo-core/pull/2700', notice, license,
].join('\n'));
for (const file of ['index.html', 'lab.css']) await copyFile(join('lab', file), join(out, file));

// Keep the original handoff usable offline. Its evidence links on Pages open the public source.
const source = 'https://github.com/chawanzhen/ProofShip/blob/main/';
const handoff = (await readFile('index.html', 'utf8'))
  .replaceAll(/href="(?!#|https?:)/g, 'href="' + source)
  .replaceAll(".href = 'examples/", ".href = '" + source + 'examples/')
  .replace('href="#top"', 'href="../"');
await writeFile(join(out, 'handoff/index.html'), handoff);
console.log('Built ' + out + ' with ' + licenses.join(', '));
