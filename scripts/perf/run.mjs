// One visit: a fresh headed Chrome loads the perf page of a build, starts a match on one map, holds
// each spot in turn without reloading and records it. Everything is bounded by a watchdog.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Browser } from '../shots/chrome.mjs';
import { eventCosts, summarize } from './stats.mjs';

/** Chrome's flags for a measurement (docs/PERFORMANCE.md: why each). */
export const CHROME_ARGS = [
  '--mute-audio',
  '--window-position=0,0',
  '--window-size=1280,800',
  '--force-device-scale-factor=2',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  '--disable-background-timer-throttling',
  // Uncapped: under vsync the Apple GPU clocks down when a frame leaves it idle, and a change that
  // removes work then reads slower (2026-12-16). Frames come as fast as the GPU allows; the CPU columns
  // are per frame callback so they stay comparable, and the frame interval is its own column.
  '--disable-gpu-vsync',
  '--disable-frame-rate-limit',
];

/**
 * The perf page of a group: its map and mode, the render, the grain, (--champion) the capital's
 * champion the anti-aliasing (`base`: the renderer's own, whatever the kept choice) and, told, the sun's
 * `shadows`; with
 * `generated`, the map's generated variant of that seed.
 */
export const pageUrl = ({
  url,
  group,
  pixel,
  art = 2,
  champion = false,
  rank = 0,
  aa = 'base',
  shadows,
  generated,
}) =>
  `${url}/perf.html?map=${group.map}&bots=9&mode=${group.mode ?? 'ctf'}&pixel=${pixel ? 1 : 0}&art=${art}${champion ? '&champion=1' : ''}${rank ? `&rank=${rank}` : ''}&aa=${aa}${shadows ? `&shadows=${shadows}` : ''}${generated === undefined ? '' : `&generated=${generated}`}`;

/**
 * Plays `group` ({ map, spots, mode? }) on the page at `url`, `secs` a spot; with `events`, also the one-off
 * events at the first spot. Resolves { first, timer, spots: { name: Rec summary }, events, glory }.
 */
export const visit = async ({
  tmp,
  url,
  group,
  secs,
  events,
  headless,
  port,
  shots,
  pixel,
  art = 2,
  champion = false,
  rank = 0,
  aa = 'base',
  shadows,
  generated,
}) => {
  const b = new Browser(tmp, port, {
    headed: !headless,
    args: headless ? [] : CHROME_ARGS,
    restart: false,
  });
  try {
    // `art` forces a grain (Low, 2, unless --art/--base-art say otherwise), so every run draws
    // the same grain whatever the player's kept choice.
    await b.load(
      pageUrl({ url, group, pixel, art, champion, rank, aa, shadows, generated }),
      240_000,
    );
    const begun = await b.eval('perf.begin()', 240_000);
    const spots = {};
    const costs = {};
    // A generated map's spots come from its world, which only the page has built (perf.derive()).
    const derived = generated === undefined ? undefined : await b.eval('perf.derive()', 60_000);
    for (const s of group.spots.map(s => (derived ? { ...s, ...derived[s.name] } : s))) {
      await b.eval(
        `perf.pin(${JSON.stringify({ eye: s.eye, at: s.at, runners: s.runners, ship: s.ship, move: s.move })})`,
        60_000,
      );
      if (shots) {
        // A picture of what the spot shows, to judge a camera by eye (--shots <dir>).
        const { data } = await b.send('Page.captureScreenshot', { format: 'png' });
        mkdirSync(shots, { recursive: true });
        writeFileSync(join(shots, `${group.map}.${s.name}.png`), Buffer.from(data, 'base64'));
      }
      const rec = await b.eval(`perf.measure(${secs})`, secs * 1000 + 60_000);
      // PERF_DUMP=<dir>: each spot's raw columns, to look at a distribution (docs/PERFORMANCE.md).
      if (process.env.PERF_DUMP) {
        writeFileSync(
          join(process.env.PERF_DUMP, `${group.map}.${s.name}.${Date.now()}.json`),
          JSON.stringify({ url, at: rec.at, dt: rec.dt, gpu: rec.gpu, cpu: rec.cpu }),
        );
      }
      spots[s.name] = summarize(rec);
      Object.assign(costs, glory(rec));
    }
    if (events) {
      const rec = await b.eval('perf.events()', 90_000);
      Object.assign(costs, eventCosts(rec));
    }
    await b.eval('perf.stop()', 30_000);
    return { first: begun.ms, timer: begun.timer, spots, events: costs };
  } finally {
    await b.close();
  }
};

/** The glory kill, when one happened under a recording (the page marks the first it sees). */
const glory = rec => {
  const all = eventCosts(rec);
  return all.glory ? { glory: all.glory } : {};
};
