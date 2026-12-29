import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AA_NAMES, GAME_NAMES, MAP_NAMES, SPOT_NAMES, parseArgs, settle, vec } from './args.mjs';
import { CHROME_ARGS, pageUrl } from './run.mjs';
import { MODES as GAME_MODES } from '../../src/shared/mode';
import { AA_MODES } from '../../src/client/render/aa/data';
import { SHADOW_DEFAULT } from '../../src/client/render/cascade/levels';
import { awakeCommand, batteryMessage, linuxOnBattery } from './power.mjs';
import { cacheFile, readCache, writeCache } from './cache.mjs';
import {
  COUNTERS,
  COUNTER_ARGS,
  FRAMES,
  MODES,
  VIEWPORT,
  countersUrl,
  tableSource,
} from './counters.mjs';
import {
  DETAIL_REACH,
  RUNNER_CLOSE,
  RUNNER_NEAR,
  characterSpots,
  crawlerLod,
  heading,
  pointSpots,
  runnerLod,
  sceneryLod,
} from './lod.mjs';
import {
  DROP_MS,
  deltas,
  eventLine,
  mapLines,
  overlaps,
  regimes,
  row,
  table,
  text,
} from './report.mjs';
import { CREATURES, affectedMaps, eventsIn, mapSpots, plan, quick, tourSpots } from './spots.mjs';
import { MOVE_PERIOD, poseAt } from '../../demo/perf-tour.ts';
import {
  aggregate,
  compare,
  disagree,
  eventCosts,
  frameOf,
  median,
  medianEvents,
  percentile,
  spread,
  stuck,
  summarize,
} from './stats.mjs';
import { TARGETS } from '../shots/cameras/index.mjs';
import { PERF_FILES } from '../shots/ref.mjs';
import { MAPS, mapOf } from '../../src/shared/maps';
import { modeOf } from '../../src/shared/mode';

const root = fileURLToPath(new URL('../..', import.meta.url));
const source = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('stats', () => {
  it('takes medians and percentiles by nearest rank', () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 99)).toBe(10);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
    expect(Number.isNaN(median([]))).toBe(true);
  });

  it('summarizes a recording past its first frames, reading the GPU where it came back', () => {
    const n = 120;
    const rec = {
      cpu: Array.from({ length: n }, (_, i) => (i < 20 ? 90 : 4 + (i % 2))),
      gpu: Array.from({ length: n }, (_, i) => (i % 3 ? 10 : null)),
      canvas: Array.from({ length: n }, (_, i) => (i % 3 ? null : 3)),
      dt: Array.from({ length: n }, (_, i) => (i === 50 ? 40 : 16.7)),
      draws: Array(n).fill(300),
      verts: Array(n).fill(100000),
      marks: [],
    };
    const s = summarize(rec);
    expect(s.n).toBe(100);
    expect(s.cpu.med).toBe(4.5);
    expect(s.gpu.med).toBe(10);
    expect(s.gpu.n).toBeLessThan(100);
    expect(s.canvas.med).toBe(3);
    expect(s.frame).toBeCloseTo(16.7, 5);
    expect(s.long).toBe(1);
    expect(s.stuck).toBe(false);
    expect(summarize({ ...rec, dt: Array(n).fill(33.4) }).stuck).toBe(true);
    expect(stuck(16.7)).toBe(false);
  });

  it('costs an event by its worst frame within three of it', () => {
    const cpu = Array(20).fill(4);
    cpu[11] = 30;
    cpu[3] = 99;
    const gpu = Array(20).fill(8);
    gpu[9] = 25;
    const c = eventCosts({ cpu, gpu, marks: [{ name: 'death', i: 9 }] });
    expect(c.death).toEqual({ cpu: 30, gpu: 25, frame: null });
    expect(
      eventCosts({ cpu, gpu: Array(20).fill(null), marks: [{ name: 'k', i: 0 }] }).k.gpu,
    ).toBeNull();
  });

  it('costs an event that lasts by its worst frame from its mark to its end', () => {
    const cpu = Array(40).fill(4);
    [cpu[8], cpu[18], cpu[30]] = [99, 30, 99];
    const gpu = Array(40).fill(8);
    expect(eventCosts({ cpu, gpu, marks: [{ name: 'burst', i: 10, to: 30 }] }).burst).toEqual({
      cpu: 30,
      gpu: 8,
      frame: null,
    });
  });

  it('reads the frame interval over windows, not single rAF steps (2026-12-18)', () => {
    // Uncapped Chrome on landfall.busy: callbacks in pairs 0.1 ms apart, every 33.3 ms: 60 fps whose
    // rAF steps had a median of 0.1 ms.
    const pairs = Array.from({ length: 200 }, (_, i) => Math.floor(i / 2) * 33.3 + (i % 2) * 0.1);
    expect(median(pairs.slice(1).map((t, i) => t - pairs[i]))).toBeCloseTo(0.1, 5);
    expect(frameOf(pairs)).toBeCloseTo(16.65, 1);
    // A rare stall moves the mean, not the median of the windows.
    const steady = Array.from({ length: 300 }, (_, i) => i * 6 + (i >= 150 ? 200 : 0));
    expect(frameOf(steady)).toBeCloseTo(6, 5);
    expect(frameOf([0, 10, 30])).toBe(15);
    expect(Number.isNaN(frameOf([5]))).toBe(true);
  });

  it('counts the rAF bursts and reads long frames from the start times', () => {
    const n = 140;
    const at = Array.from({ length: n }, (_, i) => Math.floor(i / 2) * 16.7 + (i % 2) * 0.1);
    at.forEach((_, i) => i >= 100 && (at[i] += 30));
    const rec = {
      cpu: Array(n).fill(5),
      gpu: Array(n).fill(null),
      dt: at.map((t, i) => (i ? t - at[i - 1] : 0)),
      at,
      draws: Array(n).fill(300),
      verts: Array(n).fill(1),
      marks: [],
    };
    const s = summarize(rec);
    expect(s.frame).toBeCloseTo(8.35, 1);
    expect(s.fast).toBe(60);
    expect(s.long).toBe(1);
    expect(s.stuck).toBe(false);
  });

  it('costs an event by its longest frame interval too, the hitch', () => {
    const at = Array.from({ length: 20 }, (_, i) => i * 8 + (i >= 10 ? 50 : 0));
    const cpu = Array(20).fill(4);
    const gpu = Array(20).fill(null);
    expect(eventCosts({ cpu, gpu, at, marks: [{ name: 'kill', i: 9 }] }).kill).toEqual({
      cpu: 4,
      gpu: null,
      frame: 58,
    });
    expect(eventCosts({ cpu, gpu, at, marks: [{ name: 'kill', i: 3 }] }).kill.frame).toBe(8);
    expect(eventCosts({ cpu, gpu, marks: [{ name: 'k', i: 3 }] }).k.frame).toBeNull();
  });

  it('takes the median of each event over the rounds', () => {
    const e = medianEvents([
      { kill: { cpu: 4, gpu: 10, frame: 9 } },
      { kill: { cpu: 6, gpu: null, frame: 11 }, death: { cpu: 7, gpu: null, frame: null } },
    ]);
    expect(e).toEqual({
      kill: { cpu: 5, gpu: 10, frame: 10 },
      death: { cpu: 7, gpu: null, frame: null },
    });
  });

  it('aggregates rounds and asks for a third when they disagree by more than 0.5 ms', () => {
    const r = (c, g) => ({
      cpu: { med: c, p99: c + 1 },
      gpu: { med: g },
      draws: 300,
      verts: 1000,
      long: 0,
    });
    const agg = aggregate([r(4, 10), r(4.2, 10.1)]);
    expect(agg.cpuMed.v).toBeCloseTo(4.1);
    expect(agg.cpuMed.spread).toBeCloseTo(0.2);
    expect(disagree([r(4, 10), r(4.2, 10.1)])).toBe(false);
    expect(disagree([r(4, 10), r(4.7, 10)])).toBe(true);
    expect(disagree([r(4, 10), r(4, 10.6)])).toBe(true);
    expect(spread([])).toBe(0);
    // The frame interval counts; an overlapped GPU median (above its frame) does not.
    const f = (g, frame) => ({ ...r(4, g), frame });
    expect(disagree([f(5, 7), f(5, 7.8)])).toBe(true);
    expect(disagree([f(20, 7), f(23, 7.2)])).toBe(false);
    expect(disagree([f(5, 7), f(6, 7.2)])).toBe(true);
  });

  it('flags a delta over twice the spread of either side', () => {
    const m = (v, s) => ({ v, spread: s });
    expect(compare(m(5, 0.1), m(4, 0.1)).flag).toBe(true);
    expect(compare(m(4.15, 0.1), m(4, 0.1)).flag).toBe(false);
    expect(compare(m(4.4, 0.1), m(4, 0.3)).flag).toBe(false);
    expect(compare(m(4.02, 0), m(4, 0)).flag).toBe(false);
    expect(compare(m(NaN, 0), m(4, 0))).toEqual({ delta: NaN, flag: false });
  });
});

