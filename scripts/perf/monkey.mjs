// `npm run perf -- --monkey`: a real match on each map, the own player played by seeded random inputs
// (demo/perf-monkey.ts), every frame drop kept with a screenshot, then the run replayed to tell the
// drops that come back from the one-offs. See docs/PERFORMANCE.md, "Monkey testing".
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Browser } from '../shots/chrome.mjs';
import { startVite } from '../shots/server.mjs';
import {
  groupTries,
  happened,
  matchTries,
  bandStats,
  monkeyText,
  replayCmd,
  runStats,
  splitOf,
  worst,
} from './monkey-report.mjs';
import { ARENA_MODES } from './args.mjs';
import { isRts, rtsUrl } from './monkey-rts.mjs';
import { CHROME_ARGS } from './run.mjs';

/**
 * The monkey's Chrome, as players play (the coordinator, 2026-12-18): under vsync, the game's pacing
 * on. Uncapped, the JavaScript runs ahead of the GPU, its queue fills, and every 5 to 7 frames
 * bufferSubData blocks 14 to 17 ms waiting for it: long frames the harness makes, not the game.
 * `--uncapped` takes the other modes' flags.
 */
export const monkeyArgs = uncapped =>
  uncapped ? CHROME_ARGS : CHROME_ARGS.filter(a => !/vsync|frame-rate-limit/.test(a));

/** Screenshots a play takes at most, and the least time between two (each costs some frames). */
const MAX_SHOTS = 40;
const SHOT_GAP_MS = 1000;

/** The page of a play: its map in the mode `game`, the render, the seed of its inputs (tactics: the RTS page, monkey-rts.mjs). */
export const pageUrl = ({
  url,
  map,
  game,
  defend,
  role,
  holder,
  pixel,
  art,
  seed,
  uncapped,
  aa,
  shadows,
  detail,
}) =>
  (isRts(game)
    ? rtsUrl({ url, map, pixel, art, seed, uncapped })
    : `${url}/perf.html?map=${map}&bots=9&mode=${game}&pixel=${pixel ? 1 : 0}&art=${art}&seed=${seed}&pacing=${uncapped ? 0 : 1}&aa=${aa}${defend ? '&defend=1' : ''}${role ? `&role=${role}` : ''}${holder ? `&holder=${holder}` : ''}`) +
  (shadows ? `&shadows=${shadows}` : '') +
  (detail ? `&detail=${detail}` : '');

/**
 * One play of `seed` on `map` for `secs` game seconds (of a whole play's `length`), recording from
 * `from` to `to`: resolves the drops (their split, events and screenshot filled), the event log, the run's figures and the plan.
 */
const play = async ({
  url,
  map,
  game,
  defend,
  role,
  holder,
  seed,
  secs,
  length,
  from,
  to,
  orbit,
  pixel,
  art,
  uncapped,
  aa = 'base',
  shadows,
  detail,
  port,
  tmp,
  shots,
  tag,
}) => {
  const b = new Browser(tmp, port, { headed: true, args: monkeyArgs(uncapped), restart: false });
  try {
    await b.load(
      pageUrl({
        url,
        map,
        game,
        defend,
        role,
        holder,
        pixel,
        art,
        seed,
        uncapped,
        aa,
        shadows,
        detail,
      }),
      240_000,
    );
    await b.eval('perf.begin()', 240_000);
    // What it plays, seen before it is trusted: every play once ran in 'ctf' whatever --game said (2026-12-23).
    const start = await b.send('Page.captureScreenshot', { format: 'png' });
    mkdirSync(shots, { recursive: true });
    writeFileSync(join(shots, `${tag}-start.png`), Buffer.from(start.data, 'base64'));
    await b.eval(
      `perf.monkey(${JSON.stringify({ seed, secs, length, from, to, orbit, capped: !uncapped })})`,
      30_000,
    );
    const paths = {};
    let taken = 0;
    let last = -Infinity;
    for (;;) {
      const r = await b.eval('perf.monkeyPoll()', 60_000);
      if (r.high !== undefined && !r.fresh.length) {
        const sky = await b.send('Page.captureScreenshot', { format: 'png' });
        await b.eval('perf.monkeyShot(true)', 60_000);
        writeFileSync(join(shots, `${tag}-at${r.high}m.png`), Buffer.from(sky.data, 'base64'));
        continue;
      }
      const shoot = r.fresh.length > 0 && taken < MAX_SHOTS && Date.now() - last >= SHOT_GAP_MS;
      const png = shoot && (await b.send('Page.captureScreenshot', { format: 'png' })).data;
      if (r.fresh.length) {
        // The page judges no frame between the poll and this call: the capture stalls it.
        await b.eval(`perf.monkeyShot(${shoot})`, 60_000);
      }
      if (shoot) {
        mkdirSync(shots, { recursive: true });
        const file = join(shots, `${tag}-t${r.fresh[0].t.toFixed(1)}.png`);
        writeFileSync(file, Buffer.from(png, 'base64'));
        r.fresh.forEach(d => (paths[d.id] = file));
        taken++;
        last = Date.now();
      }
      if (r.done) {
        break;
      }
    }
    const end = await b.eval('perf.monkeyEnd()', 60_000);
    const drops = end.drops.map(d => ({
      ...d,
      ...splitOf(end.cols, d.worst),
      what: happened(end.log, d.t),
      shot: paths[d.id],
    }));
    return {
      drops,
      log: end.log,
      stats: runStats(end.cols, end.quiets),
      bands: orbit ? bandStats(end.cols, end.quiets, end.heights) : undefined,
      steps: end.steps,
      tabs: end.tabs,
    };
  } finally {
    await b.close();
  }
};

