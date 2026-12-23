// The harness's Vite (server.mjs): never another server's pages in place of the worktree's.
import { createServer } from 'node:http';
import { expect, it } from 'vitest';
import { startVite } from './server.mjs';

it('refuses a port where a server answers already, another worktree’s say', async () => {
  const other = createServer((_, res) => res.end('another tree'));
  await new Promise(r => other.listen(0, '127.0.0.1', r));
  try {
    const { port } = other.address();
    await expect(startVite(process.cwd(), port)).rejects.toThrow(`listens on port ${port}`);
  } finally {
    await new Promise(r => other.close(r));
  }
});
