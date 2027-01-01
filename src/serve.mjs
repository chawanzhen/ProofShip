import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspect, MAX_ARCHIVE } from './inspect.mjs';

class UploadError extends Error {}
const sizeMessage = 'Archive exceeds 32 MiB.';

async function* boundedBody(req) {
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    if ((bytes += chunk.length) > MAX_ARCHIVE) throw new UploadError(sizeMessage);
    yield chunk;
  }
}

async function upload(req, query) {
  const [format, duplicate] = query.getAll('format');
  const required = query.getAll('required');
  if (duplicate !== undefined || !['tgz', 'zip', 'whl'].includes(format))
    throw new UploadError('Expected a TGZ, ZIP or WHL archive.');
  if (format !== 'tgz' && !required.some(path => path.trim()))
    throw new UploadError('Enter at least one required path.');
  if (Number(req.headers['content-length']) > MAX_ARCHIVE) throw new UploadError(sizeMessage);

  const dir = await mkdtemp(join(tmpdir(), 'proofship-upload-'));
  try {
    const file = join(dir, 'archive.' + format);
    await writeFile(file, boundedBody(req), { flag: 'wx' });
    return await inspect(file, { format, required });
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function serve() {
  const assets = new Map();
  for (const [name, type] of [
    ['index.html', 'text/html'],
    ['style.css', 'text/css'],
    ['viewer.js', 'text/javascript'],
  ]) {
    const body = await readFile(new URL('../inspect/' + name, import.meta.url));
    assets.set(name === 'index.html' ? '/' : '/' + name, { type, body });
  }

  const server = createServer({ joinDuplicateHeaders: true }, async (req, res) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'",
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    function fail(status, message) {
      res.writeHead(status, { Connection: 'close' });
      res.end(JSON.stringify({ verdict: 'ERROR', message }));
    }
    const host = '127.0.0.1:' + req.socket.localPort;
    if (req.headers.host !== host || (req.method === 'POST' && req.headers.origin !== 'http://' + host))
      return fail(403, 'Use the local ProofShip viewer.');

    const [path] = req.url.split('?', 1);
    if (req.method === 'GET' && assets.has(path)) {
      const { type, body } = assets.get(path);
      res.setHeader('Content-Type', type + '; charset=utf-8');
      return res.end(body);
    }
    if (req.method !== 'POST' || path !== '/inspect') return fail(404, 'Not found.');
    try {
      const query = new URLSearchParams(req.url.slice(path.length));
      res.end(JSON.stringify(await upload(req, query)));
    } catch (error) {
      fail(
        400,
        error instanceof UploadError
          ? error.message
          : 'Could not inspect the archive. Check the format and required paths.',
      );
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}
