// The monkey test of `npm run perf -- --monkey` (docs/PERFORMANCE.md, "Monkey testing"): its seeded plan,
// its drop detector and its report. Apart from perf.test.mjs, which is past 600 lines.
import { describe, expect, it } from 'vitest';
import { SHADOW_DEFAULT, SHADOW_LEVELS } from '../../src/client/render/cascade/levels.ts';
import { DETAILS } from '../../src/client/details/data.ts';
import {
  ARENA_MODES,
  DETAIL_NAMES,
  HOLDER_NAMES,
  SHADOW_LEVEL,
  SHADOW_NAMES,
  parseArgs,
  settle,
} from './args.mjs';
import { monkeyArgs, pageUrl } from './monkey.mjs';
import {
  groupTries,
  happened,
  matchTries,
  monkeyText,
  replayCmd,
  bandStats,
  runStats,
  splitOf,
  worst,
} from './monkey-report.mjs';
import { isRts, rtsUrl } from './monkey-rts.mjs';
import { CHROME_ARGS, pageUrl as spotUrl } from './run.mjs';
import {
  DROP,
  Detector,
  FOOT_ACTS,
  SHIP_ACTS,
  heading,
  plan,
  rngOf,
  stepAt,
} from '../../demo/perf-monkey-plan.ts';
import { HOLDERS } from '../../demo/perf-fort.ts';
import { HERO_SECS, RTS_ACTS, rtsPlan } from '../../demo/perf-rts-plan.ts';

/** Feeds `dts` (ms) to a detector, a frame each, from performance.now() 0 and game second 0. */
const detect = (dts, d = new Detector()) => {
  let at = 0;
  dts.forEach((dt, i) => {
    at += dt;
    d.push(i + 1, dt, at, at / 1000, 0);
  });
  return d;
};
const steady = (n, ms = 8) => Array(n).fill(ms);

describe('monkey plan', () => {
  it('draws the same numbers from the same seed, others from another', () => {
    const a = rngOf(1);
    const b = rngOf(1);
    const xs = Array.from({ length: 50 }, () => a());
    expect(Array.from({ length: 50 }, () => b())).toEqual(xs);
    expect(rngOf(2)()).not.toBe(xs[0]);
    expect(xs.every(x => x >= 0 && x < 1)).toBe(true);
  });

  it('plans the same steps from the same seed: actions of 1 to 3 s over the whole run', () => {
    const p = plan(1, 180, true);
    expect(plan(1, 180, true)).toEqual(p);
    expect(plan(2, 180, true)).not.toEqual(p);
    expect(p[0].t).toBe(0);
    for (let i = 1; i < p.length; i++) {
      expect(p[i].t).toBeCloseTo(p[i - 1].t + p[i - 1].dur, 9);
    }
    expect(p.every(s => s.dur >= 1 && s.dur <= 3)).toBe(true);
    const last = p[p.length - 1];
    expect(last.t + last.dur).toBeGreaterThanOrEqual(180);
  });

  it('walks, jumps, slides, looks, shoots and switches; flies and leaves a ship where there are ships', () => {
    const foot = plan(3, 600, false);
    expect(new Set(foot.map(s => s.act))).toEqual(new Set(FOOT_ACTS));
    expect(foot.some(s => s.goal === 'ship')).toBe(false);
    const moon = plan(3, 600, true);
    const flown = moon.filter(s => s.goal === 'ship');
    expect(flown.length).toBeGreaterThan(0);
    expect(new Set(flown.map(s => s.act))).toEqual(new Set([...SHIP_ACTS, 'leave']));
    expect(new Set(moon.map(s => s.goal))).toEqual(new Set(['fight', 'high', 'roam', 'ship']));
  });

  it('goes up to orbit and back with --orbit, and tells its heights apart', () => {
    expect(new Set(plan(3, 300, true, true).map(s => s.goal))).toEqual(new Set(['ship']));
    const ways = [];
    let trip = { way: 'up', since: 0 };
    for (const [t, y] of [
      [1, 100],
      [20, 900],
      [25, 940],
      [33, 900],
      [40, 500],
      [50, 150],
    ]) {
      trip = heading(trip, y, t);
      ways.push(trip.way);
    }
    expect(ways).toEqual(['up', 'stay', 'stay', 'down', 'down', 'up']);
    const cols = { at: [0, 16, 32, 52, 68], game: [0, 1, 2, 3, 4], gpu: [5, 5, 9, 12, 12] };
    const heights = [
      [0, 10, 0],
      [2, 400, 0.5],
      [3, 900, 0],
      [4, 900, -0.6],
    ];
    const { top, rows } = bandStats(cols, [], heights);
    expect(top).toBe(900);
    expect(rows.map(r => [r.frames, r.median, r.gpu])).toEqual([
      [1, 16, 5],
      [1, 16, 9],
      [2, 18, 12],
      [0, null, null],
      [1, 16, 12],
    ]);
  });

  it('finds the step under way at a time', () => {
    const p = plan(1, 60, false);
    expect(stepAt(p, 0)).toBe(0);
    expect(stepAt(p, p[3].t + 0.01)).toBe(3);
    expect(stepAt(p, p[3].t + 0.01, 2)).toBe(3);
    expect(stepAt(p, 1e9)).toBe(p.length - 1);
  });
});