describe('chrome', () => {
  it('runs uncapped, so the GPU does not clock down between frames (2026-12-16)', () => {
    expect(CHROME_ARGS).toContain('--disable-gpu-vsync');
    expect(CHROME_ARGS).toContain('--disable-frame-rate-limit');
    expect(CHROME_ARGS).toContain('--mute-audio');
  });
});

describe('--generated', () => {
  it('reads a seed and plays over and busy on each map', () => {
    const o = settle(parseArgs(['--generated', '7', '--maps', 'highline']));
    expect(o.generated).toBe(7);
    expect(o.spots).toEqual(['over', 'busy']);
    expect(settle(parseArgs([])).generated).toBeUndefined();
    expect(settle(parseArgs(['--generated', '0'])).generated).toBe(0);
    expect(() => settle(parseArgs(['--generated', 'x']))).toThrow(/seed/);
    expect(() => settle(parseArgs(['--generated', '1', '--target', 'xeno']))).toThrow(/sweep/);
    const g = plan(settle(parseArgs(['--generated', '3', '--maps', 'landfall,seraphfall'])));
    expect(g.map(x => x.map)).toEqual(['landfall', 'seraphfall']);
    expect(g[0].spots.map(s => s.name)).toEqual(['over', 'busy']);
  });
  it('puts the seed in the page url and the cache key', () => {
    const base = { url: 'http://x', group: { map: 'landfall' } };
    expect(pageUrl({ ...base, generated: 5 })).toContain('&generated=5');
    expect(pageUrl({ ...base, generated: 0 })).toContain('&generated=0');
    expect(pageUrl(base)).not.toContain('generated');
    const k = g =>
      cacheFile(
        '/c',
        'abcdef0123456789',
        'm',
        undefined,
        'landfall.over',
        10,
        false,
        2,
        undefined,
        false,
        0,
        g,
      );
    expect(k(5)).toBe('/c/abcdef012345-m-none-landfall.over-10-v3-gen5.json');
    // Fine shadows (2026-12-29) apart from the standard ones, whose files keep their names.
    const lit = s =>
      cacheFile('/c', 'abcdef0123', 'm', '', 'a.b', 9, false, 2, undefined, false, 0, undefined, s);
    expect(lit('standard')).toBe(lit(undefined));
    expect(lit('fine')).toMatch(/-v3-fine\.json$/);
    expect(k(0)).toContain('-gen0');
    expect(k(5)).not.toBe(k(6));
    expect(k(undefined)).not.toContain('gen');
  });
});

describe('power', () => {
  const supply = (root, name, files) => {
    mkdirSync(join(root, name), { recursive: true });
    for (const [f, v] of Object.entries(files)) {
      writeFileSync(join(root, name, f), `${v}\n`);
    }
  };
  const sysfs = build => {
    const root = mkdtempSync(join(tmpdir(), 'power-'));
    build(root);
    return root;
  };
  it('treats a machine with no supply, or a missing directory, as mains', () => {
    expect(linuxOnBattery(sysfs(() => {}))).toBe(false);
    expect(linuxOnBattery('/nonexistent/power_supply')).toBe(false);
  });
  it('is on battery when a Battery discharges and no Mains or USB is online', () => {
    const root = sysfs(r => {
      supply(r, 'BAT0', { type: 'Battery', status: 'Discharging' });
      supply(r, 'AC', { type: 'Mains', online: 0 });
    });
    expect(linuxOnBattery(root)).toBe(true);
  });
  it('is on mains when a Mains or USB supply is online, or the battery charges', () => {
    const ac = sysfs(r => {
      supply(r, 'BAT0', { type: 'Battery', status: 'Discharging' });
      supply(r, 'AC', { type: 'Mains', online: 1 });
    });
    expect(linuxOnBattery(ac)).toBe(false);
    const usb = sysfs(r => {
      supply(r, 'BAT0', { type: 'Battery', status: 'Discharging' });
      supply(r, 'ucsi', { type: 'USB', online: 1 });
    });
    expect(linuxOnBattery(usb)).toBe(false);
    const full = sysfs(r => supply(r, 'BAT0', { type: 'Battery', status: 'Charging' }));
    expect(linuxOnBattery(full)).toBe(false);
  });
  it('keeps awake with caffeinate on macOS and systemd-inhibit on Linux', () => {
    expect(awakeCommand(['node', 'a'], 'darwin')).toEqual(['caffeinate', '-dimsu', 'node', 'a']);
    expect(awakeCommand(['node', 'a'], 'linux', () => true)).toEqual([
      'systemd-inhibit',
      '--what=idle:sleep',
      '--who=tiny-fps-perf',
      '--why=perf run',
      'node',
      'a',
    ]);
    expect(awakeCommand(['node'], 'linux', () => false)).toBeUndefined();
    expect(batteryMessage('darwin')).toContain('pmset -g batt');
    expect(batteryMessage('linux')).toContain('power_supply');
  });
});

