// The guards' halberds heard: what tells each attack apart, their weight against the katana's, and each sound once an event.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { crossings, peak, rms, sound } from '../../../../test/sfx';
import { ATTACK } from '../../../shared/halberd';
import { ATTACKS } from '../../../shared/halberd/data';
import type { PlayerState } from '../../../shared/types';
import { loadCavesKit } from '../../caves/kit';
import { load, replay } from '../../pose/report/run';
import type { Vec3 } from '../../mesh';
import { LEVELS, gain } from '../audio';
import { GROUP, LOUD } from '../levels';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { CROSSES, LATE, LEAD, NEAR } from './data';
import { createHalberds } from './index';
import { HALBERD_SOUNDS } from './render';

type Name = keyof typeof SOUND;
const secs = (n: Name) => sound(n).length / RATE;
const part = (s: Float32Array, a: number, b: number) =>
  s.subarray(Math.round(a * RATE), Math.round(b * RATE));
/** When `s` is at its loudest, seconds, by its 5 ms. */
const top = (s: Float32Array) => {
  let [t, m] = [0, 0];
  for (let a = 0; a + 0.005 < s.length / RATE; a += 0.001) {
    const v = rms(part(s, a, a + 0.005));
    if (v > m) {
      [t, m] = [a, v];
    }
  }
  return t;
};
const TAKES = ['A', 'B'] as const;

