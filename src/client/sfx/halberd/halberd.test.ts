// The guards' halberds heard: what tells each attack apart, their weight against the katana's, and each sound once an event.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { crossings, peak, rms, sound } from '../../../../test/sfx';
import { ATTACK } from '../../../shared/halberd';
import { ATTACKS } from '../../../shared/halberd/data';
import type { PlayerState } from '../../../shared/types';
import { loadCavesKit } from '../../caves/kit';
import { load, replay } from '../../pose/report/run';
import { LEVELS, gain } from '../audio';
import { GROUP, LOUD } from '../levels';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { LATE, LEAD } from './data';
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

  it('tell the thrust from the swing: short and rising to a knock, against long and lower', () => {
    for (const k of TAKES) {
      const [thrust, swing] = [sound(`HALBERD_WIND_THRUST_${k}`), sound(`HALBERD_WIND_SWING_${k}`)];
      expect(swing.length).toBeGreaterThan(1.4 * thrust.length);
      expect(crossings(part(thrust, 0.08, 0.15))).toBeGreaterThan(
        1.3 * crossings(part(swing, 0.13, 0.2)),
      );
      expect(top(thrust)).toBeGreaterThan(0.6 * (thrust.length / RATE));
      expect(top(swing)).toBeLessThan(0.4 * (swing.length / RATE));
    }
  });

  it('are over before the blade comes', () => {
    const { [ATTACK.THRUST]: thrust, [ATTACK.SWING]: swing } = ATTACKS;
    // At the slowest a play strays to.
    expect(secs('HALBERD_WIND_THRUST_A') * 1.06).toBeLessThan((thrust.strike - LEAD.thrust) / 60);
    expect(secs('HALBERD_WIND_SWING_A') * 1.06).toBeLessThan((swing.strike - LEAD.swing) / 60);
  });

  it('tear the air loudest as each strikes, lower than the katana, the swing the widest', () => {
    for (const k of TAKES) {
      const [thrust, swing] = [sound(`HALBERD_THRUST_${k}`), sound(`HALBERD_SWING_${k}`)];
      expect(Math.abs(top(thrust) - LEAD.thrust / 60)).toBeLessThan(0.025);
      expect(Math.abs(top(swing) - LEAD.swing / 60)).toBeLessThan(0.025);
      expect(crossings(thrust)).toBeLessThan(0.6 * crossings(sound(`KATANA_THRUST_${k}`)));
      expect(crossings(swing)).toBeLessThan(0.6 * crossings(sound(`KATANA_ACROSS_${k}`)));
      expect(swing.length).toBeGreaterThan(2 * thrust.length);
      expect(crossings(swing)).toBeLessThan(crossings(thrust));
    }
  });

  it('ring long and high for a parry, choked for a block', () => {
    const parry = sound('HALBERD_PARRIED');
    for (const k of TAKES) {
      const block = sound(`HALBERD_BLOCK_${k}`);
      expect(crossings(part(parry, 0.02, 0.2))).toBeGreaterThan(
        1.5 * crossings(part(block, 0.02, 0.2)),
      );
      expect(parry.length).toBeGreaterThan(3 * block.length);
    }
  });

  it('stay under the limiter as two guards strike him at once', () => {
    const sum = new Float32Array(RATE);
    const add = (n: Name, at: number) => {
      const g = gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
      sound(n).forEach((x, i) => (sum[Math.round(at * RATE) + i] += g * x));
    };
    for (const n of [
      'HALBERD_THRUST_A',
      'HALBERD_SWING_A',
      'HALBERD_WIND_SWING_B',
      'HURT',
    ] as const) {
      add(n, 0);
    }
    add('HALBERD_HIT_A', 0.05);
    // The limiter turns the sum down from -3 dB on.
    expect(peak(sum)).toBeLessThan(gain(-3));
  });
});

describe('the halberds heard', () => {
  const name = (id: number) => Object.entries(SOUND).find(([, k]) => k === id)![0];
  let played: { name: string; at?: readonly number[]; db?: number }[];
  let cut: number;
  let heard: ReturnType<typeof createHalberds>;
  beforeAll(async () => {
    await load();
    await loadCavesKit();
  }, 60000);
  beforeEach(() => {
    [played, cut] = [[], 0];
    heard = createHalberds(
      {
        bank: () => {},
        play: (id, at, db) => {
          played.push({ name: name(id), at, db });
          return () => cut++;
        },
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
      heard.frame(me({ hp: t < hurt ? 10 : 7 }), [p]);
      heard.frame(me({ hp: t < hurt ? 10 : 7 }), [p]);
      at.push(...played.slice(n).map((s): [string, number] => [s.name.slice(0, -2), t]));
    }
    return at;
  };

  it('tells each attack once as it starts, and its air once before it strikes, by its own ticks', () => {
    for (const [kind, said, lead] of [
      [ATTACK.THRUST, 'THRUST', LEAD.thrust],
      [ATTACK.SWING, 'SWING', LEAD.swing],
    ] as const) {
      heard.frame(me(), [guard()]);
      expect(attack(kind)).toEqual([
        [`HALBERD_WIND_${said}`, 0],
        [`HALBERD_${said}`, ATTACKS[kind].strike - lead],
      ]);
    }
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
      play: id => void played.push({ name: name(id) }),
    });
    played = [];
    const { ticks } = ATTACKS[ATTACK.SWING];
    two.frame(
      me(),
      [5, 6].map(id => guard({ id, cut: ATTACK.SWING, swing: ticks })),
    );
    expect(played.map(p => p.name)).toEqual(['HALBERD_WIND_SWING_A', 'HALBERD_WIND_SWING_B']);
  });

  it('says nothing of a wind-up seen too late, nor of a blow already struck', () => {
    const { strike } = ATTACKS[ATTACK.SWING];
    const late = attack(ATTACK.SWING, { from: Math.ceil(LATE * strike) });
    expect(late.map(([n]) => n)).toEqual(['HALBERD_SWING']);
    heard.frame(me(), [guard()]);
    expect(attack(ATTACK.SWING, { from: strike + 1 })).toEqual([]);
  });

  it('cuts short what a parry or his death breaks off', () => {
    attack(ATTACK.SWING, { end: 10 });
    heard.frame(me(), [guard()]);
    expect(cut).toBe(1);
    attack(ATTACK.THRUST, { end: 10 });
    heard.frame(me(), [guard({ down: 100, wield: false })]);
    expect(cut).toBe(2);
  });

  it('lands on him with his wound, centred, once, and only from a guard who can have struck', () => {
    const { strike } = ATTACKS[ATTACK.THRUST];
    const hits = () => played.filter(p => p.name.startsWith('HALBERD_HIT'));
    attack(ATTACK.THRUST, { hurt: strike - 6 });
    expect(hits()).toHaveLength(1);
    expect(hits()[0].at).toBeUndefined();
    // Armour takes it as well.
    const p = guard({ cut: ATTACK.THRUST, swing: ATTACKS[ATTACK.THRUST].ticks - strike });
    heard.frame(me({ armor: 5 }), [p]);
    heard.frame(me({ armor: 2 }), [p]);
    expect(hits()).toHaveLength(2);
    // Out of his reach, or on his guard: something else.
    heard.frame(me({ armor: 1 }), [{ ...p, z: -9 }]);
    heard.frame(me(), [guard()]);
    expect(hits()).toHaveLength(2);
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