describe('monkey drop detector', () => {
  it('reads the rolling median of the last frames', () => {
    const d = detect(steady(DROP.WINDOW, 10));
    expect(d.median()).toBeCloseTo(10.125, 3);
    detect(steady(DROP.WINDOW, 20), d);
    expect(d.median()).toBeCloseTo(20.125, 3);
  });

  it('flags a spike over twice the median, once it is warm', () => {
    expect(detect([40, ...steady(10)]).drops).toEqual([]);
    const d = detect([...steady(60), 25, ...steady(60)]);
    expect(d.drops).toHaveLength(1);
    expect(d.drops[0]).toMatchObject({ kind: 'spike', ms: 25, long: 1, first: 61, worst: 61 });
    expect(d.drops[0].median).toBeCloseTo(8.125, 3);
  });

  it('flags a frame over 16.7 ms while the median is under it, never a steady slow run', () => {
    expect(detect([...steady(60, 12), 18, ...steady(60, 12)]).drops[0]).toMatchObject({
      kind: 'slow',
      ms: 18,
    });
    expect(detect([...steady(60, 20), 25, ...steady(60, 20)]).drops).toEqual([]);
  });

  it('flags a burst of frames 1.5 times the median, none of them a spike', () => {
    const d = detect([...steady(60), 13, 8, 13, 8, 13, ...steady(60)]);
    expect(d.drops).toHaveLength(1);
    expect(d.drops[0]).toMatchObject({ kind: 'burst', first: 65 });
  });

  it('under vsync, flags frames of two refresh intervals or more, a burst when three come together', () => {
    const vsync = [...steady(60, 16.7), 20, 16.7, 33.4, ...steady(60, 16.7)];
    const d = detect(vsync, new Detector(true));
    expect(d.drops).toHaveLength(1);
    expect(d.drops[0]).toMatchObject({ kind: 'spike', ms: 33.4, long: 1 });
    const burst = [...steady(60, 16.7), 33.4, 16.7, 33.4, 50, ...steady(60, 16.7)];
    expect(detect(burst, new Detector(true)).drops[0]).toMatchObject({ kind: 'burst', long: 3 });
  });

  it('makes one drop of long frames within GAP_MS, keeping the worst', () => {
    const d = detect([...steady(60), 30, ...steady(10), 50, ...steady(10), 20, ...steady(100)]);
    expect(d.drops).toHaveLength(1);
    expect(d.drops[0]).toMatchObject({ ms: 50, long: 3, first: 61, worst: 72, last: 83 });
    const apart = detect([...steady(60), 30, ...steady(100), 30, ...steady(10)]);
    expect(apart.drops).toHaveLength(2);
  });

  it('skips the frames of a quiet stretch (a screenshot being taken)', () => {
    const d = detect(steady(60));
    d.hold(0);
    detect([850, ...steady(10)], d);
    expect(d.drops).toEqual([]);
    d.release(1000, true);
    expect(d.quiets).toEqual([[0, 1300]]);
    expect(d.push(1, 50, 1299, 0, 0)).toBeUndefined();
    expect(d.push(2, 50, 1300, 0, 0)).toMatchObject({ kind: 'spike', ms: 50 });
  });

  it('judges again at once when no screenshot was taken', () => {
    const d = detect(steady(60));
    d.hold(1000);
    d.release(1010, false);
    expect(d.push(1, 50, 1010, 0, 0)).toMatchObject({ kind: 'spike', ms: 50 });
  });
});

