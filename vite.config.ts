import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import codspeed from '@codspeed/vitest-plugin';
import { configDefaults, defineConfig } from 'vitest/config';
import { Sequencer } from './test/sequencer';

const root = fileURLToPath(new URL('.', import.meta.url));

const isBuildingDemo = process.env.BUILD_DEMO === 'true';
const isBuildingServer = process.env.BUILD_SERVER === 'true';
const isBuildingLocal = process.env.BUILD_LOCAL === 'true';
// `vitest bench`: its Vite mode is `test`, like the tests'.
const isBenching = process.argv[2] === 'bench';

// Four builds share this file:
// - default: the browser client (dist/index.js)
// - BUILD_LOCAL: the same-browser host (dist/local.js). Built apart from the client so
//   neither carries the other's code in a shared chunk; both are size-gated by scripts/size.mjs
// - BUILD_SERVER: the Node WebSocket adapter, its CLI and the ws-free room entry (dist/room.js)
// - BUILD_DEMO: the static demo deployed to gh-pages
const libBuild = {
  lib: {
    entry: {
      [isBuildingLocal ? 'local' : 'index']: resolve(
        root,
        isBuildingLocal ? 'src/local/index.ts' : 'src/client/index.ts',
      ),
    },
    formats: ['es' as const],
  },
  emptyOutDir: false,
  target: 'es2022',
  // Terser leaves room in the gzip budgets for both browser libraries.
  minify: 'terser' as const,
  terserOptions: { compress: { passes: 2 } },
  // Vite keeps whitespace in ES library output; ship it fully minified.
  rolldownOptions: {
    // The caves' chunks of the local host use much of what the room does. Its entry keeps that code and
    // exports it to them (names of the build's own beside localSocket()), rather than leave most of itself in a
    // shared chunk whose constants are read across files: 8.9 KB gzip less (2026-12-28).
    ...(isBuildingLocal ? { preserveEntrySignatures: 'allow-extension' as const } : {}),
    output: { minify: true },
  },
};

const serverBuild = {
  ssr: true,
  emptyOutDir: false,
  target: 'node20',
  rollupOptions: {
    input: {
      server: resolve(root, 'src/server/index.ts'),
      cli: resolve(root, 'src/server/cli.ts'),
      room: resolve(root, 'src/room/index.ts'),
    },
    external: ['ws', /^node:/],
    output: { format: 'es' as const, entryFileNames: '[name].js' },
  },
};

const demoBuild = {
  outDir: resolve(root, 'dist-demo'),
  emptyOutDir: true,
  target: 'es2022',
};

const projects = [
  {
    extends: true as const,
    test: {
      name: 'drawn',
      include: ['src/client/**/*.test.ts', 'demo/**/*.test.ts'],
      setupFiles: ['test/drawn.ts', 'test/gen.ts'],
    },
  },
  {
    extends: true as const,
    test: {
      name: 'plain',
      include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs', 'scripts/**/*.test.ts'],
      exclude: [...configDefaults.exclude, 'src/client/**'],
      setupFiles: ['test/gen.ts'],
    },
  },
];

// `vitest bench` runs without projects: CodSpeed's plugin does not reach a project's workers, which
// then time the benchmarks with Vitest's own runner and send CodSpeed an empty report (2026-12-23).
const bench = {
  setupFiles: ['test/drawn.ts', 'test/gen.ts'],
  benchmark: { include: ['bench/**/*.bench.ts'] },
};

export default defineConfig({
  // The demo's local rooms are per build (demo/main.ts).
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  root: isBuildingDemo ? resolve(root, 'demo') : root,
  base: isBuildingDemo ? '/tiny-fps/' : undefined,
  build: isBuildingDemo ? demoBuild : isBuildingServer ? serverBuild : libBuild,
  // CodSpeed's instruments for `vitest bench` (bench/); the plugin applies only in benchmark mode.
  plugins: [codspeed()],
  test: {
    root,
    environment: 'node',
    // The classes' models, the weapons' code and survival's in their registries before every file
    // (test/classes.ts, test/weapons.ts, test/survival.ts) and the maps' generators (test/gen.ts):
    // the game loads them on demand. `vitest --changed` counts a setup's imports as each of its
    // tests': with one setup for all, a pull request on any character ran every file (2026-12-23).
    // So the simulation's and the scripts' tests, which draw nothing, load the generators alone; the
    // few of them that reach the renderer import test/drawn.ts.
    ...(isBenching ? bench : { projects }),
    // The moon's scenery is built whole in several tests: seconds each on a CI runner, past the default 5 s.
    // A runner's four workers share its four vCPUs: a 20 s test there took 32 s on a busy run.
    testTimeout: 60_000,
    // Shards by each file's time (test/durations.json), not by a hash of its path.
    sequence: { sequencer: Sequencer },
    // `vitest --changed` (pull requests in CI) runs only the files whose import graph reaches a
    // changed file. A change to one of these runs every file: the first three are Vitest's
    // defaults, the rest decide how every test runs without being imported by one.
    forceRerunTriggers: [
      '**/package.json/**',
      '**/vitest.config.*/**',
      '**/vite.config.*/**',
      '**/package-lock.json/**',
      '**/.nvmrc/**',
      '**/tsconfig.json/**',
      '**/test/sequencer.ts/**',
      '**/test/drawn.ts/**',
      '**/test/classes.ts/**',
      '**/test/weapons.ts/**',
      '**/test/survival.ts/**',
      '**/.github/workflows/ci.yml/**',
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'json'],
    },
  },
});