describe('cache', () => {
  const key = (target, secs = 10, spot = 'highline.base') =>
    cacheFile('/c', 'abcdef0123456789', 'apple-m2', target, spot, secs);
  it('names a base spot by sha, machine, target, spot and length', () => {
    expect(key('xeno')).toBe('/c/abcdef012345-apple-m2-xeno-highline.base-10-v3.json');
    expect(key('xeno', 5)).not.toBe(key('xeno', 10));
  });
  it('gives each target, and no target, its own file', () => {
    const files = [key('xeno'), key('ninja'), key(undefined)];
    expect(new Set(files).size).toBe(3);
    expect(key(undefined)).toBe('/c/abcdef012345-apple-m2-none-highline.base-10-v3.json');
  });
  it('keeps pixel-mode numbers apart', () => {
    const at = pixel =>
      cacheFile('/c', 'abcdef0123456789', 'm', undefined, 'highline.base', 10, pixel);
    expect(at(true)).toBe('/c/abcdef012345-m-none-highline.base-10-v3-pixel.json');
    expect(at(true)).not.toBe(at(false));
    expect(at(false)).toBe(at(undefined));
    expect(settle(parseArgs(['--pixel'])).pixel).toBe(true);
    expect(settle(parseArgs([])).pixel).toBe(false);
  });

  it('sets a grain on each side, Coarse by default, and caches each grain apart', () => {
    expect(settle(parseArgs([])).art).toBe(2);
    expect(settle(parseArgs(['--art', '1'])).baseArt).toBe(1);
    const o = settle(parseArgs(['--art', '1', '--base-art', '2']));
    expect([o.art, o.baseArt]).toEqual([1, 2]);
    expect(() => settle(parseArgs(['--art', '0.75']))).toThrow(/grain/);
    const at = art =>
      cacheFile('/c', 'abcdef0123456789', 'm', undefined, 'highline.base', 10, true, art);
    expect(at(2)).toBe('/c/abcdef012345-m-none-highline.base-10-v3-pixel.json');
    expect(at(1)).toBe('/c/abcdef012345-m-none-highline.base-10-v3-pixel-art1.json');
  });
  it('misses another target on lookup, and never reads an old key', () => {
    const dir = mkdtempSync(join(tmpdir(), 'perf-cache-'));
    const at = target => cacheFile(dir, 'abcdef0123456789', 'm', target, 'highline.base', 10);
    writeCache(at('xeno'), { rounds: [1] });
    expect(readCache(at('xeno'))).toEqual({ rounds: [1] });
    expect(readCache(at('ninja'))).toBeUndefined();
    writeFileSync(join(dir, 'abcdef012345-m-highline.base-10-v2.json'), '{"rounds":[9]}');
    expect(readCache(at(undefined))).toBeUndefined();
  });
});

describe('counters', () => {
  it('takes --counters as a flag', () => {
    expect(settle(parseArgs(['--counters', '--maps', 'landfall'])).counters).toBe(true);
    expect(settle(parseArgs([])).counters).toBe(false);
  });

  it('opens the frozen page in pixel art at the Fine grain only, muted, at a fixed page size', () => {
    expect(MODES).toEqual(['pixel']);
    const url = countersUrl('http://h', 'seraphfall', 'pixel');
    expect(url).toContain('counters=1');
    expect(url).toContain('map=seraphfall');
    expect(url).toContain('pixel=1');
    expect(url).toContain('art=1');
    expect(url).toContain(`shadows=${SHADOW_DEFAULT}`);
    expect(COUNTER_ARGS).toContain('--mute-audio');
    expect(VIEWPORT).toEqual({ width: 800, height: 450 });
    expect(FRAMES).toBeGreaterThan(1);
  });

  it("holds the frozen clock until the match's chunks are in, so that its start never moves", () => {
    // An import added to the pixel chunk opened the match a frame earlier and moved every count (2026-12-29).
    const page = readFileSync(join(import.meta.dirname, '../../demo/perf.ts'), 'utf8');
    const chunks = page.slice(page.indexOf('const CHUNKS'), page.indexOf('/** Each map'));
    for (const chunk of ['render/pixel/pixel.ts', 'marks/index.ts']) {
      expect(chunks).toContain(chunk);
    }
    expect(page).toMatch(
      /while \(frozen && !probe\.drawn\) \{[^}]*await preload\(map\);[^}]*await frame\(\);/,
    );
  });

  it('prints the table in the shape of counters.data.ts', () => {
    const c = { draws: 1, verts: 2, programs: 3, bytes: 4, textures: 5 };
    expect(Object.keys(c)).toEqual(COUNTERS);
    expect(tableSource({ pixel: { 'highline.base': c } })).toBe(
      "  pixel: {\n    'highline.base': { draws: 1, verts: 2, programs: 3, bytes: 4, textures: 5 },\n  },",
    );
  });

  it('freezes the page before the probe and the game load', () => {
    const page = source('demo/perf.ts');
    expect(page.indexOf("import './perf-freeze'")).toBeLessThan(
      page.indexOf("import './perf-probe'"),
    );
    expect(page.indexOf("import './perf-freeze'")).toBeLessThan(page.indexOf('../src/'));
  });
});

describe('args', () => {
  it('parses flags and values with the defaults', () => {
    const o = settle(
      parseArgs(['--maps', 'highline,landfall', '--secs', '5', '--quick', '--no-cache']),
    );
    expect(o).toMatchObject({
      maps: ['highline', 'landfall'],
      secs: 5,
      quick: true,
      cache: false,
      rounds: 2,
      warmup: 1,
    });
    expect(settle(parseArgs([])).maps).toEqual(MAP_NAMES);
    expect(settle(parseArgs([])).spots).toEqual(SPOT_NAMES);
    expect(settle(parseArgs(['--no-events'])).events).toBe(false);
  });

  it('refuses what it does not know', () => {
    expect(() => settle(parseArgs(['--maps', 'mars']))).toThrow(/unknown map/);
    expect(() => settle(parseArgs(['--spots', 'far']))).toThrow(/unknown spot/);
    expect(() => parseArgs(['--secs'])).toThrow(/needs a value/);
    expect(() => parseArgs(['x'])).toThrow(/unexpected/);
    expect(() => settle(parseArgs(['--secs', '0']))).toThrow(/at least/);
    expect(() => vec('1,2', 'at')).toThrow(/x,y,z/);
    expect(vec('1,2.5,-3', 'at')).toEqual([1, 2.5, -3]);
  });
});

