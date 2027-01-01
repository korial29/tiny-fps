// What is heard of the special attacks of the guards' chief: each warning told from the others at once, its blow as it falls, what
// flies heard to go by, and the turns of his whirl.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cpuOf, rms, sound } from '../../../../../test/sfx';
import { CRESCENT, RING, SLAM, SPECIAL, WHIRL } from '../../../../shared/caves/chief/data';
import { crescentAt, lengthOf, ringAt } from '../../../../shared/caves/chief/state';
import type { Duel } from '../../../../shared/caves/chief/state';
import { STILL } from '../../../../shared/physics';
import type { PlayerState } from '../../../../shared/types';
import { tellDuel } from '../../../guards/specials/clock';
import { setGuards } from '../../../guards/state';
import type { Vec3 } from '../../../mesh';
import { GRUNTS } from '../../../voice/guard/grunts';
import type { Audio, Clip } from '../../audio';
import { bandpass } from '../../bandpass';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import { CHIEF_IDS } from './ids';
import { createChief, PASSES } from './index';
import { LATE, LEAD } from './mix';
import { goneSamples } from './gone';
import { CHIEF_SOUNDS, chiefSamples } from './render';
import { fold } from './fold';
import { GATHERS, VANISH } from './vanish';

/** What he swings and thrusts with, his men's own. */
const HIS = [SOUND.HALBERD_WIND_SWING_A, SOUND.HALBERD_THRUST_A, SOUND.HALBERD_HIT_A];
const name = (id: number) => Object.entries(SOUND).find(([, k]) => k === id)![0];
type Name = keyof typeof SOUND;

