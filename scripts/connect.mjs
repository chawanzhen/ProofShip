import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = [
  ...['action.yml', 'LICENSE', 'dist/proofship.cjs', 'dist/THIRD-PARTY.txt']
    .map(file => [file, '.github/actions/proofship/' + file]),
  ...['rules.v5', 'pin.json', 'smoke.json', 'publish.json', 'verification.json']
    .map(file => ['knolo/runtime-proof/' + file, '.github/actions/proofship/knolo/runtime-proof/' + file]),
  ...['SKILL.md', 'agents/openai.yaml']
    .map(file => ['integrations/codex/proofship/' + file, '.agents/skills/proofship/' + file]),
  ['integrations/claude/proofship/SKILL.md', '.claude/skills/proofship/SKILL.md'],
];

async function existing(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function connect(args) {
  if (args.length !== 1 || !args[0]) throw Error('Usage: node scripts/connect.mjs <project-directory>');
  const project = await realpath(args[0]);
  if (!(await lstat(project)).isDirectory()) throw Error('Expected an existing project directory.');
  const pending = [];
  for (const [source, destination] of files) {
    let parent = project;
    for (const name of dirname(destination).split(/[\\/]/)) {
      parent = join(parent, name);
      const dir = await existing(parent);
      if (dir && !dir.isDirectory()) throw Error('Expected a directory, not a link or file: ' + parent);
    }
    const target = join(project, destination);
    const bytes = await readFile(join(root, source));
    const info = await existing(target);
    if (!info) pending.push({ target, bytes });
    else if (!info.isFile() || !bytes.equals(await readFile(target)))
      throw Error('Refusing to overwrite ' + target);
  }
  for (const { target, bytes } of pending) {
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes, { flag: 'wx' });
  }
  console.log('ProofShip in', project, '| added', pending.length, '| unchanged', files.length - pending.length);
  console.log('No workflows changed. Add a ./.github/actions/proofship step before release.');
}

connect(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