describe('level of detail', () => {
  it("mirrors the game's own switch distances", () => {
    const constants = source('src/client/render/constants.ts');
    expect(constants).toMatch(/\[NEAR, CLOSE\] = \[10, 4\]/);
    expect(RUNNER_NEAR).toBe(10);
    expect(RUNNER_CLOSE).toBe(4);
    const lod = source('src/client/highline/lod.ts');
    expect(lod).toContain(`DETAIL_NEAR = ${DETAIL_REACH.highline}`);
    // Only Highline's level hands detail to layDetail(): the other maps have one level of scenery.
    expect(source('src/client/highline/highline.ts')).toContain('layDetail');
    for (const key of ['landfall', 'seraph', 'moonbase']) {
      const found = spawnSync('grep', ['-rl', 'layDetail', `src/client/${key}`], {
        cwd: root,
        encoding: 'utf8',
      });
      expect(found.stdout.trim()).toBe('');
    }
    expect(source('src/client/render/fill.ts')).toContain(
      'd < CLOSE * S.reach ? 3 : +(d < NEAR * S.reach)',
    );
    expect(source('src/client/survival/horde.ts')).toContain('d < CLOSE ? 2 : +(d < NEAR)');
    expect([3, 9, 40].map(d => crawlerLod(d).lod)).toEqual([2, 1, 0]);
  });

  it("picks a runner's level by distance", () => {
    expect(runnerLod(3).lod).toBe(3);
    expect(runnerLod(3.99).lod).toBe(3);
    expect(runnerLod(4).lod).toBe(1);
    expect(runnerLod(9.99).lod).toBe(1);
    expect(runnerLod(10).lod).toBe(0);
    expect(runnerLod(40).name).toContain('lod 0');
  });

  it("picks the scenery's level by distance, on the map that has one", () => {
    expect(sceneryLod('highline', 3).lod).toBe(1);
    expect(sceneryLod('highline', 49).name).toContain('fine');
    expect(sceneryLod('highline', 50).name).toContain('stand-in');
    expect(sceneryLod('landfall', 3).name).toBe('single level');
  });

  it("derives a character's spots at 3, 9, 40 m and a crowd, each at its level", () => {
    const cam = TARGETS.highline.cams.close;
    const spots = characterSpots(cam, 1);
    expect(spots.map(s => s.name)).toEqual(['close', 'near', 'far', 'crowd']);
    expect(spots.map(s => s.dist)).toEqual([3, 9, 40, 6]);
    expect(spots.map(s => s.lod)).toEqual([
      'lod 3 (d<4)',
      'lod 1 (4<=d<10)',
      'lod 0 (d>=10)',
      'lod 1 (4<=d<10)',
    ]);
    expect(spots[3].runners).toHaveLength(8);
    expect(spots[3].runners.every(r => r.d >= 6 && r.d < 10 && r.role === 1)).toBe(true);
    expect(spots[0].runners).toEqual([{ role: 1, d: 3, side: 0, swing: 0.75 }]);
  });

  it("derives a point's spots: 3, 15 m, past the switch distance and the high view", () => {
    const dir = heading({ at: [10, 20, 30], yaw: 0 });
    expect(dir[0]).toBeCloseTo(0);
    expect(dir[1]).toBeCloseTo(-1);
    const spots = pointSpots('highline', [10, 20, 30], dir);
    expect(spots.map(s => s.name)).toEqual(['close', 'near', 'far', 'over']);
    expect(spots[0].dist).toBeCloseTo(3);
    expect(spots[1].dist).toBeCloseTo(15);
    expect(spots[2].dist).toBeCloseTo(60);
    expect(spots[2].dist).toBeGreaterThan(DETAIL_REACH.highline);
    expect(spots.map(s => s.lod)).toEqual([
      'fine (d<50)',
      'fine (d<50)',
      'stand-in (d>=50)',
      'stand-in (d>=50)',
    ]);
    // The eye stands behind the point (yaw 0 looks toward -z: the eye is at greater z), 1.7 m over it.
    expect(spots[0].eye[2]).toBeGreaterThan(30);
    expect(spots[0].eye[1]).toBeCloseTo(21.7);
    expect(spots[3].eye[1]).toBeCloseTo(65);
    expect(pointSpots('landfall', [0, 0, 0], dir)[2].lod).toBe('single level');
  });

  it('faces --look from --at', () => {
    const [x, z] = heading({ at: [0, 0, 0], look: [10, 0, 0] });
    expect(x).toBeCloseTo(1);
    expect(z).toBeCloseTo(0);
    const spots = pointSpots('highline', [0, 0, 0], [1, 0]);
    expect(spots[0].eye[0]).toBeLessThan(0);
  });
});