describe("the chief's sounds", () => {
  it('are each given to the bank, once, his going by the caves alone', () => {
    expect([...CHIEF_SOUNDS, SOUND.CHIEF_VANISH].sort((a, b) => a - b)).toEqual(
      Object.values(CHIEF_IDS),
    );
  });

  it('tell each warning from every other in its first fifth of a second', () => {
    const BANDS = [90, 180, 360, 720, 1440, 2880, 5760];
    /** The share of its first 0.2 s in each octave. */
    const shares = (n: Name) => {
      const s = sound(n).subarray(0, 0.2 * RATE);
      const e = BANDS.map(hz => {
        const pass = bandpass(RATE);
        return rms(s.map(x => pass(x, hz, 1.4))) ** 2;
      });
      const all = e.reduce((a, b) => a + b);
      return e.map(x => x / all);
    };
    const winds = (
      [
        ...['CHIEF_SLAM_WIND', 'CHIEF_CUT_WIND', 'CHIEF_WHIRL_WIND'],
        ...['HALBERD_WIND_THRUST_A', 'HALBERD_WIND_SWING_A'],
      ] as Name[]
    ).map(shares);
    winds.forEach((a, i) =>
      winds.slice(i + 1).forEach(b => {
        // 0, the same; 1, nothing in common.
        expect(a.reduce((m, x, k) => m + Math.abs(x - b[k]) / 2, 0)).toBeGreaterThan(0.35);
      }),
    );
  });

  it("last as long as the rules' own moments", () => {
    const secs = (n: Name) => sound(n).length / RATE;
    expect(secs('CHIEF_SLAM_WIND')).toBeCloseTo(SLAM.warn / 60, 2);
    expect(secs('CHIEF_SLAM_LEAP')).toBeCloseTo((SLAM.strike - SLAM.warn) / 60, 2);
    expect(secs('CHIEF_CUT_WIND')).toBeCloseTo(CRESCENT.warn / 60, 2);
    expect(secs('CHIEF_WHIRL_WIND')).toBeCloseTo(WHIRL.warn / 60, 2);
    expect(secs('CHIEF_WINDED')).toBeLessThan(WHIRL.after / 60 + 0.02);
  });

  it('are none of them torn by the shaper, nor flat against their peak (the user, 2026-12-31: "very saturated")', () => {
    const loops: Name[] = ['CHIEF_RING', 'CHIEF_BLADE', 'CHIEF_WHIRL'];
    for (const id of [...CHIEF_SOUNDS, SOUND.CHIEF_VANISH, ...HIS]) {
      const s = sound(name(id) as Name);
      const top = s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      const heard = s.filter(x => Math.abs(x) > 0.02 * top);
      // 6 dB of its peak over its body, and next to nothing within a tenth of that peak: 5.7 dB and 14 % in the slam before.
      expect(top / rms(heard), name(id)).toBeGreaterThan(
        loops.includes(name(id) as Name) ? 2.3 : 2.4,
      );
      expect(
        heard.filter(x => Math.abs(x) > 0.9 * top).length / heard.length,
        name(id),
      ).toBeLessThan(0.025);
    }
  });

  it('fold him away: a field that climbs, one deep fall, next to nothing, a glitter, all of it clean', () => {
    const s = fold(VANISH, 1, 0.95);
    const over = (a: number, b: number) =>
      rms(s.subarray((GATHERS + a) * RATE, (GATHERS + b) * RATE));
    expect(over(-0.25, 0)).toBeGreaterThan(2 * over(-0.9, -0.5));
    expect(over(0, 0.3)).toBeGreaterThan(3 * over(-0.25, 0));
    // The hush, the glitter over it, and it is gone.
    const hush = Math.min(...[0.4, 0.45, 0.5, 0.55, 0.6, 0.65].map(t => over(t, t + 0.05)));
    expect(hush).toBeLessThan(0.08 * over(0, 0.3));
    expect(Math.max(over(0.6, 0.7), over(0.75, 0.85))).toBeGreaterThan(1.5 * hush);
    expect(s.length / RATE).toBeLessThan(GATHERS + 2);
    // The weight in the lows, nothing that whines (the user, 2026-12-31).
    const at = (hz: number) => {
      const pass = bandpass(RATE);
      return rms(s.map(v => pass(v, hz, 1.4)));
    };
    expect(at(120)).toBeGreaterThan(2 * at(2000));
    expect(at(7000)).toBeLessThan(0.15 * at(120));
    // No harmonic of its own making but the glue's, 0.3 % (7 to 9 % by the shaper of the takes he turned down).
    const pure = fold(
      {
        tones: [
          {
            hz: [[0, 441]],
            parts: [1],
            vol: [
              [0, 1],
              [0.5, 1],
            ],
          },
        ],
        glue: 0.2,
      },
      1,
      0.95,
    ).subarray(4410, 17640);
    const holds = (hz: number) => {
      const [c, d] = [Math.cos, Math.sin].map(w =>
        pure.reduce((m, v, i) => m + v * w((2 * Math.PI * hz * i) / RATE), 0),
      );
      return Math.hypot(c, d);
    };
    expect(holds(882) + holds(1323)).toBeLessThan(0.005 * holds(441));
  });

  it('are made as the match loads, none slow enough to be felt', () => {
    for (const id of [...CHIEF_SOUNDS, SOUND.CHIEF_VANISH]) {
      const make = () => (id === SOUND.CHIEF_VANISH ? goneSamples() : chiefSamples(id));
      // His going, the longest to make: 79 ms on the Mac, 210 ms on CI's runner, red on master since #1253 (2027-01-01).
      const limit = id === SOUND.CHIEF_VANISH ? 300 : 150;
      expect(cpuOf(make, limit), name(id)).toBeLessThan(limit);
    }
  });
});