describe("the halberd's sounds", () => {
  it('are each given to the bank, once', () => {
    const own = Object.entries(SOUND).filter(([name]) => name.startsWith('HALBERD_'));
    expect([...HALBERD_SOUNDS].sort((a, b) => a - b)).toEqual(own.map(([, id]) => id));
  });

  it('tell the thrust from the swing at once: high and rising, against low and falling', () => {
    for (const k of TAKES) {
      const [thrust, swing] = [sound(`HALBERD_WIND_THRUST_${k}`), sound(`HALBERD_WIND_SWING_${k}`)];
      // Each at its full strength from the first hundredth of a second, and told apart within the first tenth.
      for (const w of [thrust, swing]) {
        expect(rms(part(w, 0, 0.01))).toBeGreaterThan(0.5 * rms(part(w, 0, 0.1)));
      }
      expect(crossings(part(thrust, 0.03, 0.1))).toBeGreaterThan(
        1.5 * crossings(part(swing, 0.03, 0.1)),
      );
      expect(crossings(part(thrust, 0.36, 0.46))).toBeGreaterThan(
        1.5 * crossings(part(thrust, 0.06, 0.16)),
      );
      expect(crossings(part(swing, 0.24, 0.34))).toBeLessThan(crossings(part(swing, 0, 0.1)));
    }
  });

  it('are over before the blade comes', () => {
    const { [ATTACK.THRUST]: thrust, [ATTACK.SWING]: swing } = ATTACKS;
    // At the slowest a play strays to.
    expect(secs('HALBERD_WIND_THRUST_A') * 1.06).toBeLessThan((thrust.strike - LEAD.thrust) / 60);
    expect(secs('HALBERD_WIND_SWING_A') * 1.06).toBeLessThan((swing.strike - LEAD.swing) / 60);
  });

  it('let go loudest as each strikes, the thrust dry, the swing wide and lower', () => {
    const other = sound('HALBERD_SWING_B');
    const swing = sound('HALBERD_SWING_A').map((x, i) => x + other[i]);
    expect(Math.abs(top(swing) - LEAD.swing / 60)).toBeLessThan(0.03);
    for (const k of TAKES) {
      const thrust = sound(`HALBERD_THRUST_${k}`);
      expect(Math.abs(top(thrust) - LEAD.thrust / 60)).toBeLessThan(0.02);
      expect(swing.length).toBeGreaterThan(2 * thrust.length);
      expect(crossings(swing)).toBeLessThan(crossings(thrust));
    }
  });

  it('hand the swing over from one side to the other as it crosses', () => {
    const [from, to] = [sound('HALBERD_SWING_A'), sound('HALBERD_SWING_B')];
    expect(rms(part(to, 0, CROSSES[0]))).toBe(0);
    expect(rms(part(from, CROSSES[1] + 0.001, 0.4))).toBeLessThan(1e-6);
    expect(rms(part(from, 0.08, 0.11))).toBeGreaterThan(rms(part(to, 0.08, 0.11)));
  });

  it('hum under everything else, even, their loop never still', () => {
    const hum = sound('HALBERD_HUM');
    const level = (n: Name) => gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
    expect(rms(hum) * level('HALBERD_HUM')).toBeLessThan(
      0.35 * rms(sound('HALBERD_WIND_SWING_A')) * level('HALBERD_WIND_SWING_A'),
    );
    const parts = Array.from({ length: 6 }, (_, i) => rms(part(hum, i / 2, i / 2 + 0.5)));
    expect(Math.max(...parts)).toBeLessThan(1.5 * Math.min(...parts));
    expect(Math.abs(hum[0] - hum.at(-1)!)).toBeLessThan(0.1);
  });

  it('run down as he dies: lower and fainter to the end', () => {
    const off = sound('HALBERD_OFF');
    expect(crossings(part(off, 0.6, 0.9))).toBeLessThan(0.6 * crossings(part(off, 0, 0.2)));
    expect(rms(part(off, 0.8, 1))).toBeLessThan(0.3 * rms(part(off, 0, 0.2)));
  });

  it('ring long for a parry, choked for a block', () => {
    const parry = sound('HALBERD_PARRIED');
    for (const k of TAKES) {
      const block = sound(`HALBERD_BLOCK_${k}`);
      // The katana's ring is left when the arc is over.
      expect(rms(part(parry, 0.4, 0.6))).toBeGreaterThan(0.02);
      expect(parry.length).toBeGreaterThan(3 * block.length);
    }
  });

  it('stay under full scale as three guards strike him at once', () => {
    const sum = new Float32Array(RATE);
    const add = (n: Name, at: number) => {
      const g = gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
      sound(n).forEach((x, i) => (sum[Math.round(at * RATE) + i] += g * x));
    };
    for (const n of ['HALBERD_THRUST_A', 'HALBERD_THRUST_B', 'HURT'] as const) {
      add(n, 0);
    }
    for (const n of ['HALBERD_SWING_A', 'HALBERD_SWING_B'] as const) {
      add(n, (LEAD.thrust - LEAD.swing) / 60 + 0.1);
    }
    add('HALBERD_HIT_A', LEAD.thrust / 60);
    add('HALBERD_HIT_B', LEAD.thrust / 60 + 0.02);
    add('HALBERD_HIT_A', LEAD.thrust / 60 + 0.1);
    // The limiter takes what is over -3 dB.
    expect(peak(sum)).toBeLessThan(1);
  });
});

