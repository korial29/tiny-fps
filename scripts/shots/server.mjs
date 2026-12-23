// The two ways the harness serves the shots page: Vite's dev server on the worktree (fast, HMR on a
// data.ts edit) and a plain static server over a built folder (the cached reference build).
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const ready = async (url, gone) => {
  for (let i = 0; i < 300 && !gone(); i++) {
    try {
      if ((await fetch(url)).ok) {
        return;
      }
    } catch {
      // not listening yet
    }
    await sleep(200);
  }
  throw new Error(`${url} never answered`);
};

/**
 * Starts `vite demo` in `root` on `port`, ready once `page` answers; resolves to { url, stop }.
 * Rejects when something listens there already: a server another run left, often another
 * worktree's, would answer for ours and its tree be drawn (the classic Landfall came in place of
 * its open map so, 2026-12-23).
 */
export const startVite = async (root, port, page = 'shots.html') => {
  const url = `http://127.0.0.1:${port}`;
  const taken = await fetch(url).then(
    () => true,
    () => false,
  );
  if (taken) {
    throw new Error(`a server already listens on port ${port}: stop it or pick another --port`);
  }
  const proc = spawn(
    join(root, 'node_modules/.bin/vite'),
    [
      'demo',
      '--config',
      'vite.config.ts',
      '--port',
      String(port),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    { cwd: root, stdio: 'ignore' },
  );
  let gone = false;
  proc.once('error', () => (gone = true));
  proc.once('exit', () => (gone = true));
  await ready(`${url}/${page}`, () => gone);
  if (gone) {
    throw new Error(`Vite did not start on port ${port}`);
  }
  return { url, stop: () => proc.kill('SIGKILL') };
};

/** Serves the built folder `dir` on `port`; resolves to { url, stop }. */
export const serveStatic = async (dir, port) => {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(dir, path.endsWith('/') ? `${path}index.html` : path);
    if (!file.startsWith(dir) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${port}`, stop: () => server.close() };
};
