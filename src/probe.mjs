import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

// Eval anchors both loaders at the consumer's cwd. Only stdin carries contract data.
const worker = String.raw`
import { readFileSync, writeSync } from 'node:fs';
import { createRequire, isBuiltin, registerHooks } from 'node:module';
import { isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual, types } from 'node:util';

for (const key of Object.keys(process.env)) delete process.env[key];
const { id, specifier, check, checks, sites } = JSON.parse(readFileSync(0, 'utf8'));
const edges = new Set();
if (sites) Object.defineProperty(globalThis, '__proofshipTrace13', {
  value(index, value) {
    if (Number.isInteger(index) && index >= 0 && index < sites) edges.add(2 * index + Number(!!value));
    return value;
  },
});
const root = process.cwd();
registerHooks({
  resolve(request, context, next) {
    const result = next(request, context);
    if (result.url.startsWith('node:')) return result;
    const path = relative(root, fileURLToPath(result.url));
    if (isAbsolute(path) || path === '..' || path.startsWith('..' + sep))
      throw Error('Module resolved outside the temporary consumer.');
    return result;
  },
});

function preview(value) {
  try {
    const json = JSON.stringify(value);
    if (json?.length > 1024) return '<large ' + typeof value + '>';
    if (json) {
      const snapshot = JSON.parse(json);
      if (isDeepStrictEqual(snapshot, value)) return snapshot;
    }
  } catch {}
  return '<non-JSON ' + typeof value + '>';
}

function observe(value) {
  try {
    let budget = 8192;
    function validate(item) {
      budget -= 1 + (typeof item === 'string' ? item.length : 0);
      if (budget < 0) throw RangeError();
      if (item && typeof item === 'object') {
        const array = Array.isArray(item);
        if (array && item.length > budget) throw RangeError();
        for (const name of Reflect.ownKeys(item)) {
          if (array && name === 'length') continue;
          const field = Object.getOwnPropertyDescriptor(item, name);
          if (typeof name !== 'string' || !field.enumerable || !Object.hasOwn(field, 'value'))
            throw TypeError();
          if (!array) budget -= name.length;
          validate(field.value);
        }
      }
    }
    validate(value);
    const json = JSON.stringify(value);
    if (json && Buffer.byteLength(json) <= 8192) {
      const snapshot = JSON.parse(json);
      if (isDeepStrictEqual(snapshot, value)) return { status: 'PASS', value: snapshot };
    }
  } catch {}
  return { status: 'FAIL', code: 'UNSUPPORTED_RESULT', message: 'Expected lossless JSON up to 8 KiB.' };
}

async function probe(check) {
  const pass = { status: 'PASS' };
  let code = 'LOAD_ERROR';
  try {
    if (isBuiltin(specifier)) throw Error('Package name resolves to a Node built-in.');
    const loaded = check.mode === 'import'
      ? await import(specifier) : createRequire(import.meta.url)(specifier);
    if (check.surface) {
      const value = [];
      if (typeof loaded === 'function') value.push({ arity: loaded.length });
      for (const key of Object.keys(loaded ?? {}).sort()) {
        const fn = Object.getOwnPropertyDescriptor(loaded, key)?.value;
        if (typeof fn !== 'function') continue;
        if (!key.trim() || key.length > 100)
          return { status: 'FAIL', code: 'SURFACE_LIMIT' };
        value.push({ export: key, arity: fn.length });
        // Retain an overflow entry so partial discovery always blocks publication.
        if (value.length === 81) break;
      }
      return { ...pass, value };
    }
    if (check.setup) {
      code = 'SETUP_ERROR';
      const { property, from } = check.setup;
      const settings = await import(specifier + from.slice(1));
      const field = Object.getOwnPropertyDescriptor(loaded.default, property);
      if (!field?.writable || !Object.hasOwn(settings, 'default')) throw Error('Expected a writable own setting and a default import.');
      loaded.default[property] = settings.default;
      code = 'LOAD_ERROR';
    }
    let owner = loaded;
    if (check.receiver === 'default')
      owner = loaded != null && Object.hasOwn(loaded, 'default') ? loaded.default : undefined;
    const keys = checks && check.inverse !== undefined ? [check.export, check.inverse] : [check.export];
    let args = check.args;
    for (const [to, from] of check.aliases ?? []) args[to] = args[from];
    let actual;
    for (const [i, key] of keys.entries()) {
      if (key !== undefined && (owner == null || !Object.hasOwn(owner, key)))
        return { status: 'FAIL', code: 'MISSING_EXPORT', message: 'Missing own export.' };
      if (!args && !check.callable) return pass;
      code = 'CALL_ERROR';
      const fn = key === undefined ? owner : owner[key];
      if (typeof fn !== 'function')
        return { status: 'FAIL', code: 'NOT_CALLABLE', message: 'Expected a function.' };
      if (!args) return pass;
      const result = Reflect.apply(fn, check.receiver ? owner : undefined, args);
      const native = types.isPromise(result);
      const then = !native && result?.then;
      const asyncResult = native || typeof then === 'function';
      pass[i ? 'inverseReturns' : 'returns'] = asyncResult ? 'promise' : 'sync';
      // Only a synchronous contract observes the value before queued microtasks.
      if (native) actual = await result;
      else if (asyncResult) actual = await { then: (...callbacks) => Reflect.apply(then, result, callbacks) };
      else {
        if (check.returns !== 'sync') await null;
        actual = result;
      }
      args = [actual];
    }
    if (!checks && check.returns && check.returns !== pass.returns) return {
      status: 'FAIL', code: 'WRONG_RETURN_KIND', message: 'Return kind differs from the contract.',
      returns: pass.returns, expected: check.returns,
    };
    if (check.project === 'isoDate') {
      if (!types.isDate(actual) || !Number.isFinite(actual.getTime()))
        return { status: 'FAIL', code: 'WRONG_RESULT_SHAPE', message: 'Expected a valid Date.' };
      actual = actual.toISOString();
    }
    if (check.project === 'version') {
      const version = actual !== null && typeof actual === 'object' && Object.hasOwn(actual, 'version') && actual.version;
      if (typeof version !== 'string')
        return { status: 'FAIL', code: 'WRONG_RESULT_SHAPE', message: 'Expected an object with an own version string.' };
      actual = version;
    }
    if (checks) return { ...pass, ...observe(actual) };
    if (isDeepStrictEqual(actual, check.equals)) return pass;
    return {
      status: 'FAIL', code: 'WRONG_RESULT', message: 'Result differs from the contract.',
      actual: preview(actual), expected: preview(check.equals),
    };
  } catch (error) {
    let message;
    try {
      message = [error?.code, error?.message ?? error].join(' ')
        .replaceAll(pathToFileURL(root).href, '<consumer>').replaceAll(root, '<consumer>')
        .replace(/[\x00-\x1f\x7f]+/g, ' ').trim().slice(0, 320);
    } catch {}
    return { status: 'FAIL', code, message: message || 'Package threw an exception.' };
  }
}

let result;
if (checks) {
  result = [];
  for (const row of checks) {
    if (sites) edges.clear();
    const observation = await probe(row);
    result.push(sites ? { ...observation, edges: [...edges] } : observation);
  }
} else result = await probe(check);
writeSync(3, JSON.stringify({ id, result }));
`;

