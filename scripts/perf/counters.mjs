// `npm run perf -- --counters`: the GPU work of a frame at each spot of the sweep (draws, vertices,
// useProgram calls, bytes sent to buffers, texture uploads), counted on the perf page frozen
// (demo/perf-freeze.ts) in headless Chrome on SwiftShader: no GPU, no timer, the same numbers at
// every run and on every machine. They are compared with src/client/perf/counters.data.ts by
// src/client/perf/counters.test.ts, which this run starts on the numbers it wrote. See
// docs/PERFORMANCE.md ("Guards in CI, no GPU").
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Browser } from '../shots/chrome.mjs';
import { startVite } from '../shots/server.mjs';
import { plan } from './spots.mjs';

/** The counters of a spot, in the table's order. */
export const COUNTERS = ['draws', 'verts', 'programs', 'bytes', 'textures'];
/** Frames counted at each spot, summed: work done every other frame shows. */
export const FRAMES = 4;
/** Chrome's flags: a small fixed window (SwiftShader fills every pixel on the CPU), muted. */
export const COUNTER_ARGS = [
  '--mute-audio',
  '--window-size=800,450',
  '--force-device-scale-factor=1',
];

/** The frozen page of `map` on the server at `url`: the classic render, as `npm run perf`'s default. */
export const countersUrl = (url, map) =>
  `${url}/perf.html?map=${map}&bots=9&mode=ctf&pixel=0&art=2&counters=1`;

/** The table's body in counters.data.ts's shape, `measured` being { 'map.spot': counts }. */
export const tableSource = measured =>
  Object.entries(measured)
    .map(([id, c]) => `  '${id}': { ${COUNTERS.map(k => `${k}: ${c[k]}`).join(', ')} },`)
    .join('\n');

/**
 * Counts every spot of the sweep `o` (args.mjs settle()) asks for, writes `<out>/counters.json` and
 * runs the comparison test on it; resolves to the test's exit status.
 */
export const runCounters = async (root, o) => {
  const t0 = Date.now();
  const groups = plan({ ...o, target: undefined });
  const out = resolve(root, o.out);
  const tmp = join(out, 'tmp');
  mkdirSync(tmp, { recursive: true });
  const server = await startVite(root, o.port, 'perf.html');
  const measured = {};
  try {
    for (const g of groups) {
      console.log(`counters: ${g.map}...`);
      const b = new Browser(tmp, o.port + 10, {
        angle: 'swiftshader',
        args: COUNTER_ARGS,
        restart: false,
      });
      try {
        await b.load(countersUrl(server.url, g.map), 240_000);
        await b.eval('perf.begin()', 240_000);
        for (const s of g.spots) {
          await b.eval(
            `perf.pin(${JSON.stringify({ eye: s.eye, at: s.at, runners: s.runners })})`,
            120_000,
          );
          const c = await b.eval(`perf.count(${FRAMES})`, 120_000);
          if (c.frames !== FRAMES) {
            throw new Error(`${g.map}.${s.name}: ${c.frames} frames drawn of ${FRAMES}`);
          }
          measured[`${g.map}.${s.name}`] = Object.fromEntries(COUNTERS.map(k => [k, c[k]]));
        }
        await b.eval('perf.stop()', 30_000);
      } finally {
        await b.close();
      }
    }
  } finally {
    server.stop();
    rmSync(tmp, { recursive: true, force: true });
  }
  const file = join(out, 'counters.json');
  writeFileSync(file, `${JSON.stringify(measured, null, 1)}\n`);
  console.log(`\n${tableSource(measured)}\n\n${file} in ${Math.round((Date.now() - t0) / 1000)} s`);
  const test = spawnSync(
    join(root, 'node_modules/.bin/vitest'),
    ['run', 'src/client/perf/counters.test.ts'],
    { cwd: root, stdio: 'inherit', env: { ...process.env, PERF_COUNTERS: file } },
  );
  return test.status ?? 1;
};
