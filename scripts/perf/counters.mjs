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
/** Chrome's flags, muted. */
export const COUNTER_ARGS = [
  '--mute-audio',
  '--window-size=800,450',
  '--force-device-scale-factor=1',
];
/**
 * The page's size, set over DevTools: small (SwiftShader fills every pixel on the CPU) and the same on
 * every platform. A window's size alone gives a page of 800 x 363 on macOS; on Linux, unmeasured, it
 * may differ, the suspected cause of Seraphfall's vertices differing between the two (2026-12-18).
 */
export const VIEWPORT = { width: 800, height: 450 };
/** The one render mode counted: pixel art, the game's reference render (the user, 2026-12-18). */
export const MODES = ['pixel'];

/** The grain counted, set in the URL (?art=1 is Fine; options/pixel.ts PIXEL_SIZES), not left to a default. */
export const ART = 1;
/** The sun's shadows counted (?shadows=), the game's default, set in the URL as the grain is. */
export const SHADOWS = 'fine';

/** The frozen page of `map` in render `mode` on the server at `url` (pixel art at the Fine grain). */
export const countersUrl = (url, map, mode) =>
  `${url}/perf.html?map=${map}&bots=9&mode=ctf&pixel=${mode === 'pixel' ? 1 : 0}&art=${ART}&counters=1&aa=base&shadows=${SHADOWS}`;

/** The table in counters.data.ts's shape, `measured` being { mode: { 'map.spot': counts } }. */
export const tableSource = measured =>
  Object.entries(measured)
    .map(
      ([mode, spots]) =>
        `  ${mode}: {\n${Object.entries(spots)
          .map(([id, c]) => `    '${id}': { ${COUNTERS.map(k => `${k}: ${c[k]}`).join(', ')} },`)
          .join('\n')}\n  },`,
    )
    .join('\n');

/** The counts of each spot of `g` ({ map, spots }) in `mode`, in a fresh headless Chrome on SwiftShader. */
const countMap = async (tmp, url, g, mode, port) => {
  console.log(`counters: ${mode} ${g.map}...`);
  const b = new Browser(tmp, port, {
    angle: 'swiftshader',
    args: COUNTER_ARGS,
    viewport: VIEWPORT,
    restart: false,
  });
  const counts = {};
  try {
    await b.load(countersUrl(url, g.map, mode), 240_000);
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
      counts[`${g.map}.${s.name}`] = Object.fromEntries(COUNTERS.map(k => [k, c[k]]));
    }
    await b.eval('perf.stop()', 30_000);
  } finally {
    await b.close();
  }
  return counts;
};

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
    for (const mode of MODES) {
      measured[mode] = {};
      for (const g of groups) {
        // A Chrome that died is not a result: the map again in a fresh one, which counts the same, up
        // to twice. On the Mac a GPU run of another harness at the same time has killed it
        // ("GPU state invalid after WaitForTokenInRange", 2026-12-18).
        for (let attempt = 0; ; attempt++) {
          try {
            Object.assign(measured[mode], await countMap(tmp, server.url, g, mode, o.port + 10));
            break;
          } catch (e) {
            if (attempt >= 2 || !/Chrome closed|CDP/.test(String(e.message))) {
              throw e;
            }
            console.log(`counters: Chrome died on ${mode} ${g.map}, again`);
          }
        }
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
