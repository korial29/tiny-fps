// The landing's storm heard (the user, 2026-12-31): its loops join, its thunders ring no note, and each strike of the sky is
// heard once, on its time, from its side.
import { describe, expect, it } from 'vitest';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { BUNKERS, FLOOR, FRAME } from '../../../shared/beachhead/frame';
import { build } from '../../../shared/world';
import { STRIKE } from '../../weather/data';
import { placed, strikeOf, unplace } from '../../weather/strikes';
import type { Strike } from '../../weather/strikes';
import type { Vec3 } from '../../mesh';
import { MUSIC_RATE } from '../music';
import { rain, roof, sea, wind } from './beds';
import { burst, knock } from './burst';
import { BURST, CRACK, FAR, KNOCK, LATE, LOOP, MIX, NEAR, THUNDER } from './data';
import { createStorm, createThunders, gustAt, mixAt } from './index';
import { CRACKS, FARS, ROLLS, STORM } from './render';
import { crack, roll } from './thunder';

const rms = (s: Float32Array) => Math.sqrt(s.reduce((m, x) => m + x * x, 0) / s.length);

describe('the storm’s loops', () => {
  it.each([
    ['rain', rain, LOOP.rain],
    ['roof', roof, LOOP.roof],
    ['sea', sea, LOOP.sea],
    ['wind', wind, LOOP.wind],
  ] as const)('%s joins its end to its start, as loud on both sides', (_, make, secs) => {
    const s = make();
    expect(s).toHaveLength(secs * MUSIC_RATE);
    // The step across the seam is one of its own: under the largest of the second before it.
    let most = 0;
    for (let i = s.length - MUSIC_RATE; i < s.length; i++) {
      most = Math.max(most, Math.abs(s[i] - s[i - 1]));
    }
    expect(Math.abs(s[0] - s[s.length - 1])).toBeLessThan(most);
    const half = MUSIC_RATE / 2;
    const step = 20 * Math.log10(rms(s.subarray(0, half)) / rms(s.subarray(-half)));
    expect(Math.abs(step)).toBeLessThan(3);
  });
});

describe('its thunders', () => {
  /** How much of `s` comes back after a lag of 20 ms to 0.5 s: near 1 for a note or a steady echo. */
  const returns = (s: Float32Array) => {
    const n = Math.min(s.length, 2 * MUSIC_RATE);
    let [own, most] = [0, 0];
    for (let i = 0; i < n; i++) {
      own += s[i] ** 2;
    }
    for (let lag = 0.02 * MUSIC_RATE; lag < 0.5 * MUSIC_RATE; lag += 4) {
      let sum = 0;
      for (let i = Math.round(lag); i < n; i++) {
        sum += s[i] * s[i - Math.round(lag)];
      }
      most = Math.max(most, sum / own);
    }
    return most;
  };
  const cracks = CRACK.seeds.map(crack);
  const nears = NEAR.seeds.map(k => roll(NEAR, k));
  const fars = FAR.seeds.map(k => roll(FAR, k));

  it('ring no note and answer at no steady beat', () => {
    for (const s of [...cracks, ...nears, ...fars]) {
      expect(returns(s)).toBeLessThan(0.45);
    }
  });

  it('nor do the bursts round the first barge and the knocks of its hull, dull and struck at once', () => {
    for (const s of [...BURST.seeds.map(burst), ...KNOCK.seeds.map(knock)]) {
      expect(returns(s)).toBeLessThan(0.3);
      const struck = rms(s.subarray(0, 0.15 * MUSIC_RATE));
      expect(struck).toBeGreaterThan(1.5 * rms(s));
    }
  });

  it('come at once when near, swell and stay low when far', () => {
    const early = (s: Float32Array) => rms(s.subarray(0, 0.3 * MUSIC_RATE)) / rms(s);
    /** Zero crossings a second. */
    const high = (s: Float32Array) =>
      s.reduce((n, x, i) => n + +(i > 0 && s[i - 1] < 0 !== x < 0), 0) / (s.length / MUSIC_RATE);
    nears.forEach(s => expect(early(s)).toBeGreaterThan(1));
    fars.forEach(s => expect(early(s)).toBeLessThan(0.5));
    expect(Math.max(...fars.map(high))).toBeLessThan(Math.min(...cracks.map(high)) / 3);
  });
});