describe('monkey report', () => {
  const cols = {
    at: [0, 10, 20, 70, 80, 90],
    cpu: [2, 3, 45, 4, 3, 2],
    gpu: [5, null, 9, null, 6, null],
  };

  it("splits a drop's worst frame into the callbacks around it and the GPU just before", () => {
    expect(splitOf(cols, 3)).toEqual({ cpu: 45, gpu: 9 });
    expect(splitOf({ ...cols, gpu: [null, null, null, null] }, 3)).toEqual({ cpu: 45, gpu: null });
  });

  it("gives the run's frame median, p99, long frames and CPU, the screenshots' stretches left out", () => {
    const s = runStats(cols);
    expect(s).toMatchObject({ frames: 6, median: 10, p99: 50, long: 1, over: 1, cpu: 3, gpu: 6 });
    expect(runStats(cols, [[60, 75]]).long).toBe(0);
  });

  it('tells what happened around a drop, and the command that replays it', () => {
    const log = [
      { t: 10, what: 'switch' },
      { t: 11.5, what: 'foe ninja down (own kill)' },
      { t: 13, what: 'blast 4 m' },
    ];
    expect(happened(log, 12)).toBe('switch, foe ninja down (own kill)');
    expect(replayCmd({ map: 'tranquility', seed: 7, t: 41.6, pixel: true, art: 1 })).toBe(
      'npm run perf -- --monkey --maps tranquility --seed 7 --from 38 --to 44',
    );
    expect(
      replayCmd({ map: 'landfall', seed: 7, t: 1, pixel: false, art: 2, uncapped: true }),
    ).toMatch(/--from 0 --to 3 --no-pixel --art 2 --uncapped$/);
  });

  it('plays the mode asked for, and replays it there (the landing is Landfall in assault)', () => {
    const o = { url: '', map: 'landfall', game: 'assault', seed: 1, t: 10, pixel: true, art: 1 };
    expect(pageUrl(o)).toContain('map=landfall&bots=9&mode=assault&');
    expect(replayCmd(o)).toContain('--maps landfall --game assault --seed 1');
    expect(pageUrl(o)).not.toContain('defend');
    expect(pageUrl({ ...o, defend: true })).toMatch(/&defend=1$/);
    expect(replayCmd({ ...o, defend: true })).toContain('--game assault --defend --seed 1');
    expect(pageUrl(o)).not.toContain('role');
    expect(pageUrl({ ...o, role: 'xeno' })).toMatch(/&role=xeno$/);
    expect(replayCmd({ ...o, role: 'xeno' })).toContain('--role xeno --seed 1');
    expect(settle(parseArgs(['--monkey', '--role', 'xeno'])).role).toBe('xeno');
    expect(() => settle(parseArgs(['--monkey', '--role', 'cat']))).toThrow(/role/);
    expect(() => settle(parseArgs(['--role', 'xeno']))).toThrow(/--monkey/);
  });

  it('takes a holder on the fort alone, and plays and replays him', () => {
    const fort = ['--monkey', '--maps', 'fort'];
    expect(Object.keys(HOLDERS)).toEqual(HOLDER_NAMES);
    const o = { url: '', map: 'fort', game: 'assassination', seed: 1, t: 10, pixel: true, art: 1 };
    expect(settle(parseArgs([...fort, '--holder', 'hyoko'])).holder).toBe('hyoko');
    expect(settle(parseArgs(fort)).holder).toBeUndefined();
    expect(() => settle(parseArgs([...fort, '--holder', 'xeno']))).toThrow(/holder/);
    for (const argv of [
      ['--monkey', '--holder', 'hyoko'],
      ['--monkey', '--maps', 'highline', '--holder', 'hyoko'],
      ['--maps', 'fort', '--holder', 'hyoko'],
    ]) {
      expect(() => settle(parseArgs(argv))).toThrow(/--maps fort/);
    }
    expect(pageUrl(o)).not.toContain('holder');
    expect(pageUrl({ ...o, holder: 'krigare' })).toMatch(/&holder=krigare$/);
    expect(replayCmd({ ...o, holder: 'krigare' })).toContain('--holder krigare --seed 1');
  });

  it('plays the caves alone with the monkey, in survival, and replays them with their minutes', () => {
    const o = settle(parseArgs(['--monkey', '--maps', 'caves', '--minutes', '6']));
    expect([o.maps, o.minutes, ARENA_MODES.caves]).toEqual([['caves'], 6, 'survival']);
    expect(settle(parseArgs(['--monkey'])).maps).not.toContain('caves');
    expect(() => settle(parseArgs(['--maps', 'caves']))).toThrow(/--monkey/);
    expect(() => settle(parseArgs(['--monkey', '--maps', 'caves', '--role', 'xeno']))).toThrow(
      /xeno/,
    );
    const window = ['--monkey', '--maps', 'caves', '--from', '200', '--to', '205'];
    expect(() => settle(parseArgs(window))).toThrow(/--minutes/);
    expect(settle(parseArgs([...window, '--minutes', '6'])).minutes).toBe(6);
    const at = { game: 'survival', seed: 1, t: 100, minutes: 6, pixel: true, art: 1 };
    expect(replayCmd({ ...at, map: 'caves' })).toContain('--seed 1 --minutes 6 --from 97 --to 102');
    expect(replayCmd({ ...at, map: 'highline' })).not.toContain('--minutes');
  });

  it('marks a drop that comes back in most replays as repeating, else once', () => {
    const drops = [
      { t: 20, ms: 40 },
      { t: 50, ms: 90 },
    ];
    expect(worst(drops, 1)).toEqual([{ t: 50, ms: 90 }]);
    const [a, b] = matchTries(drops, [[{ t: 21 }], [{ t: 19.2 }, { t: 70 }]]);
    expect(a).toMatchObject({ hits: 2, tries: 2, mark: 'repeats' });
    expect(b).toMatchObject({ hits: 0, mark: 'once' });
    expect(matchTries(drops, [])[0].mark).toBe('-');
  });

  it('groups the drops of a window replayed alone by time', () => {
    const g = groupTries([
      [{ t: 10, ms: 30 }],
      [
        { t: 10.8, ms: 45 },
        { t: 14, ms: 20 },
      ],
      [],
    ]);
    expect(g).toHaveLength(2);
    expect(g[0]).toMatchObject({ t: 10.8, ms: 45, hits: 2, tries: 3, mark: 'repeats' });
    expect(g[1]).toMatchObject({ hits: 1, mark: 'once' });
  });

  it('prints the run and its worst drops', () => {
    const run = {
      map: 'tranquility',
      seed: 1,
      secs: 180,
      pixel: true,
      art: 1,
      plays: 3,
      stats: runStats(cols),
      worst: [
        {
          ms: 62.4,
          median: 9,
          long: 2,
          kind: 'spike',
          cpu: 41,
          gpu: 12,
          t: 33.2,
          goal: 'ship',
          act: 'climb',
          near: 3,
          what: 'boarded',
          where: { x: 1, y: 120, z: 3, yaw: 0.5, pitch: 0.4, ship: true, hp: 100 },
          mark: 'repeats',
          hits: 2,
          tries: 2,
          shot: '/x/drop-t33.2.png',
          replay: 'npm run perf -- --monkey',
        },
      ],
    };
    const t = monkeyText(run);
    expect(t).toContain('monkey tranquility  ctf  seed 1  3.0 min  pixel art 1  vsync');
    expect(t).toContain('frame median 10.0 ms  p99 50.0');
    expect(t).toMatch(/#1 62\.4 ms \(x6\.9, 2 long, spike\) \| CPU 41\.0 GPU 12\.0 \| t 33\.2 s/);
    expect(t).toContain('ship/climb | 3 near | boarded | 1,120,3 yaw 0.5 pitch 0.4 ship');
    expect(t).toContain('repeats 2/2 | /x/drop-t33.2.png');
    expect(monkeyText({ ...run, worst: [] })).toContain('no drop');
  });
});

describe('--shadows (2026-12-28)', () => {
  it('plays the game’s own unless told, fine since 2026-12-29, and says so to the page', () => {
    expect(SHADOW_NAMES).toEqual([...SHADOW_LEVELS]);
    expect(SHADOW_LEVEL).toBe(SHADOW_DEFAULT);
    expect(settle(parseArgs(['--monkey', '--shadows', 'standard'])).shadows).toBe('standard');
    const { shadows } = settle(parseArgs(['--monkey']));
    expect(shadows).toBe('fine');
    expect(() => settle(parseArgs(['--shadows', 'soft']))).toThrow(/unknown shadows/);
    const o = { url: '', map: 'landfall', game: 'ctf', seed: 1, t: 10, pixel: true, art: 1 };
    expect(pageUrl({ ...o, shadows })).toMatch(/&shadows=fine$/);
    expect(pageUrl({ ...o, shadows: 'standard' })).toMatch(/&shadows=standard$/);
    expect(pageUrl({ ...o, game: 'tactics', shadows })).toMatch(/&shadows=fine$/);
    const group = { map: 'highline', spots: [] };
    expect(spotUrl({ url: '', group, shadows })).toContain('&shadows=fine');
    expect(replayCmd({ ...o, shadows })).not.toContain('shadows');
    expect(replayCmd({ ...o, shadows: 'standard' })).toMatch(/--to 12 --shadows standard$/);
  });
});

describe('--detail (2026-12-30)', () => {
  it('asks the page for a level of the Details option, its own without', () => {
    expect(DETAIL_NAMES).toEqual([...DETAILS]);
    expect(settle(parseArgs(['--monkey'])).detail).toBeUndefined();
    expect(settle(parseArgs(['--monkey', '--detail', 'medium'])).detail).toBe('medium');
    expect(() => settle(parseArgs(['--detail', 'most']))).toThrow(/unknown detail/);
    const o = { url: '', map: 'landfall', game: 'ctf', seed: 1, t: 10, pixel: true, art: 1 };
    expect(pageUrl(o)).not.toContain('detail');
    expect(pageUrl({ ...o, detail: 'medium' })).toMatch(/&detail=medium$/);
    expect(replayCmd({ ...o, detail: 'medium' })).toMatch(/ --detail medium$/);
  });
});

describe('monkey args', () => {
  it('plays Fine pixel art under vsync by default, a seed printed, 3 minutes, 2 replays', () => {
    const o = settle(parseArgs(['--monkey', '--maps', 'tranquility', '--seed', '1']));
    expect(o).toMatchObject({ monkey: true, seed: 1, minutes: 3, pixel: true, art: 1, tries: 2 });
    expect(o).toMatchObject({ uncapped: false });
    expect(o.from).toBeUndefined();
    expect(Number.isInteger(settle(parseArgs(['--monkey'])).seed)).toBe(true);
    expect(settle(parseArgs(['--monkey', '--no-pixel'])).pixel).toBe(false);
    expect(settle(parseArgs([])).monkey).toBeUndefined();
  });

  it('runs Chrome capped, as players play, unless --uncapped (the coordinator, 2026-12-18)', () => {
    expect(monkeyArgs(false)).not.toContain('--disable-gpu-vsync');
    expect(monkeyArgs(false)).not.toContain('--disable-frame-rate-limit');
    expect(monkeyArgs(false)).toContain('--mute-audio');
    expect(monkeyArgs(true)).toEqual(CHROME_ARGS);
    expect(settle(parseArgs(['--monkey', '--uncapped'])).uncapped).toBe(true);
  });

  it('isolates a window, replayed 3 times, and refuses a half window or a ref', () => {
    const o = settle(parseArgs(['--monkey', '--seed', '1', '--from', '38', '--to', '44']));
    expect(o).toMatchObject({ from: 38, to: 44, tries: 3 });
    expect(() => settle(parseArgs(['--monkey', '--from', '3']))).toThrow(/together/);
    expect(() => settle(parseArgs(['--monkey', '--from', '5', '--to', '3']))).toThrow(/after/);
    expect(() => settle(parseArgs(['--monkey', '--ref', 'abc']))).toThrow(/no --ref/);
  });
});

describe("tactics monkey (the commander's view)", () => {
  it('plans the same commander inputs from the same seed, others from another', () => {
    const p = rtsPlan(5, 120);
    expect(rtsPlan(5, 120)).toEqual(p);
    expect(rtsPlan(6, 120)).not.toEqual(p);
    expect(p[0].t).toBe(0);
    for (let i = 1; i < p.length; i++) {
      expect(p[i].t).toBeCloseTo(p[i - 1].t + p[i - 1].dur, 9);
    }
    const orders = p.filter(s => s.act !== 'hero');
    expect(orders.every(s => s.dur >= 1 && s.dur <= 3 && RTS_ACTS.includes(s.act))).toBe(true);
    // Over a few minutes the plan pans, zooms, selects and orders.
    const seen = new Set(rtsPlan(1, 900).map(s => s.act));
    for (const a of ['pan', 'zoom', 'select', 'box', 'move', 'attack']) {
      expect(seen.has(a)).toBe(true);
    }
  });

  it("goes into the hero's eyes twice at least in 90 s, whatever the seed, at the same times in a replay", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const heroes = rtsPlan(seed, 90).filter(s => s.act === 'hero');
      expect(heroes.length).toBeGreaterThanOrEqual(2);
      expect(heroes.every(s => s.dur >= HERO_SECS[0] && s.dur <= HERO_SECS[1])).toBe(true);
      // Troops bought all along, so there is a hero to look through.
      expect(rtsPlan(seed, 90).filter(s => s.act === 'buy').length).toBeGreaterThanOrEqual(3);
      const whole = rtsPlan(seed, 180);
      const part = rtsPlan(seed, 60);
      expect(whole.slice(0, part.length)).toEqual(part);
    }
  });

  it('opens the RTS page, not the first-person one, for --game tactics', () => {
    const o = { url: 'http://x', map: 'highline', game: 'tactics', seed: 3, pixel: true, art: 1 };
    expect(isRts('tactics')).toBe(true);
    expect(isRts('ctf')).toBe(false);
    expect(pageUrl(o)).toBe(rtsUrl(o));
    expect(pageUrl(o)).toBe('http://x/perf-rts.html?map=highline&pixel=1&art=1&seed=3&pacing=1');
    expect(pageUrl({ ...o, game: 'ctf' })).toContain('/perf.html?');
  });

  it('replays with --game tactics', () => {
    const o = { map: 'landfall', game: 'tactics', seed: 4, t: 20, pixel: true, art: 1 };
    expect(replayCmd(o)).toBe(
      'npm run perf -- --monkey --maps landfall --game tactics --seed 4 --from 17 --to 22',
    );
    expect(settle(parseArgs(['--monkey', '--game', 'tactics', '--maps', 'landfall'])).game).toBe(
      'tactics',
    );
  });
});