describe('the halberds heard', () => {
  const EYE: Vec3 = [0, 1.6, 0];
  const name = (id: number) => Object.entries(SOUND).find(([, k]) => k === id)![0];
  let played: { name: string; at?: readonly number[]; db?: number }[];
  let cut: number;
  let hum: { volume: number; at?: readonly number[] }[];
  let heard: ReturnType<typeof createHalberds>;
  beforeAll(async () => {
    await load();
    await loadCavesKit();
  }, 60000);
  beforeEach(() => {
    [played, cut, hum] = [[], 0, []];
    heard = createHalberds(
      {
        bank: () => {},
        load: () => {},
        line: () => undefined,
        play: (id, at, db) => {
          played.push({ name: name(id), at, db });
          return () => cut++;
        },
        loop: () => ({ set: (volume, _, at) => void hum.push({ volume, at }) }),
      },
      () => 0.5,
    );
  });
  const guard = (more: Partial<PlayerState> = {}) =>
    ({
      id: 5,
      x: 0,
      y: 0,
      z: -2,
      yaw: 0,
      ...{ halberd: true, wield: true, swing: 0 },
      ...more,
    }) as PlayerState;
  const me = (more: Partial<PlayerState> = {}) =>
    ({ id: 1, x: 0, y: 0, z: 0, hp: 10, armor: 0, down: 0, ...more }) as PlayerState;
  /** The attack `kind` drawn tick after tick up to `end`, `hurt` the tick of his wound; at which tick each sound came. */
  const attack = (kind: number, { from = 0, end = ATTACKS[kind].ticks, hurt = Infinity } = {}) => {
    const at: [string, number][] = [];
    for (let t = from; t < end; t++) {
      const n = played.length;
      const p = guard({ cut: kind, swing: ATTACKS[kind].ticks - t });
      // Drawn twice a tick: the same state again says nothing.
      heard.frame(me({ hp: t < hurt ? 10 : 7 }), [p], EYE);
      heard.frame(me({ hp: t < hurt ? 10 : 7 }), [p], EYE);
      // The swing's second half goes with its first.
      const now = played.slice(n).filter(p => p.name !== 'HALBERD_SWING_B');
      at.push(...now.map((s): [string, number] => [s.name.slice(0, -2), t]));
    }
    return at;
  };

  it('tells each attack once as it starts, and its air once before it strikes, by its own ticks', () => {
    for (const [kind, said, lead] of [
      [ATTACK.THRUST, 'THRUST', LEAD.thrust],
      [ATTACK.SWING, 'SWING', LEAD.swing],
    ] as const) {
      heard.frame(me(), [guard()], EYE);
      expect(attack(kind)).toEqual([
        [`HALBERD_WIND_${said}`, 0],
        [`HALBERD_${said}`, ATTACKS[kind].strike - lead],
      ]);
    }
    // The swing from his right to his left, as its blade goes.
    const [from, to] = played.slice(-2);
    expect([from.name, to.name]).toEqual(['HALBERD_SWING_A', 'HALBERD_SWING_B']);
    expect(from.at![0]).toBeGreaterThan(1);
    expect(to.at![0]).toBeCloseTo(-from.at![0]);
    expect(played.every(p => p.at![2] === -2)).toBe(true);
    expect(cut).toBe(0);
  });

  it('tells the next attack though no frame fell between the two, in another take', () => {
    attack(ATTACK.THRUST);
    attack(ATTACK.THRUST);
    const told = played.filter(p => p.name.startsWith('HALBERD_WIND'));
    expect(told).toHaveLength(2);
    const two = createHalberds({
      bank: () => {},
      load: () => {},
      line: () => undefined,
      play: id => void played.push({ name: name(id) }),
      loop: () => ({ set: () => {} }),
    });
    played = [];
    const { ticks } = ATTACKS[ATTACK.SWING];
    two.frame(
      me(),
      [5, 6].map(id => guard({ id, cut: ATTACK.SWING, swing: ticks })),
      EYE,
    );
    expect(played.map(p => p.name)).toEqual(['HALBERD_WIND_SWING_A', 'HALBERD_WIND_SWING_B']);
  });

  it('says nothing of a wind-up seen too late, nor of a blow already struck', () => {
    const { strike } = ATTACKS[ATTACK.SWING];
    const late = attack(ATTACK.SWING, { from: Math.ceil(LATE * strike) });
    expect(late.map(([n]) => n)).toEqual(['HALBERD_SWING']);
    heard.frame(me(), [guard()], EYE);
    expect(attack(ATTACK.SWING, { from: strike + 1 })).toEqual([]);
  });

  it('cuts short what a parry or his death breaks off', () => {
    attack(ATTACK.SWING, { end: 10 });
    heard.frame(me(), [guard()], EYE);
    expect(cut).toBe(1);
    attack(ATTACK.THRUST, { end: 10 });
    heard.frame(me(), [guard({ down: 100, wield: false })], EYE);
    expect(cut).toBe(2);
  });

  const hits = () => played.filter(p => p.name.startsWith('HALBERD_HIT'));

  it('lands on him as the blade is seen to strike, not with the wound that comes before it', () => {
    for (const kind of [ATTACK.THRUST, ATTACK.SWING]) {
      const { strike } = ATTACKS[kind];
      for (const [hurt, on] of [
        [strike - 6, strike],
        [strike - 12, strike],
        [strike + 3, strike + 3],
      ]) {
        const at = attack(kind, { hurt }).filter(([n]) => n === 'HALBERD_HIT');
        expect(at).toEqual([['HALBERD_HIT', on]]);
        heard.frame(me(), [guard()], EYE);
      }
    }
    expect(hits().every(p => !p.at)).toBe(true);
  });

  it('lands at once when its blow is broken off before it is seen', () => {
    const { strike } = ATTACKS[ATTACK.SWING];
    attack(ATTACK.SWING, { hurt: strike - 6, end: strike - 4 });
    expect(hits()).toHaveLength(0);
    heard.frame(me({ hp: 7 }), [guard({ down: 100 })], EYE);
    heard.frame(me({ hp: 7 }), [guard({ down: 100 })], EYE);
    expect(hits()).toHaveLength(1);
  });

  it('lands once for each guard who strikes, only from one who can have, on his armour too', () => {
    const { strike, ticks } = ATTACKS[ATTACK.THRUST];
    const p = guard({ cut: ATTACK.THRUST, swing: ticks - strike });
    const two = [p, { ...p, id: 6 }];
    heard.frame(me({ armor: 5 }), two, EYE);
    heard.frame(me({ armor: 2 }), two, EYE);
    expect(hits()).toHaveLength(1);
    // Out of his reach, or on his guard: something else.
    heard.frame(me({ armor: 1 }), [{ ...p, z: -9 }], EYE);
    heard.frame(me(), [guard()], EYE);
    expect(hits()).toHaveLength(1);
  });

  it('hums as one for all those near, from between them, and stops with the weapon', () => {
    heard.frame(me(), [guard({ z: -9 })], EYE);
    expect(hum).toHaveLength(0);
    heard.frame(me(), [guard({ x: 2, z: 0 })], EYE);
    const alone = hum.at(-1)!;
    expect(alone.volume).toBeGreaterThan(0.5);
    expect(alone.at![0]).toBeCloseTo(2);
    const five = [2, -2, 2, -2, 2].map((x, i) => guard({ id: 5 + i, x, z: 0 }));
    hum = [];
    heard.frame(me(), five, EYE);
    expect(hum).toHaveLength(1);
    expect(hum[0].volume).toBeCloseTo(alone.volume);
    expect(Math.abs(hum[0].at![0])).toBeLessThan(1);
    heard.frame(me(), [guard({ z: -NEAR.far })], EYE);
    expect(hum.at(-1)!.volume).toBe(0);
    heard.frame(me(), [guard()], EYE);
    heard.frame(me(), [guard({ down: 100, wield: false })], EYE);
    expect(hum.at(-1)!.volume).toBe(0);
  });

  it('goes out once as he dies', () => {
    heard.frame(me(), [guard({ down: 100 })], EYE);
    expect(played).toHaveLength(0);
    heard.frame(me(), [guard()], EYE);
    heard.frame(me(), [guard({ down: 100 })], EYE);
    heard.frame(me(), [guard({ down: 99 })], EYE);
    expect(played.map(p => p.name)).toEqual(['HALBERD_OFF']);
  });

  it('is silent while a scene plays', () => {
    const p = guard({ cut: ATTACK.THRUST, swing: ATTACKS[ATTACK.THRUST].ticks });
    heard.frame(me(), [guard()], EYE);
    heard.frame(me(), [p], EYE, true);
    expect(hum.at(-1)!.volume).toBe(0);
    expect(played).toHaveLength(0);
  });

  it('falls from his hands as it is drawn: its foot, then its head, where they come down', () => {
    replay({ role: 'guard', move: 'polefall' }, () => {});
    const names = played.map(p => p.name);
    expect(names.slice(0, 2).sort()).toEqual(['HALBERD_BUTT', 'HALBERD_FALL']);
    expect(names.length).toBeLessThanOrEqual(4);
    const heads = played.filter(p => p.name === 'HALBERD_FALL');
    expect(heads[0].db).toBeCloseTo(0, 0);
    // What it gives back is fainter.
    expect(heads.slice(1).every(p => p.db! < -6)).toBe(true);
  });
});