/** Every strike whose thunder comes in from..to s. */
const heardIn = (from: number, to: number) => {
  const all: Strike[] = [];
  for (let id = Math.floor(from / STRIKE.slot) - 2; id <= to / STRIKE.slot; id++) {
    const s = strikeOf(id);
    if (s && s.heard > from && s.heard <= to) {
      all.push(s);
    }
  }
  return all.sort((a, b) => a.heard - b.heard);
};

describe('the thunders’ times', () => {
  it('have each strike heard once, within a frame of its time, however late it comes', () => {
    const due = createThunders();
    const got: number[] = [];
    const end = 400 * STRIKE.slot;
    due(100);
    for (let t = 100; t < end - 1 / 60; t += 1 / 60) {
      for (const s of due(t)) {
        got.push(s.id);
        expect(t - s.heard).toBeGreaterThanOrEqual(0);
        expect(t - s.heard).toBeLessThan(1 / 59);
      }
    }
    expect(got).toEqual(heardIn(100, end - 1 / 60).map(s => s.id));
    expect(new Set(got).size).toBe(got.length);
    // Some came in the slot after their strike's.
    expect(heardIn(100, end).some(s => Math.floor(s.heard / STRIKE.slot) > s.id)).toBe(true);
  });

  it('let go those of a hidden tab, and play none twice as the clock steps back', () => {
    const due = createThunders();
    due(100);
    const back = 2000;
    expect(due(back).map(s => s.id)).toEqual(heardIn(back - LATE, back).map(s => s.id));
    const [s] = heardIn(back + 1, back + 100);
    due(s.heard - 0.01);
    expect(due(s.heard + 0.01)).toEqual([s]);
    due(s.heard - 0.01);
    expect(due(s.heard + 0.02)).toEqual([]);
  });
});