describe('spots', () => {
  it('has four perf spots on each of the four maps, from the shots cameras, and hot but on Highline', () => {
    expect(Object.keys(MAPS).sort()).toEqual([...MAP_NAMES].sort());
    for (const map of MAP_NAMES) {
      const spots = mapSpots(map);
      const names = map === 'highline' ? SPOT_NAMES.filter(n => n !== 'hot') : SPOT_NAMES;
      expect(spots.map(s => s.name)).toEqual(names);
      for (const s of spots) {
        expect(s.eye).toHaveLength(3);
        expect(s.at).toHaveLength(3);
      }
      expect(spots.find(s => s.name === 'close').runners).toHaveLength(5);
    }
  });

  it("stages the user's lag spots (2026-12-18): the forest, a saber cut by the lava, a ship up high", () => {
    const hot = map => mapSpots(map).find(s => s.name === 'hot');
    const forest = hot('landfall');
    expect(forest.cam).toBe('hot_forest');
    expect(forest.runners).toBeUndefined();
    expect(forest.ship).toBeUndefined();
    // On red's path into the forest (FOREST.path, x 88 to 122, z 185 to 190), looking inland along it.
    expect(forest.eye[0]).toBeGreaterThan(88);
    expect(forest.eye[2]).toBeGreaterThan(185);
    expect(forest.eye[2]).toBeLessThan(190);
    expect(forest.at[0]).toBeGreaterThan(forest.eye[0]);

    const stairs = hot('seraphfall');
    expect(stairs.cam).toBe('hot_stairs');
    // On Hell's crust (y -14, the eye 1.6 m over it) at the stair's foot (x 16.5), lava ahead (z < 115).
    expect(stairs.eye[1]).toBeCloseTo(-12.4);
    expect(stairs.eye[0]).toBeLessThan(16.5);
    expect(stairs.at[2]).toBeLessThan(115);
    // Three foe ninjas (role 1), the first 2.5 m ahead, still, cutting: all within lod 3.
    expect(stairs.runners[0]).toEqual({ role: 1, d: 2.5, side: 0, swing: 0, attack: 'saber' });
    expect(stairs.runners).toHaveLength(3);
    for (const r of stairs.runners) {
      expect(r).toMatchObject({ role: 1, swing: 0, attack: 'saber' });
      expect(runnerLod(Math.hypot(r.d, r.side)).name).toBe('lod 3 (d<4)');
    }
    expect(stairs.lod).toBe('lod 3 (d<4), 3 cutting');

    const ship = hot('tranquility');
    expect(ship.cam).toBe('hot_ship');
    expect(ship.ship).toBe(true);
    expect(ship.runners).toBeUndefined();
    // High over the crater (y 0), under the seam (300) and looking down within the ship's pitch.
    expect(ship.eye[1]).toBeGreaterThan(100);
    expect(ship.eye[1]).toBeLessThan(300);
    const [dx, dy, dz] = ship.at.map((v, i) => v - ship.eye[i]);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    expect(pitch).toBeLessThan(-0.3);
    expect(pitch).toBeGreaterThan(-1.25);
  });

  it('--hot is the quick profile: a tour of moving scenes, 5 s, no warm-up, events by a saber fight', () => {
    const o = settle(parseArgs(['--hot']));
    expect(o).toMatchObject({ hot: true, secs: 5, warmup: 0, events: 'attack', maps: MAP_NAMES });
    const groups = plan(o);
    // Highline has neither a tour nor a hot spot: left out.
    expect(groups.map(g => [g.map, g.spots.map(s => s.name)])).toEqual([
      ['tranquility', ['hot', 'camp', 'wide', 'fight', 'close']],
      ['landfall', ['hot', 'over', 'shore', 'rocks']],
      ['seraphfall', ['hot', 'wide', 'heart', 'lava']],
    ]);
    // The events only where a saber fight is staged: Seraphfall.
    expect(groups.map(g => [g.map, eventsIn(o.events, g)])).toEqual([
      ['tranquility', false],
      ['landfall', false],
      ['seraphfall', true],
    ]);
    // Given spots win: the old hot spot alone, still.
    expect(
      plan(settle(parseArgs(['--hot', '--spots', 'hot']))).map(g => g.spots.map(s => s.cam)),
    ).toEqual([['hot_ship'], ['hot_forest'], ['hot_stairs']]);
    expect(settle(parseArgs(['--hot', '--secs', '10'])).secs).toBe(10);
    expect(settle(parseArgs(['--hot', '--spots', 'base,hot'])).spots).toEqual(['base', 'hot']);
    expect(settle(parseArgs(['--hot', '--no-events'])).events).toBe(false);
    expect(settle(parseArgs(['--hot', '--maps', 'landfall'])).maps).toEqual(['landfall']);
    // Without it, nothing changes.
    expect(settle(parseArgs([]))).toMatchObject({ hot: false, secs: 10, events: true });
    expect(eventsIn(true, groups[0])).toBe(true);
    expect(eventsIn(false, groups[2])).toBe(false);
  });

  it('tours scenes 4 to 6 a map, each moving on a fixed path or fighting, the ship climbing', () => {
    for (const map of ['tranquility', 'landfall', 'seraphfall']) {
      const spots = tourSpots(map);
      expect(spots.length).toBeGreaterThanOrEqual(4);
      expect(spots.length).toBeLessThanOrEqual(6);
      expect(spots[0].name).toBe('hot');
      for (const s of spots) {
        // Something moves in every scene: the camera on its path (or attackers).
        expect(s.move || s.runners?.some(r => r.attack)).toBeTruthy();
        expect(s.eye).toHaveLength(3);
      }
    }
    expect(tourSpots('highline')).toEqual([]);
    const climb = tourSpots('tranquility')[0];
    expect(climb.ship).toBe(true);
    expect(climb.move.eye[1]).toBeGreaterThan(climb.eye[1] + 50);
    // Tranquility has no ninja: its fighters fire their class's weapon.
    const fight = tourSpots('tranquility').find(s => s.name === 'fight');
    expect(fight.runners.every(r => r.attack === 'fire' && r.role === undefined)).toBe(true);
    // A scene replays alone as named cameras, staged the same.
    const [g] = plan(settle(parseArgs(['--target', 'tranquility', '--cams', 'tour_fight'])));
    expect(g.spots[0]).toMatchObject({ move: fight.move, runners: fight.runners });
  });

  it('sums a tour per map and names each big drop with its replay', () => {
    const at = (id, frame, cam) => ({
      id,
      cam,
      branch: { frame: { v: frame }, cpuMed: { v: 5 }, gpuMed: { v: 8 } },
    });
    const lines = mapLines([
      at('tranquility.hot', 8, 'tour_climb'),
      at('tranquility.camp', 9, 'tour_camp'),
      at('tranquility.wide', 24, 'tour_wide'),
      at('landfall.hot', 30, 'hot_forest'),
    ]);
    expect(lines[0]).toMatch(
      /^map tranquility \(3 scenes, medians\): frame 9.00, CPU 5.00, GPU 8.00 ms; worst tranquility.wide 24.00/,
    );
    expect(lines[1]).toMatch(
      /drop: tranquility.wide 24.00 ms .* --target tranquility --cams tour_wide/,
    );
    // A map of one spot gets no line.
    expect(lines).toHaveLength(2);
    expect(DROP_MS).toBeCloseTo(16.67, 2);
  });

  it('moves a scene out to `move` and back over MOVE_PERIOD, the same at the same time', () => {
    const s = { eye: [0, 10, 0], at: [0, 0, -10], move: { eye: [10, 20, 0], at: [0, 0, -20] } };
    expect(poseAt(s, 0)).toEqual({ eye: [0, 10, 0], at: [0, 0, -10], v: [2, 2, 0] });
    expect(poseAt(s, MOVE_PERIOD / 2).eye).toEqual([10, 20, 0]);
    expect(poseAt(s, MOVE_PERIOD / 4).at).toEqual([0, 0, -15]);
    expect(poseAt(s, (MOVE_PERIOD * 3) / 4).v).toEqual([-2, -2, -0]);
    expect(poseAt(s, MOVE_PERIOD + 1)).toEqual(poseAt(s, 1));
    expect(poseAt({ eye: [1, 2, 3], at: [4, 5, 6] }, 3)).toEqual({
      eye: [1, 2, 3],
      at: [4, 5, 6],
      v: [0, 0, 0],
    });
  });

  it('plans the hot spots alone, and the whole sweep with them, leaving Highline out of hot', () => {
    const hot = plan(settle(parseArgs(['--spots', 'hot'])));
    expect(hot.map(g => [g.map, g.spots.map(s => s.name)])).toEqual([
      ['tranquility', ['hot']],
      ['landfall', ['hot']],
      ['seraphfall', ['hot']],
    ]);
    const all = plan(settle(parseArgs([])));
    expect(all.map(g => [g.map, g.spots.at(-1).name])).toEqual([
      ['highline', 'close'],
      ['tranquility', 'hot'],
      ['landfall', 'hot'],
      ['seraphfall', 'hot'],
    ]);
    expect(plan(settle(parseArgs(['--maps', 'highline', '--spots', 'hot'])))).toEqual([]);
    const two = plan(settle(parseArgs(['--maps', 'landfall,seraphfall', '--spots', 'base,hot'])));
    expect(two.map(g => g.spots.map(s => s.name))).toEqual([
      ['base', 'hot'],
      ['base', 'hot'],
    ]);
  });

  it('plans the sweep, a character, a point and named cameras', () => {
    const sweep = plan(settle(parseArgs(['--maps', 'highline,landfall', '--spots', 'base,close'])));
    expect(sweep.map(g => [g.map, g.spots.map(s => s.name)])).toEqual([
      ['highline', ['base', 'close']],
      ['landfall', ['base', 'close']],
    ]);
    const hunter = plan(settle(parseArgs(['--target', 'hunter', '--map', 'landfall'])));
    expect(hunter).toHaveLength(1);
    expect(hunter[0].map).toBe('landfall');
    expect(hunter[0].spots[0].runners[0].role).toBe(4);
    expect(plan(settle(parseArgs(['--target', 'astronaut'])))[0].spots[0].runners[0].role).toBe(2);
    const point = plan(settle(parseArgs(['--target', 'highline', '--at', '10,26,200'])));
    expect(point[0].spots.map(s => s.name)).toEqual(['close', 'near', 'far', 'over']);
    const cams = plan(settle(parseArgs(['--target', 'landfall', '--cams', 'wade,shore'])));
    expect(cams[0].spots.map(s => s.name)).toEqual(['wade', 'shore']);
    expect(() => plan(settle(parseArgs(['--target', 'nothing'])))).toThrow(/unknown target/);
  });

  it('plays --game assault on the landing, around the --at point', () => {
    const [g] = plan(
      settle(parseArgs(['--target', 'landfall', '--game', 'assault', '--at', '50,2,58'])),
    );
    expect(g).toMatchObject({ map: 'landfall', mode: 'assault' });
    expect(g.spots.map(s => s.name)).toEqual(['close', 'near', 'far', 'over']);
    // The spots stand round the point asked: the close one within 3 m of it, the others beyond.
    expect(Math.hypot(g.spots[0].at[0] - 50, g.spots[0].at[2] - 58)).toBeLessThan(5);
    const url = pageUrl({ url: 'http://x', group: g, pixel: true });
    const mode = modeOf(new URL(url).searchParams.get('mode'));
    expect(mode).toBe('assault');
    // The page builds the world of that mode, not Landfall's capture-the-flag one (demo/perf.ts).
    expect(mapOf('landfall', mode)).not.toBe(MAPS.landfall);
    expect(
      readFileSync(join(fileURLToPath(import.meta.url), '../../../demo/perf.ts'), 'utf8'),
    ).toMatch(/def = mapOf\(map, mode, undefined, boss\);/);
  });

  it('plays the Jarl in his den for --maps landfall --game boss', () => {
    const [g] = plan(settle(parseArgs(['--maps', 'landfall', '--game', 'boss'])));
    expect(g).toMatchObject({ map: 'landfall', mode: 'boss' });
    const page = readFileSync(
      join(fileURLToPath(import.meta.url), '../../../demo/perf.ts'),
      'utf8',
    );
    // The page names the boss to the world, the room and the client alike.
    expect(page).toMatch(/BOSS_KINDS\.find\(k => k != 'dictator' && BOSSES\[k\]\.map == map\)/);
    expect(mapOf('landfall', 'boss', undefined, 'jarl')).not.toBe(mapOf('landfall', 'boss'));
  });

  it('plans a creature in a survival room, next to a runner at the same spots', () => {
    for (const [target, { role, kind, versus }] of Object.entries(CREATURES)) {
      const [g, ...more] = plan(settle(parseArgs(['--target', target, '--ref', 'origin/master'])));
      expect(more).toEqual([]);
      expect(g).toMatchObject({ map: 'highline', mode: 'survival', versus });
      expect(g.spots.map(s => s.name)).toEqual(['close', 'near', 'far', 'crowd']);
      const [reference] = plan(settle(parseArgs(['--target', versus])));
      g.spots.forEach((s, i) => {
        const t = g.twin[i];
        expect([t.name, t.eye, t.at]).toEqual([s.name, s.eye, s.at]);
        expect(s.runners).toEqual(t.runners.map(r => ({ ...r, role, kind })));
        // The level the character's spot is named for, however far aside it stands.
        expect(t.lod).toBe(reference.spots[i].lod);
        for (const r of t.runners) {
          expect(runnerLod(Math.hypot(r.d, Math.abs(r.side) + r.swing)).name).toBe(t.lod);
        }
      });
    }
    expect(CREATURES.crawler.versus).toBe('xeno');
    expect(CREATURES.zombie.versus).toBe('marine');
  });

  it('keeps the two worst spots under --quick', () => {
    const q = quick(plan(settle(parseArgs(['--maps', 'highline']))));
    expect(q[0].spots.map(s => s.name)).toEqual(['heavy', 'close']);
    const c = quick(plan(settle(parseArgs(['--target', 'ninja']))));
    expect(c[0].spots.map(s => s.name)).toEqual(['close', 'crowd']);
    const p = quick(plan(settle(parseArgs(['--target', 'highline', '--at', '1,2,3']))));
    expect(p[0].spots.map(s => s.name)).toEqual(['close', 'over']);
  });

  it('finds the map a change touches', () => {
    expect(affectedMaps(['src/client/seraph/chain.ts'])).toEqual(['seraphfall']);
    expect(affectedMaps(['src/shared/moon.ts', 'src/client/palms/x.ts'])).toEqual([
      'tranquility',
      'landfall',
    ]);
    expect(affectedMaps(['src/client/ninja/x.ts'])).toEqual(['highline']);
  });

  it('lists every file of the page for the reference build', () => {
    for (const f of PERF_FILES) {
      expect(source(f).length).toBeGreaterThan(0);
    }
    const imports = [...source('demo/perf.ts').matchAll(/from '\.\/([\w-]+)'/g)].map(
      m => `demo/${m[1]}.ts`,
    );
    for (const f of imports) {
      expect(PERF_FILES).toContain(f);
    }
    expect(source('demo/perf.ts')).toContain("import './perf-probe'");
    // What a tree from before the crawlers lacks is never imported at run time (demo/had.ts).
    expect(PERF_FILES).toContain('demo/had.ts');
    expect(source('demo/perf-horde.ts')).not.toMatch(/^import (?!type).*survival\/(crawler|kit)/m);
  });
});

