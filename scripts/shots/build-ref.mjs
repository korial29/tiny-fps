// Builds the shots page of the checkout it runs in (cwd) into a folder: `node build-ref.mjs <outDir> [demo/<page>.html]`.
// Run by ref.mjs in a temporary worktree of the reference commit, which has the page copied in.
import { resolve } from 'node:path';
import { build } from 'vite';

const [outDir, page = 'demo/shots.html'] = process.argv.slice(2);
const root = process.cwd();
await build({
  root: resolve(root, 'demo'),
  configFile: false,
  logLevel: 'warn',
  base: './',
  define: { __BUILD__: JSON.stringify('shots') },
  build: {
    outDir: resolve(outDir),
    emptyOutDir: true,
    // The page awaits the lazy chunks at its top level.
    target: 'esnext',
    rollupOptions: { input: resolve(root, page) },
  },
});