/** The monkey test of `o.maps` (settle()'s options); writes `<out>/report.json` and prints the tables. */
export const monkeyRun = async (o, root, out, tmp) => {
  const server = await startVite(root, o.port, 'perf.html');
  const runs = [];
  try {
    for (const map of o.maps) {
      const base = {
        url: server.url,
        map,
        // The mode asked for (--game): Landfall in 'assault' is another map, the landing.
        // The insurgent city is a map of the menus too: it plays the mode asked.
        game: (map === 'revolt' && o.game) || (ARENA_MODES[map] ?? o.game ?? 'ctf'),
        defend: o.defend,
        orbit: o.orbit,
        role: o.role,
        holder: o.holder,
        seed: o.seed,
        pixel: o.pixel,
        art: o.art,
        uncapped: o.uncapped,
        aa: o.aa,
        // The caves share it between their parts (demo/perf-caves.ts): a replay wants the whole play's.
        minutes: o.minutes,
        shadows: o.shadows,
        detail: o.detail,
      };
      const shots = join(out, 'shots', map);
      const at = { ...base, port: o.port + 10, tmp, shots, length: Math.round(o.minutes * 60) };
      const window = o.from !== undefined;
      const secs = window ? o.to : Math.round(o.minutes * 60);
      const run = {
        map,
        game: base.game,
        role: o.role,
        holder: o.holder,
        seed: o.seed,
        secs,
        pixel: o.pixel,
        art: o.art,
        uncapped: o.uncapped,
        shadows: o.shadows,
        detail: o.detail,
      };
      if (window) {
        // Isolate: the seed played up to `to`, `from`..`to` recorded, `tries` times.
        const plays = [];
        for (let k = 0; k < o.tries; k++) {
          console.log(
            `monkey ${map}: seed ${o.seed}, window ${o.from}-${o.to} s, play ${k + 1}/${o.tries}...`,
          );
          plays.push(await play({ ...at, secs, from: o.from, to: o.to, tag: `window${k + 1}` }));
        }
        const list = groupTries(plays.map(p => p.drops));
        Object.assign(run, {
          window: [o.from, o.to],
          plays: plays.length,
          stats: plays[0].stats,
          bands: plays[0].bands,
          allStats: plays.map(p => p.stats),
          tabs: plays[0].tabs,
          worst: worst(list).map(d => ({ ...d, replay: replayCmd({ ...base, t: d.t }) })),
          log: plays.map(p => p.log),
        });
      } else {
        console.log(
          `monkey ${map} (${base.game}): seed ${o.seed}, ${(secs / 60).toFixed(1)} min...`,
        );
        const first = await play({ ...at, secs, from: 0, to: secs, tag: 'drop' });
        const top = worst(first.drops);
        // The replays: the same seed again, up to the last of the worst drops, those seconds recorded.
        const tries = [];
        if (top.length && o.tries) {
          const lo = Math.max(0, Math.min(...top.map(d => d.t)) - 3);
          const hi = Math.min(secs, Math.max(...top.map(d => d.t)) + 2);
          for (let k = 0; k < o.tries; k++) {
            console.log(
              `monkey ${map}: replay ${k + 1}/${o.tries} of ${lo.toFixed(0)}-${hi.toFixed(0)} s...`,
            );
            const r = await play({ ...at, secs: hi, from: lo, to: hi, tag: `replay${k + 1}` });
            tries.push(r.drops);
          }
        }
        Object.assign(run, {
          plays: 1 + tries.length,
          stats: first.stats,
          bands: first.bands,
          worst: matchTries(top, tries).map(d => ({
            ...d,
            replay: replayCmd({ ...base, t: d.t }),
          })),
          tabs: first.tabs,
          drops: first.drops.length,
          log: first.log,
          steps: first.steps,
        });
      }
      runs.push(run);
      console.log(`\n${monkeyText(run)}\n`);
    }
  } finally {
    server.stop();
  }
  writeFileSync(join(out, 'report.json'), JSON.stringify({ monkey: runs }, null, 1));
  console.log(`report: ${join(out, 'report.json')}`);
  return runs;
};
