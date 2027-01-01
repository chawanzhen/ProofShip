import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { snapshot, validateFiles } from './payload.mjs';

const SCHEMA = 'proofship.evidence.v1';
const digest = data => createHash('sha256').update(data).digest('hex');
const isId = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);

export async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function readJSON(path, limit) {
  const info = await lstat(path);
  if (!info.isFile() || info.size > limit) throw Error('Expected a bounded regular JSON file.');
  const bytes = await readFile(path);
  return { value: JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')), sha256: digest(bytes) };
}

export async function recipeAt(path) {
  const absolute = resolve(path);
  const { value, sha256 } = await readJSON(absolute, 65536);
  const dir = await realpath(dirname(absolute));
  if (
    !Array.isArray(value?.inputs) ||
    !value.inputs.length ||
    value.inputs.length > 256 ||
    Object.keys(value).some(k => !['inputs', 'test', 'build', 'smoke'].includes(k))
  )
    throw Error('Recipe requires inputs, test, build and optionally smoke.');
  for (const name of value.inputs) {
    if (
      typeof name !== 'string' ||
      /[\\:\x00-\x1f]/.test(name) ||
      name.split('/').some(p => !p || p === '.' || p === '..')
    )
      throw Error('Use explicit project-relative input paths without dot segments.');
    let prefix = dir;
    for (const part of name.split('/')) {
      prefix = join(prefix, part);
      if ((await lstat(prefix)).isSymbolicLink()) throw Error('A declared input is a link.');
    }
  }
  for (const key of ['test', 'build', 'smoke']) {
    if (key === 'smoke' && !Object.hasOwn(value, key)) continue;
    const cmd = value[key];
    if (
      !Array.isArray(cmd) ||
      !cmd.length ||
      !cmd[0] ||
      cmd.some(a => typeof a !== 'string' || a.includes('\0')) ||
      (key !== 'test' && !cmd.slice(1).includes('{out}'))
    )
      throw Error('Expected argv for ' + key + '; build and smoke need a separate {out} argument.');
    // Catch directly named scripts. Imports, lockfiles and configuration still
    // need to be declared by the recipe author.
    for (const arg of cmd) {
      if (!/\.(?:[cm]?[jt]s|py|sh|ps1|rb)$/i.test(arg) || arg.startsWith('-')) continue;
      const name = relative(dir, resolve(dir, arg)).split(sep).join('/');
      if (!value.inputs.some(input => name === input || name.startsWith(input + '/')))
        throw Error('Include the script in recipe inputs: ' + name);
    }
  }
  return { dir, absolute, sha256, ...value };
}

export async function inputsFor(recipe) {
  const files = [];
  for (const name of recipe.inputs) {
    const tree = await snapshot(name, { raw: true, inputRoot: recipe.dir });
    files.push(...tree.files);
  }
  files.sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  return { sha256: validateFiles(files), files };
}

// Only record and rebuild execute the caller's explicit, trusted recipe.
// Evidence carries neither shell commands nor their raw output.
async function execute(step, args, recipe, out) {
  const [exe, ...argv] = args.map(arg => (arg === '{out}' ? out : arg));
  const child = spawn(exe === 'node' ? process.execPath : exe, argv, {
    cwd: recipe.dir,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
    windowsHide: true,
  });
  const streams = [child.stdout, child.stderr].map(pipe => {
    const hash = createHash('sha256');
    pipe.on('data', chunk => {
      hash.update(chunk);
      process.stderr.write(chunk);
    });
    return hash;
  });
  const code = await new Promise((ok, fail) => {
    child.once('error', fail);
    child.once('close', (code, signal) =>
      code === 0 ? ok(code) : fail(Error(step + ' failed (' + (signal ?? code) + '). No evidence issued.')),
    );
  });
  return { step, exitCode: code, stdout: streams[0].digest('hex'), stderr: streams[1].digest('hex') };
}

export async function record(recipePath, destination) {
  const recipe = await recipeAt(recipePath);
  const dest = resolve(destination);
  const inputs = await inputsFor(recipe);
  function assertOutsideInputs(target) {
    for (const name of recipe.inputs) {
      const rel = relative(join(recipe.dir, name), target);
      if (!rel || (!rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel)))
        throw Error('Put the output outside the declared inputs.');
    }
  }
  assertOutsideInputs(dest);
  assertOutsideInputs(join(await realpath(dirname(dest)), basename(dest)));
  // A new directory prevents stale files from an earlier build being reused.
  await mkdir(dest);
  const out = join(dest, 'payload');
  const runs = [await execute('source', recipe.test, recipe, out)];
  async function stable() {
    const now = await recipeAt(recipePath);
    if (now.sha256 !== recipe.sha256 || (await inputsFor(now)).sha256 !== inputs.sha256)
      throw Error('Inputs or recipe changed during the run. Repeat from a stable workspace.');
  }
  await stable();
  await mkdir(out);
  runs.push(await execute('build', recipe.build, recipe, out));
  await stable();
  const payload = await snapshot(out);
  if (payload.kind !== 'directory') throw Error('Build must produce a directory.');
  if (recipe.smoke) {
    runs.push(await execute('artifact', recipe.smoke, recipe, out));
    await stable();
    const after = await snapshot(out);
    if (after.kind !== 'directory' || after.sha256 !== payload.sha256)
      throw Error('Smoke check changed the payload.');
  }
  const body = {
    schema: SCHEMA,
    recipeSha256: recipe.sha256,
    inputs,
    payload,
    runs,
    runtime: { node: process.version, platform: process.platform, arch: process.arch },
  };
  const bytes = JSON.stringify(body, null, 2) + '\n';
  const evidence = join(dest, 'evidence.json');
  await writeFile(evidence, bytes, { flag: 'wx' });
  return { evidence, pin: digest(bytes), payloadSha256: payload.sha256, checks: runs.map(r => r.step) };
}

export async function evidenceAt(path) {
  const { value: v, sha256 } = await readJSON(path, 48 * 1024 * 1024);
  if (
    v?.schema !== SCHEMA ||
    !isId(v.recipeSha256) ||
    v.payload?.kind !== 'directory' ||
    !Array.isArray(v.runs) ||
    ![2, 3].includes(v.runs.length) ||
    v.runs.some((run, i) => run?.step !== ['source', 'build', 'artifact'][i]) ||
    v.runs.some(r => r.exitCode !== 0 || !isId(r.stdout) || !isId(r.stderr)) ||
    validateFiles(v.inputs.files) !== v.inputs.sha256 ||
    validateFiles(v.payload.files) !== v.payload.sha256
  )
    throw Error('Malformed evidence or inconsistent file manifest.');
  return { body: v, pin: sha256 };
}