describe('the storm played', () => {
  const world = build(BEACHHEAD);
  const open: Vec3 = [30, 4, 60];
  const run = (made = true) => {
    const plays: { id: number; at: Vec3; db: number }[] = [];
    const vols: number[] = [];
    const banked: number[] = [];
    let n = 0;
    const storm = createStorm(world, {
      bank: (id, _, rate) => void (rate === MUSIC_RATE && banked.push(id)),
      play: (id, at, db) => void plays.push({ id, at: at!, db: db! }),
      loop: () => {
        const k = n++;
        return { set: v => void (vols[k] = v) };
      },
    });
    const go = (eye: Vec3, from: number, secs: number, live = true, under = 1) => {
      for (let t = from; t < from + secs; t += 1 / 30) {
        storm.frame(eye, t * 1000, live, under);
      }
    };
    if (made) {
      storm.ahead().forEach(f => f());
    }
    return { plays, vols, banked, storm, go };
  };

  it('banks every sound of it, a piece a step', () => {
    const { storm, banked, vols, go } = run(false);
    const steps = storm.ahead();
    expect(steps).toHaveLength(STORM.length);
    steps.slice(1).forEach(f => f());
    expect(banked).toEqual(STORM.slice(1).map(([id]) => id));
    // No loop is set before it can play: the swell of who stands still was never heard (2026-12-31).
    go(open, 100, 1);
    expect(vols).toEqual([]);
    steps[0]();
    go(open, 101, 1);
    expect(vols[2]).toBeGreaterThan(0.1);
  });

  it('has each thunder from its strike’s side, a crack with the near ones alone, never the same take twice running', () => {
    unplace();
    const { plays, go } = run();
    go(open, 100, 1500);
    const all = heardIn(100, 1599.9);
    const rolls = plays.filter(p => !CRACKS.includes(p.id));
    expect(rolls.slice(0, all.length)).toHaveLength(all.length);
    all.forEach((s, i) => {
      const { id, at } = rolls[i];
      expect((s.power >= THUNDER.near ? ROLLS : FARS).includes(id)).toBe(true);
      // No frame drew them: one ahead of him is heard from inland.
      const { dx, dz } = placed(s, [1, 0]);
      expect(at[0] - open[0]).toBeCloseTo(dx);
      expect(at[2] - open[2]).toBeCloseTo(dz);
    });
    expect(plays.length - rolls.length).toBe(all.filter(s => s.power > THUNDER.crack.from).length);
    for (const of of [ROLLS, FARS, CRACKS]) {
      const ids = plays.map(p => p.id).filter(id => of.includes(id));
      ids.forEach((id, i) => expect(id).not.toBe(ids[i - 1]));
    }
  });

  it('has the thunder of a strike ahead come from where its bolt was drawn', () => {
    unplace();
    const s = heardIn(100, 400).find(x => x.ahead)!;
    // The renderer's call, as he looks along z.
    const { dx, dz } = placed(s, [0, 1]);
    expect(dz).toBeGreaterThan(0.85);
    const { plays, go } = run();
    go(open, s.heard - 0.2, 0.4);
    expect(plays[0].at[0] - open[0]).toBeCloseTo(dx);
    expect(plays[0].at[2] - open[2]).toBeCloseTo(dz);
    unplace();
  });

  it('makes way for the leader’s words, its loops and its thunders, and comes back', () => {
    const under = 10 ** (-8 / 20);
    const [a, b] = [run(), run()];
    a.go(open, 100, 60);
    b.go(open, 100, 60, true, under);
    [0, 2, 3].forEach(i => {
      // Set again once it has moved by a fiftieth.
      expect(b.vols[i] / a.vols[i]).toBeGreaterThan(under * 0.95);
      expect(b.vols[i] / a.vols[i]).toBeLessThan(under * 1.05);
    });
    expect(a.plays.length).toBeGreaterThan(0);
    a.plays.forEach(({ db }, i) => expect(b.plays[i].db).toBeCloseTo(db - 8, 6));
    a.go(open, 160, 1);
    b.go(open, 160, 1);
    [0, 2, 3].forEach(i => expect(Math.abs(b.vols[i] / a.vols[i] - 1)).toBeLessThan(0.05));
  });

  it('plays none before the player is in the game', () => {
    const { plays, go } = run();
    go(open, 100, 200, false);
    expect(plays).toEqual([]);
  });

  it('drums on the roof in a bunker, and rains in the open', () => {
    const { vols, go } = run();
    go(open, 100, 3);
    expect(vols[0]).toBeGreaterThan(0.5 * MIX.rain);
    expect(vols[1] ?? 0).toBeLessThan(0.02);
    const wet = vols[0];
    go([BUNKERS[0][0], FLOOR + 1.7, BUNKERS[0][1]], 103, 3);
    expect(vols[0]).toBeLessThan(0.3 * wet);
    expect(vols[1]).toBeGreaterThan(0.8 * MIX.roof);
  });

  it('is loudest by the sea, and a murmur under it', () => {
    const [shore, hill] = [FRAME.shore, FRAME.crest].map(x => mixAt(x, 1, 0, false)[2]);
    expect(shore).toBeGreaterThan(3 * hill);
    const under = mixAt(FRAME.shore - 10, 1, 0, true);
    expect(under[0] + under[3]).toBe(0);
    expect(under[2]).toBeLessThan(0.5 * shore);
    for (let t = 0; t < 300; t += 0.5) {
      expect(gustAt(t)).toBeGreaterThanOrEqual(0);
      expect(gustAt(t)).toBeLessThanOrEqual(1);
    }
  });
});