describe('report', () => {
  const agg = (c, g, spreadC = 0.1) => ({
    rounds: 2,
    cpuMed: { v: c, spread: spreadC },
    cpuP99: { v: c + 2, spread: 0 },
    gpuMed: { v: g, spread: 0.1 },
    draws: { v: 300, spread: 0 },
    verts: { v: 250000, spread: 0 },
    long: { v: 0, spread: 0 },
  });

  it('prints a row with its deltas and flags a change over twice the spread', () => {
    const s = {
      id: 'highline.base',
      dist: 3.45,
      lod: 'lod 3 (d<4)',
      branch: agg(5, 10),
      base: agg(4, 10),
    };
    expect(row(s)).toEqual([
      'highline.base',
      '3.5',
      'lod 3 (d<4)',
      '5.00/7.00',
      '10.00',
      '-',
      '-',
      '300',
      '250.0k',
      '0',
      '+1.00/0.00!',
    ]);
    const quiet = { ...s, branch: agg(4.1, 10) };
    expect(row(quiet).at(-1)).toBe('+0.10/0.00');
    expect(row({ ...s, base: undefined }).at(-1)).toBe('-');
  });

  it('flags a GPU above the frame interval and judges the delta on the frame (2026-12-17)', () => {
    const at = (c, g, frame) => ({ ...agg(c, g), frame: { v: frame, spread: 0.1 } });
    expect(overlaps(at(5, 23, 9.4))).toBe(true);
    expect(overlaps(at(5, 8, 9.4))).toBe(false);
    expect(overlaps(agg(5, 23))).toBe(false);
    expect(overlaps(undefined)).toBe(false);
    // Either side overlapping moves the verdict to the frame interval.
    const s = { id: 'a.busy', branch: at(5, 23, 8.4), base: at(5, 24, 9.4) };
    const d = deltas(s.branch, s.base);
    expect(d.onFrame).toBe(true);
    expect(d.gpu.delta).toBeCloseTo(-1, 5);
    expect(d.gpu.flag).toBe(true);
    expect(deltas(at(5, 8, 9), at(5, 9, 9.5)).onFrame).toBe(false);
    const base = { ...s, base: at(5, 8, 9.4) };
    expect(deltas(base.branch, base.base).onFrame).toBe(true);
    const r = row(s);
    expect(r[4]).toBe('23.00*');
    expect(r.at(-1)).toBe('0.00/-1.00f!');
    const t = text({
      branch: 'a',
      secs: 10,
      rounds: 2,
      warmup: 1,
      spots: [s],
      events: {},
      firstDraw: {},
      notes: [],
    });
    expect(t).toContain('GPU overlaps');
  });

  it("prints the base's events and each event's change (2026-12-18)", () => {
    const branch = { kill: { cpu: 7.2, gpu: 18, frame: 16.9 }, glory: { cpu: 9, gpu: null } };
    const base = {
      kill: { cpu: 6.9, gpu: 17.5, frame: 16.7 },
      death: { cpu: 8, gpu: null, frame: 20 },
    };
    const line = eventLine(branch, base);
    expect(line).toContain('kill 7.2 cpu/18.0 gpu/16.9 frame (base 6.9/17.5/16.7: +0.3/+0.5/+0.2)');
    expect(line).toContain('glory 9.0 cpu (base: none)');
    expect(line).toContain('death none (base 8.0 cpu/20.0 frame)');
    expect(eventLine(branch)).toBe('kill 7.2 cpu/18.0 gpu/16.9 frame, glory 9.0 cpu');
    expect(eventLine({}, undefined)).toBe('none');
    const t = text({
      branch: 'a',
      ref: 'b',
      secs: 10,
      rounds: 2,
      warmup: 1,
      spots: [
        {
          id: 'landfall.busy',
          branch: { ...agg(5, 10), fast: { v: 12, spread: 0 } },
          base: { ...agg(5, 10), fast: { v: 0, spread: 0 } },
        },
      ],
      events: { landfall: branch },
      baseEvents: { landfall: base },
      firstDraw: {},
      notes: [],
    });
    expect(t).toContain('events landfall (worst frame within 3 of each, ms): kill 7.2');
    expect(t).toContain('(base 6.9/17.5/16.7');
    expect(t).toMatch(/rAF bursts.*landfall\.busy 12\/0 base/);
  });

  it('flags a spot whose rounds read two frame regimes (2026-12-18)', () => {
    const at = (frame, spread) => ({ ...agg(6, 20), frame: { v: frame, spread } });
    expect(regimes(at(7.1, 18))).toBe(true);
    expect(regimes(at(25, 0.6))).toBe(false);
    expect(regimes(agg(6, 20))).toBe(false);
    expect(regimes(undefined)).toBe(false);
    const t = text({
      branch: 'a',
      secs: 10,
      rounds: 3,
      warmup: 1,
      spots: [{ id: 'landfall.busy', branch: at(24.4, 0.6), base: at(7.1, 18) }],
      events: {},
      firstDraw: {},
      notes: [],
    });
    expect(t).toMatch(/two regimes: landfall\.busy/);
  });

  it('aligns a table and writes the run', () => {
    expect(table([['a', 'bb']], ['x', 'y'])).toBe('x  y\na  bb');
    const run = {
      branch: 'abc1234',
      ref: 'def5678',
      secs: 10,
      rounds: 2,
      warmup: 1,
      spots: [{ id: 'highline.base', branch: agg(5, 10), base: agg(4, 10) }],
      events: { highline: { death: { cpu: 21.5, gpu: null } } },
      firstDraw: { highline: 1234 },
      notes: ['a note'],
    };
    const t = text(run);
    expect(t).toContain('perf abc1234 against def5678');
    expect(t).toContain('death 21.5 cpu');
    expect(t).toContain('first draw highline: 1234 ms');
    expect(t).toContain('a note');
    expect(t).toContain('worst frame within 3 of each');
    const versus = { target: 'crawler', runner: 'xeno', skipped: 'origin/master' };
    const own = text({ ...run, ref: undefined, versus });
    expect(own.split('\n')[1]).toMatch(
      /crawler, .*branch only.*against a xeno.*not.*origin\/master/,
    );
    expect(own).toContain('worst frame while each lasts');
  });
});

