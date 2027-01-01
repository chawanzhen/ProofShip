import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { isBuiltin } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { namespace } from './payload.mjs';
import { runProbe } from './probe.mjs';

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const only = (value, fields) => object(value) && Object.keys(value).every(k => fields.includes(k));
const segment = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

export async function readChecks(file) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > 65536) throw Error('Expected a regular contract file up to 64 KiB.');
  const bytes = await readFile(file);
  const contract = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes), (_, value) => {
    if (typeof value === 'number' && (!Number.isFinite(value) || Object.is(value, -0)))
      throw Error('Use finite JSON numbers that round-trip without a sign change.');
    if (Number.isInteger(value) && !Number.isSafeInteger(value))
      throw Error('Unsafe integer in contract or suite. Use a string for integers outside ±9007199254740991.');
    return value;
  });
  return { contract, hash: createHash('sha256').update(bytes).digest('hex') };
}

export function validateChecks(checks, suite = false, adaptive = false) {
  const limit = suite ? (adaptive ? 320 : 80) : 12;
  if (!Array.isArray(checks) || checks.length < 1 || checks.length > limit)
    throw Error('Supply 1 to ' + limit + ' checks.');
  const fields = ['mode', 'export', 'args', 'aliases', 'equals', 'receiver', 'returns', 'project', 'callable', 'setup',
    ...(suite ? ['source', 'inverse'] : ['subpath'])];
  for (const [index, check] of checks.entries()) {
    const invalid = () => Error('Invalid check ' + (index + 1) + '.');
    if (!only(check, fields)) throw invalid();
    const { mode, subpath = '.', export: key, args, inverse, source, receiver, returns, project } = check;
    if (mode !== 'import' && mode !== 'require') throw invalid();
    if (subpath !== '.' && (typeof subpath !== 'string' || !subpath.startsWith('./') ||
        !subpath.slice(2).split('/').every(s => segment.test(s)))) throw invalid();
    if (key !== undefined && (typeof key !== 'string' || !key.trim())) throw invalid();
    if (check.callable !== undefined && (check.callable !== true || args || (mode === 'import' && key === undefined))) throw invalid();
    if (args !== undefined && (!Array.isArray(args) || (mode === 'import' && key === undefined))) throw invalid();
    if (check.aliases !== undefined) {
      if (!args || !Array.isArray(check.aliases) || !check.aliases.length) throw invalid();
      const destinations = new Set();
      let previous = -1;
      for (const pair of check.aliases) {
        if (!Array.isArray(pair) || pair.length !== 2) throw invalid();
        const [to, from] = pair;
        if (!Number.isInteger(to) || !Number.isInteger(from) || from < 0 || from >= to || to >= args.length ||
            to <= previous || destinations.has(from) || !args[from] || typeof args[from] !== 'object' ||
            !isDeepStrictEqual(args[to], args[from])) throw invalid();
        destinations.add(to);
        previous = to;
      }
    }
    if (receiver !== undefined && (!args || key === undefined || !['module', 'default'].includes(receiver))) throw invalid();
    if (check.setup !== undefined) {
      const setup = check.setup;
      if (!only(setup, ['property', 'from', 'export']) || !args || mode !== 'import' ||
          !(receiver === 'default' || (key === 'default' && !receiver)) || subpath !== '.' || inverse !== undefined ||
          setup.export !== 'default' || typeof setup.from !== 'string' || !setup.from.startsWith('./') ||
          !setup.from.slice(2).split('/').every(s => segment.test(s)) ||
          typeof setup.property !== 'string' || !/^[$A-Za-z_][$\w]*$/.test(setup.property) ||
          ['__proto__', 'prototype', 'constructor'].includes(setup.property)) throw invalid();
    }
    if (returns !== undefined && (!args || !['sync', 'promise'].includes(returns))) throw invalid();
    if (project !== undefined && (!args || !['version', 'isoDate'].includes(project) || inverse !== undefined ||
        (Object.hasOwn(check, 'equals') && typeof check.equals !== 'string'))) throw invalid();
    if (args === undefined && Object.hasOwn(check, 'equals')) throw invalid();
    if (!suite && args !== undefined && !Object.hasOwn(check, 'equals')) throw invalid();
    if (suite && (typeof source !== 'string' || !source.trim())) throw invalid();
    if (inverse !== undefined && (typeof inverse !== 'string' || !inverse.trim() ||
        args?.length !== 1 || typeof args[0] !== 'string' || check.equals !== args[0])) throw invalid();
  }
}

async function readContract(file, name) {
  const { contract, hash } = await readChecks(file);
  if (!only(contract, ['package', 'checks']) || contract.package !== name)
    throw Error('Contract must name the exact package and its checks.');
  const { checks } = contract;
  validateChecks(checks);
  return { checks, hash };
}

export function unsupportedReason({ manifest, files }) {
  const { name } = manifest;
  const parts = name.split('/');
  if (name.length > 214 || isBuiltin(name) ||
      !(parts.length === 1 ? segment.test(name) :
        parts.length === 2 && name.startsWith('@') && segment.test(parts[0].slice(1)) && segment.test(parts[1])))
    throw Error('Expected a portable npm package name.');
  namespace()(name, 0, true);
  if (Number(process.versions.node.split('.')[0]) < 24) return 'Runtime checks require Node 24+.';
  if (['dependencies', 'optionalDependencies', 'peerDependencies'].some(
    key => key in manifest && (!object(manifest[key]) || Object.keys(manifest[key]).length)) ||
    [...files.keys(), name].some(p => p.split('/').some(s => /^node_modules$/i.test(s))))
    return 'Use a self-contained package. Runtime checks do not install or borrow dependencies.';
}

export async function withConsumer({ manifest: { name }, files }, run) {
  const root = await mkdtemp(join(tmpdir(), 'proofship-runtime-'));
  try {
    // Materialize only the regular files from the same validated bytes used for the digest.
    const dir = join(root, 'node_modules', name);
    for (const [path, bytes] of files) {
      const destination = join(dir, path);
      await mkdir(dirname(destination), { recursive: true });
      await writeFile(destination, bytes, { flag: 'wx' });
    }
    return await run(root, name);
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function runContract(file, npm) {
  const { checks, hash } = await readContract(file, npm.manifest.name);
  const runtime = { node: process.version, contractSha256: hash, checks: [] };
  const message = unsupportedReason(npm);
  if (message) return { verdict: 'UNVERIFIED', message, runtime };
  return withConsumer(npm, async (root, name) => {
    for (const check of checks) {
      const result = await runProbe(root, name, check);
      const { mode, subpath, export: key } = check;
      runtime.checks.push({ mode, subpath, export: key, ...result });
      if (result.status !== 'PASS') return { verdict: 'FAILED', runtime };
    }
    return { verdict: 'PASSED', runtime };
  });
}