describe('the chief heard', () => {
  let played: { name: string; at?: Vec3; rate: number; t: number }[];
  let loops: { name: string; set: { v: number; rate: number; at?: Vec3; t: number }[] }[];
  let said: { clip: Clip; t: number }[];
  let cut: number;
  let t: number;
  let frame: ReturnType<typeof createChief>;
  const body = (id: number, more: Partial<PlayerState> = {}) =>
    ({
      ...STILL,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      yaw: 0,
      pitch: 0,
      ground: true,
      id,
      hp: 8,
      ...more,
    }) as PlayerState;
  const duel = (more: Partial<Duel> = {}): Duel => ({
    ...{ hp: 190, of: 190, act: 0, t: 0, low: false, rings: [], blades: [], ...more },
  });
  const goes = (d: Duel | undefined, me = body(1, { z: 7 }), him = body(4), quiet = false) => {
    tellDuel(d, 1 / 60);
    frame({ me, others: [him], eye: [me.x, 1.6, me.z], quiet });
    t++;
  };
  const special = (act: number, low = false, until = lengthOf(act, low)) => {
    for (let k = 0; k <= until; k++) {
      goes(duel({ act, t: k, low }));
    }
  };
  const all = (n: Name) => played.filter(p => p.name === n);

  beforeEach(() => {
    [played, loops, said, cut, t] = [[], [], [], 0, 0];
    setGuards([4], [4]);
    const audio: Pick<Audio, 'play' | 'loop' | 'line'> = {
      play(id, at, _db, rate = 1) {
        played.push({ name: name(id), at, rate, t });
        return () => cut++;
      },
      line(_sprite, clip) {
        said.push({ clip, t });
        return () => {};
      },
      loop(id) {
        const l: (typeof loops)[number] = { name: name(id), set: [] };
        loops.push(l);
        return { set: (v, rate, at) => void l.set.push({ v, rate, at, t }) };
      },
    };
    let n = 0;
    frame = createChief(audio, () => (n = (n + 0.37) % 1));
    goes(duel());
    [played, t] = [[], 0];
  });
  afterEach(() => {
    tellDuel(undefined, 0);
    setGuards();
  });

  it('warns of each in its own way as it starts, and says each blow once, below half his health twice', () => {
    special(SPECIAL.SLAM);
    expect(played.map(p => p.name)).toEqual(['CHIEF_SLAM_WIND', 'CHIEF_SLAM_LEAP', 'CHIEF_SLAM']);
    expect(played.map(p => p.t)).toEqual([0, SLAM.warn, SLAM.strike]);
    goes(duel());
    [played, t] = [[], 0];
    special(SPECIAL.CRESCENT, true);
    expect(played.map(p => p.name)).toEqual([
      ...['CHIEF_CUT_WIND', 'CHIEF_CUT', 'CHIEF_CUT_WIND', 'CHIEF_CUT'],
    ]);
    const cuts = all('CHIEF_CUT').map(p => p.t + LEAD.cut * 60);
    expect(Math.abs(cuts[0] - CRESCENT.warn)).toBeLessThanOrEqual(1);
    expect(Math.abs(cuts[1] - CRESCENT.warn - CRESCENT.gap)).toBeLessThanOrEqual(1);
  });

  it('sweeps by once a turn in the whirl, then runs down and leaves him out of breath', () => {
    // As the room turns him.
    let [turned, turns] = [0, 0];
    for (let k = 1; k < WHIRL.warn + WHIRL.ticks; k++) {
      turned += (WHIRL.spin * Math.min(1, k / WHIRL.warn)) / 60;
      if (turned >= 2 * Math.PI * (turns + 1)) {
        expect(Math.abs(PASSES[turns++] - k)).toBeLessThan(3);
      }
    }
    expect(PASSES).toHaveLength(turns);
    special(SPECIAL.WHIRL);
    expect(all('CHIEF_WHIRL_PASS')).toHaveLength(turns);
    for (const n of ['CHIEF_WHIRL_OFF', 'CHIEF_WINDED'] as const) {
      expect(all(n).map(p => p.t)).toEqual([WHIRL.warn + WHIRL.ticks]);
    }
    const [run] = loops.filter(l => l.name === 'CHIEF_WHIRL');
    const on = run.set.filter(s => s.v > 0).map(s => s.t);
    expect([on[0], on.at(-1)]).toEqual([WHIRL.warn, WHIRL.warn + WHIRL.ticks - 1]);
  });

  it('grunts twice a special at most, never the same twice running', () => {
    for (const act of [SPECIAL.SLAM, SPECIAL.CRESCENT, SPECIAL.WHIRL, SPECIAL.SLAM]) {
      const before = said.length;
      special(act, true);
      expect(said.length - before).toBeGreaterThan(0);
      expect(said.length - before).toBeLessThanOrEqual(2);
      goes(duel());
    }
    for (const kind of [GRUNTS.quick, GRUNTS.hard]) {
      const of = said.map(s => s.clip).filter(c => kind.includes(c));
      expect(of.length).toBeGreaterThan(1);
      of.slice(1).forEach((c, i) => expect(c).not.toBe(of[i]));
    }
  });

  it('cries out once as he passes half his health', () => {
    [96, 95, 90, 80].forEach(hp => goes(duel({ hp })));
    expect(said.map(s => s.clip)).toEqual([GRUNTS.pain[0]]);
  });

  it('brings the ring at the player and past him, its pitch falling as it goes by', () => {
    const r = ringAt({ x: 0, y: 0, z: 0 });
    for (let k = 0; k < 110; k++) {
      goes(duel({ rings: [{ ...r, t: k }] }));
    }
    const [{ set }] = loops.filter(l => l.name === 'CHIEF_RING');
    const by = ((7 - RING.from) / RING.pace) * 60;
    const loudest = set.reduce((a, b) => (b.v > a.v ? b : a));
    // Whole within 2 m of him, asked for a little ahead.
    expect(Math.abs(loudest.t - by)).toBeLessThan(22);
    expect(set[Math.round(by) - 20].rate).toBeGreaterThan(1.05);
    expect(set[Math.round(by) + 20].rate).toBeLessThan(0.95);
    goes(duel());
    expect(set.at(-1)!.v).toBe(0);
  });

  it('keeps two rings from one place apart', () => {
    const r = ringAt({ x: 0, y: 0, z: 0 });
    for (let k = 0; k < 160; k++) {
      goes(
        duel({
          rings: [k, k - SLAM.gap].filter(a => a >= 0 && a < 117).map(a => ({ ...r, t: a })),
        }),
      );
    }
    const rings = loops.filter(l => l.name === 'CHIEF_RING');
    expect(rings).toHaveLength(2);
    // Neither jumps from one to the other.
    for (const { set } of rings) {
      const on = set.filter(s => s.v > 0);
      on.slice(1).forEach((s, i) => expect(Math.abs(s.at![2] - on[i].at![2])).toBeLessThan(0.5));
    }
  });

  it('rings as a crescent is sent back, and bursts on him, not where it only flies out', () => {
    const c = crescentAt({ x: 0, y: 0, z: 7 }, 0, true);
    for (let k = 0; k < 20; k++) {
      goes(duel({ blades: [{ ...c, t: k }] }));
    }
    expect(all('CHIEF_RETURN')).toHaveLength(1);
    expect(all('CHIEF_BURST')).toHaveLength(0);
    goes(duel({ act: 0 }));
    expect(all('CHIEF_BURST')).toHaveLength(1);
    const away = crescentAt({ x: 0, y: 0, z: 7 }, Math.PI, true);
    for (let k = 0; k < 20; k++) {
      goes(duel({ blades: [{ ...away, t: k }] }));
    }
    goes(duel());
    expect(all('CHIEF_BURST')).toHaveLength(1);
  });

  it('strikes him in the whirl once a wound, his last one too', () => {
    const near = { z: 2 };
    const d = duel({ act: SPECIAL.WHIRL, t: WHIRL.warn + 20 });
    goes({ ...d, t: d.t - 1 }, body(1, near));
    goes(d, body(1, near));
    goes({ ...d, t: d.t + 1 }, body(1, { ...near, hp: 2 }));
    goes(undefined, body(1, { ...near, hp: 0, down: 60 }));
    expect(all('CHIEF_WHIRL_HIT')).toHaveLength(2);
  });

  it('is told as he comes alone, once a fight, and never under a scene', () => {
    goes(duel());
    expect(all('CHIEF_COMES')).toHaveLength(0);
    goes(undefined);
    goes(duel(), undefined, undefined, true);
    expect(all('CHIEF_COMES')).toHaveLength(0);
    goes(duel());
    goes(duel());
    expect(all('CHIEF_COMES')).toHaveLength(1);
  });

  it('stops short with him in a warning', () => {
    special(SPECIAL.SLAM, false, 20);
    goes(undefined);
    expect(cut).toBe(1);
    expect(LATE * 60).toBeGreaterThan(5);
  });
});