describe('--rank (2026-12-19)', () => {
  it('parses a rank from 1 to 10, off by default', async () => {
    const { RANK_MAX } = await import('../../src/shared/rank/data.ts');
    expect(RANK_MAX).toBe(10);
    expect(settle(parseArgs([])).rank).toBe(0);
    expect(settle(parseArgs(['--rank', '5'])).rank).toBe(5);
    expect(() => settle(parseArgs(['--rank', '11']))).toThrow(/1 to 10/);
    expect(() => settle(parseArgs(['--rank', '0']))).toThrow(/1 to 10/);
  });
  it('puts it in the page URL and the cache name', () => {
    const group = { map: 'highline', spots: [] };
    expect(pageUrl({ url: 'http://x', group, rank: 5 })).toMatch(/&art=2&rank=5&aa=base$/);
    const at = rank =>
      cacheFile(
        '/c',
        'abcdef0123456789',
        'm',
        undefined,
        'h.base',
        10,
        false,
        2,
        undefined,
        false,
        rank,
      );
    expect(at(0)).not.toContain('rank');
    expect(at(5)).toMatch(/-rank5\.json$/);
  });
});

describe('--aa (2026-12-19)', () => {
  it("keeps the renderer's own anti-aliasing unless told, on the base always", () => {
    expect(AA_NAMES).toEqual(['base', ...AA_MODES]);
    expect(settle(parseArgs([])).aa).toBe('base');
    expect(settle(parseArgs(['--aa', 'smaa'])).aa).toBe('smaa');
    expect(() => settle(parseArgs(['--aa', 'taa']))).toThrow(/unknown anti-aliasing/);
    const group = { map: 'highline', spots: [] };
    expect(pageUrl({ url: 'http://x', group, aa: 'fxaa' })).toMatch(/&aa=fxaa$/);
  });
});