function validObservations(result, checks) {
  const kind = value => value === 'sync' || value === 'promise';
  return Array.isArray(result) && result.length === checks.length && result.every((row, i) => {
    if (row?.status === 'FAIL') return typeof row.code === 'string';
    return row?.status === 'PASS' && Object.hasOwn(row, 'value') === !!checks[i].args &&
      (!checks[i].args || kind(row.returns)) && (!checks[i].inverse || kind(row.inverseReturns));
  });
}

function execute(root, specifier, request) {
  const id = randomUUID();
  const child = spawnSync(process.execPath, [
    '--max-old-space-size=96', '--permission', '--allow-fs-read=' + root,
    '--no-global-search-paths', '--input-type=module', '--eval', worker,
  ], {
    cwd: root, env: { PATH: '', NODE_V8_COVERAGE: '' }, windowsHide: true,
    input: JSON.stringify({ id, specifier, ...request }), encoding: 'utf8',
    stdio: ['pipe', 'ignore', 'ignore', 'pipe'], maxBuffer: (request.checks ? 768 : 64) * 1024,
    timeout: 10_000, killSignal: 'SIGKILL',
  });
  if (child.error?.code === 'ETIMEDOUT')
    return { status: 'FAIL', code: 'TIMEOUT', message: 'Consumer did not finish within 10 seconds.' };
  if (child.error)
    return { status: 'FAIL', code: 'PROBE_ERROR', message: 'Consumer process error: ' + child.error.code };
  if (child.status === 0) {
    try {
      const { id: received, result } = JSON.parse(child.output[3]);
      if (received === id && (request.checks ? validObservations(result, request.checks)
          : ['PASS', 'FAIL'].includes(result?.status))) return result;
    } catch {}
  }
  return { status: 'FAIL', code: 'EARLY_EXIT', message: 'Consumer exited without a valid result.' };
}

export async function runProbe(root, name, check) {
  return execute(root, name + (check.subpath ?? '.').slice(1), { check });
}

export function traceBatch(root, name, checks, sites) {
  const rows = execute(root, name, { checks, sites });
  if (!Array.isArray(rows) || !rows.every(row => Array.isArray(row.edges) && row.edges.length <= 2 * sites &&
    row.edges.every(n => Number.isInteger(n) && n >= 0 && n < 2 * sites))) return [];
  return rows;
}

export function discover(root, name, modes) {
  return modes.flatMap(mode => {
    const { value, status } = execute(root, name, { check: { mode, surface: true } });
    if (status !== 'PASS' || !Array.isArray(value) || value.length > 81 ||
        !value.every(v => Number.isSafeInteger(v?.arity) && v.arity >= 0 &&
          (v.export === undefined ? mode === 'require' : typeof v.export === 'string' && v.export.trim())))
      throw Error('Cannot establish the callable surface of the baseline.');
    return value.map(v => ({ mode, export: v.export, arity: v.arity }));
  });
}

function batch(root, name, checks) {
  try {
    const result = execute(root, name, { checks });
    return Array.isArray(result) ? result : checks.map(() => ({ ...result }));
  } catch {
    return checks.map(() => ({ status: 'FAIL', code: 'PROBE_ERROR' }));
  }
}

export async function runObservations(root, name, checks) {
  if (!checks.some(row => row.setup)) return batch(root, name, checks);
  const plain = checks.filter(row => !row.setup);
  const results = plain.length ? batch(root, name, plain) : [];
  let i = 0;
  return checks.map(row => row.setup ? batch(root, name, [row])[0] : results[i++]);
}