describe('--game and --champion (2026-12-19)', () => {
  it('parses both, off by default, and takes every GameMode', () => {
    expect([...GAME_NAMES]).toEqual([...GAME_MODES]);
    const off = settle(parseArgs([]));
    expect([off.game, off.champion]).toEqual([undefined, false]);
    const on = settle(parseArgs(['--game', 'escort', '--champion']));
    expect([on.game, on.champion]).toEqual(['escort', true]);
    expect(() => settle(parseArgs(['--game', 'chess']))).toThrow(/unknown game/);
  });
  it('gives each group the mode, and keeps a creature room survival', () => {
    expect(plan(settle(parseArgs(['--maps', 'highline']))).every(g => !g.mode)).toBe(true);
    const g = plan(settle(parseArgs(['--maps', 'highline', '--game', 'zone'])));
    expect(g.every(x => x.mode === 'zone')).toBe(true);
    const c = plan(settle(parseArgs(['--target', 'crawler', '--game', 'zone'])));
    expect(c[0].mode).toBe('survival');
  });
  it('puts them in the page URL', () => {
    const group = { map: 'highline', mode: 'escort', spots: [] };
    const on = pageUrl({ url: 'http://x', group, champion: true });
    expect(on).toContain('&mode=escort');
    expect(on).toContain('&champion=1');
    expect(pageUrl({ url: 'http://x', group: { map: 'highline', spots: [] } })).toBe(
      'http://x/perf.html?map=highline&bots=9&mode=ctf&pixel=0&art=2&aa=base',
    );
  });
  it('caches each on and off run apart', () => {
    const at = (game, champion) =>
      cacheFile(
        '/c',
        'abcdef0123456789',
        'm',
        undefined,
        'highline.base',
        10,
        false,
        2,
        game,
        champion,
      );
    const files = [at(), at('ctf'), at('escort'), at('ctf', true), at('escort', true)];
    expect(files[0]).toBe(files[1]);
    expect(new Set(files).size).toBe(4);
    expect(at('escort', true)).toBe(
      '/c/abcdef012345-m-none-highline.base-10-v3-escort-champion.json',
    );
  });
});

describe('the palace, the boss arena', () => {
  it('is named alone, never in all, and always played in the boss mode', () => {
    expect(settle(parseArgs([])).maps).not.toContain('palace');
    const o = settle(parseArgs(['--maps', 'palace']));
    expect(o.maps).toEqual(['palace']);
    const [g] = plan(o);
    expect(g.mode).toBe('boss');
    expect(g.spots.map(s => [s.name, s.cam])).toEqual([
      ['base', 'bunker'],
      ['busy', 'perf_floor'],
      ['heavy', 'overview'],
      ['close', 'perf_stands'],
      ['hot', 'perf_hot'],
    ]);
    // The close spot stages its row of runners on the floor; the busy and hot ones fight.
    expect(g.spots.find(s => s.name === 'close').runners).toHaveLength(5);
    expect(eventsIn('attack', g)).toBe(true);
    expect(plan(settle(parseArgs(['--maps', 'palace', '--game', 'boss'])))[0].mode).toBe('boss');
    expect(() => settle(parseArgs(['--maps', 'nowhere']))).toThrow(/palace/);
  });

  it('takes --target palace and --hot on it, each scene moving or fighting', () => {
    const t = plan(settle(parseArgs(['--target', 'palace', '--spots', 'hot,heavy'])));
    expect(t.map(g => [g.map, g.mode, g.spots.map(s => s.name)])).toEqual([
      ['palace', 'boss', ['heavy', 'hot']],
    ]);
    const cams = plan(settle(parseArgs(['--target', 'palace', '--cams', 'stands'])));
    expect(cams[0]).toMatchObject({ map: 'palace', mode: 'boss' });
    const at = plan(settle(parseArgs(['--target', 'palace', '--at', '0,0,0'])));
    expect(at[0].mode).toBe('boss');
    const [hot] = plan(settle(parseArgs(['--hot', '--maps', 'palace'])));
    expect(hot.spots.map(s => s.name)).toEqual(['hot', 'over', 'floor', 'stands']);
    for (const s of tourSpots('palace')) {
      expect(s.move || s.runners?.some(r => r.attack)).toBeTruthy();
    }
    // A change to the palace or the boss's client measures the palace.
    expect(affectedMaps(['src/client/palace/crowd.ts'])).toEqual(['palace']);
  });
});
