// The Jarl's fight heard (docs/JARL.md "Heard"): each act once as it comes, where he stands, every tell
// its own sound; his axe from his hand and back; the red he holds; his cuts and what they feed.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNEEL, REST_MISS, RISE, RISE_SHOCK } from '../../../../shared/boss/acts';
import { ACT, PHASE } from '../../../../shared/boss/data';
import {
  FLURRY,
  FLURRY_REST,
  GRAB,
  HOWL,
  LEAP,
  POUNCE,
  REST_AFTER,
  ROAR,
  SWEEP,
  THROW,
} from '../../../../shared/boss/jarl/data';
import type { BossState, JarlState } from '../../../../shared/types';
import { peak, sound } from '../../../../../test/sfx';
import { setBoss } from '../../../survival/look';
import { gain, LEVELS } from '../../audio';
import { GROUP, LOUD } from '../../levels';
import { BANKED } from '../../render';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import type { Body } from '../blows/hearing';
import { createFight } from './fight';
import { JARL_SOUNDS } from './render';

const [HIM, ME, MATE] = [7, 1, 2];
const NAMES = Object.fromEntries(
  Object.entries(SOUND).map(([k, v]) => [v, k.replace(/^JARL_/, '')]),
);
/** The wire's ticks. */
const wire = (t: number) => 4 * Math.ceil(t / 4);

const setup = () => {
  const heard: string[] = [];
  const cuts: string[] = [];
  let deaf = false;
  const spin = { set: vi.fn() };
  const audio = {
    bank: vi.fn(),
    listen: vi.fn(),
    loop: vi.fn(() => spin),
    play: vi.fn((id: number, _at?: unknown, _db?: number, _rate?: number) => {
      if (deaf) {
        return undefined;
      }
      heard.push(NAMES[id]);
      return () => void cuts.push(NAMES[id]);
    }),
  };
  const fight = createFight(audio);
  const see = (
    b: Partial<BossState> | undefined,
    his: Partial<JarlState> = {},
    him: Partial<Body> = {},
    mate: Partial<Body> = {},
    over = false,
  ) =>
    fight.see(
      {
        over,
        boss: b && {
          ...{ phase: PHASE.HUNT, wave: 0, left: 0, hp: 200, act: ACT.FIGHT, t: 0, foe: -1 },
          ...{ strikes: [], stones: 0, bursts: [] },
          ...b,
          jarl: { back: false, fed: 0, ...his },
        },
        players: [
          { id: HIM, x: 5, y: 0, z: 0, ground: true, ...him },
          { id: ME, x: 0, y: 0, z: 0, ground: true },
          { id: MATE, x: 6, y: 0, z: 0, ground: true, ...mate },
        ],
      },
      ME,
    );
  /** Runs an act out, two ticks a snapshot. */
  const run = (
    act: number,
    ticks: number,
    his?: Partial<JarlState>,
    phase: number = PHASE.HUNT,
  ) => {
    for (let t = ticks; t > 0; t -= 2) {
      see({ phase, act, t: wire(t) }, his, { ground: act !== ACT.LEAP });
    }
  };
  return { audio, fight, heard, cuts, see, run, spin, mute: (on: boolean) => (deaf = on) };
};

beforeEach(() => setBoss(HIM, 'jarl'));
afterEach(() => setBoss(undefined, 'dictator'));

describe('the hunt heard', () => {
  it('roars once as the match starts, waited for while its sounds are not in, never late', () => {
    const { heard, run, mute } = setup();
    mute(true);
    run(ACT.ROAR, ROAR);
    expect(heard).toEqual([]);
    mute(false);
    run(ACT.ROAR, ROAR / 2);
    expect(heard).toEqual([]);
    run(ACT.ROAR, ROAR);
    expect(heard).toEqual(['ROAR']);
  });

  it('tells each attack by a sound of its own, once, where he stands, then what it does', () => {
    const { audio, heard, see, run } = setup();
    see({});
    run(ACT.SWEEP_WIND, SWEEP.wind);
    run(ACT.SWEEP, SWEEP.ticks);
    run(ACT.SWEEP_WIND, SWEEP.wind, { back: true });
    run(ACT.SWEEP, SWEEP.ticks, { back: true });
    run(ACT.REST, REST_AFTER);
    run(ACT.LEAP_WIND, LEAP.wind);
    run(ACT.LEAP, LEAP.air);
    run(ACT.REST, REST_MISS);
    expect(heard).toEqual([
      ...['SWEEP_WIND', 'SWEEP', 'SWEEP_WIND', 'SWEEP'],
      // The short rest is told by nothing, the long one by his breath: strike.
      ...['LEAP_WIND', 'LAND', 'PANT'],
    ]);
    expect(audio.play.mock.calls[0][1]).toEqual([5, 1.2, 0]);
  });

  it('cuts the tell of a blow his knee takes from him', () => {
    const { heard, cuts, see } = setup();
    see({});
    see({ act: ACT.GRAB_WIND, t: GRAB.wind });
    see({ act: ACT.KNEEL, t: KNEEL });
    expect([heard, cuts]).toEqual([['GRAB_WIND', 'BOSS_KNEE'], ['GRAB_WIND']]);
  });

  it('follows the axe: let go, turning where it flies, off a wall, caught', () => {
    const { audio, heard, see, run, spin } = setup();
    see({});
    run(ACT.THROW_WIND, THROW.wind);
    const axe = (x: number, back = false) =>
      see({ act: ACT.BARE, t: 200 }, { axe: { x, y: 1.4, z: 0, yaw: 0, back } });
    axe(5.5);
    axe(12);
    expect(audio.loop).toHaveBeenCalledWith(SOUND.JARL_AXE);
    expect(spin.set).toHaveBeenLastCalledWith(expect.any(Number), 1, [12, 1.4, 0]);
    axe(12.4, true);
    axe(6, true);
    see({ act: ACT.REST, t: REST_AFTER });
    see({});
    expect(heard).toEqual(['THROW_WIND', 'HURL', 'CLANG', 'CATCH']);
    // Fainter the farther it is, silent once caught.
    const vols = spin.set.mock.calls.map(c => c[0] as number);
    expect(vols[1]).toBeLessThan(vols[0]);
    expect(vols.at(-1)).toBe(0);
    expect(vols.filter(v => !v)).toHaveLength(1);
  });

  it('says nothing of a wall when the axe turns at its range, and is silent with the match over', () => {
    const { heard, see, spin } = setup();
    see({});
    for (const [x, back] of [
      [5.5, false],
      [5 + THROW.range, true],
    ] as const) {
      see({ act: ACT.BARE, t: 200 }, { axe: { x, y: 1.4, z: 0, yaw: 0, back } });
    }
    see({ act: ACT.BARE, t: 190 }, {}, {}, {}, true);
    expect(heard).toEqual(['HURL']);
    expect(spin.set.mock.calls.at(-1)![0]).toBe(0);
  });

  it('bites who it wounds, swung or in flight, and nobody further off', () => {
    const { audio, heard, see } = setup();
    see({}, {}, {}, { hp: 8 });
    see({ act: ACT.SWEEP, t: 20 }, {}, {}, { hp: 8 });
    see({ act: ACT.SWEEP, t: 16 }, {}, {}, { hp: 5 });
    see({ act: ACT.SWEEP, t: 12 }, {}, {}, { hp: 5 });
    // A guard's shot, far from him.
    see({ act: ACT.SWEEP, t: 8 }, {}, {}, { hp: 4, x: 30 });
    expect(heard).toEqual(['SWEEP', 'HIT']);
    expect(audio.play.mock.calls[1][1]).toEqual([6, 1, 0]);
    const axe = { axe: { x: 29, y: 1.4, z: 0, yaw: 0, back: false } };
    see({ act: ACT.BARE, t: 200 }, axe, {}, { hp: 4, x: 30 });
    see({ act: ACT.BARE, t: 196 }, axe, {}, { hp: 0, down: 60, x: 30 });
    expect(heard.filter(n => n === 'HIT')).toHaveLength(2);
  });

  it('grips, then frees the red or throws him', () => {
    const { audio, heard, see } = setup();
    const held = { held: { id: MATE, x: 6, y: 0.8, z: 0 } };
    see({});
    see({ act: ACT.HOLD, t: GRAB.ticks }, held);
    see({ act: ACT.HOLD, t: 60 }, held);
    see({ act: ACT.REST, t: REST_AFTER }, {}, {}, { stun: GRAB.stun });
    see({ act: ACT.HOLD, t: GRAB.ticks }, held);
    see({ act: ACT.KNEEL, t: KNEEL });
    expect(heard).toEqual(['GRIP', 'FLING', 'GRIP', 'BOSS_KNEE', 'FREE']);
    expect(audio.play.mock.calls[1][1]).toEqual([6, 1, 0]);
  });

  it('sets a foot down each half of his stride, none in the air nor standing', () => {
    const { heard, see } = setup();
    // 3 s at his pace, 5.4 m/s: 16.2 m, 1.75 m a step.
    for (let i = 0; i < 90; i++) {
      see({}, {}, { x: 0.18 * i, vx: 5.4, vz: 0 });
    }
    expect(heard.length).toBeGreaterThanOrEqual(8);
    expect(heard.length).toBeLessThanOrEqual(10);
    expect(new Set(heard)).toEqual(new Set(['STEP']));
    const n = heard.length;
    for (let i = 0; i < 30; i++) {
      see({}, {}, { x: 16.02 });
    }
    expect(heard).toHaveLength(n);
  });
});

describe('the rage heard', () => {
  it('breaks the axe and the mask in his rise, sends the shock once, and starts no bar fed', () => {
    const { heard, see } = setup();
    see({}, { fed: 0 });
    see({ act: ACT.BROKEN, t: 420, hp: 0 });
    let at = 0;
    for (let t = RISE; t > 0; t -= 2) {
      see({ phase: PHASE.RAGE, act: ACT.RISE, t: wire(t) });
      at ||= heard.includes('BOSS_SHOCK') ? t : 0;
    }
    expect(heard).toEqual(['BOSS_TOLL', 'BREAK', 'BOSS_SHOCK']);
    expect(Math.abs(at - RISE_SHOCK)).toBeLessThanOrEqual(3);
  });

  it('tells and swings four cuts, each higher than the last, then is out of breath', () => {
    const { audio, heard, see, run } = setup();
    see({ phase: PHASE.RAGE });
    run(ACT.FLURRY, FLURRY.cuts * FLURRY.every, {}, PHASE.RAGE);
    run(ACT.REST, FLURRY_REST, {}, PHASE.RAGE);
    // The last cut and his breath come on the same snapshot.
    const count = (n: string) => heard.filter(h => h === n).length;
    expect([heard.length, count('CUT'), count('CUT_WIND'), count('PANT')]).toEqual([9, 4, 4, 1]);
    const rates = audio.play.mock.calls.filter(c => c[0] === SOUND.JARL_CUT_WIND).map(c => c[3]!);
    rates.slice(1).forEach((r, i) => expect(r).toBeGreaterThan(rates[i]));
  });

  it('takes the cut told away with his knee, and hears his bar fed once a cut', () => {
    const { heard, cuts, see } = setup();
    const [act, phase] = [ACT.FLURRY, PHASE.RAGE];
    see({ phase });
    see({ phase, act, t: 144 });
    see({ phase, act, t: 108 }, { fed: 6 });
    see({ phase, act, t: 104 }, { fed: 6 });
    expect(heard).toEqual(['CUT_WIND', 'CUT', 'CUT_WIND', 'FEED']);
    see({ phase, act: ACT.KNEEL, t: KNEEL }, { fed: 6 });
    expect(heard.filter(n => n === 'CUT')).toHaveLength(1);
    expect(cuts).toContain('CUT_WIND');
  });

  it('tells the pounce and the howl apart from the leap', () => {
    const { heard, see, run } = setup();
    see({ phase: PHASE.RAGE });
    run(ACT.LEAP_WIND, POUNCE.wind, {}, PHASE.RAGE);
    run(ACT.LEAP, POUNCE.air, {}, PHASE.RAGE);
    run(ACT.HOWL_WIND, HOWL.wind, {}, PHASE.RAGE);
    run(ACT.HOWL, HOWL.ticks, {}, PHASE.RAGE);
    expect(heard).toEqual(['POUNCE', 'LAND', 'HOWL_WIND', 'HOWL']);
  });
});

describe('the sounds themselves', () => {
  it('are banked one at a time, all of them, and rendered by no one else', () => {
    const { audio, fight } = setup();
    while (fight.bank()) {
      // Each call banks one.
    }
    expect(audio.bank.mock.calls.map(c => c[0])).toEqual(JARL_SOUNDS);
    expect(JARL_SOUNDS).toHaveLength(4 + 23 + 9);
    expect(JARL_SOUNDS.every(id => BANKED.includes(id))).toBe(true);
  });

  it('last as long as what they tell', () => {
    const secs = (n: keyof typeof SOUND) => sound(n).length / RATE;
    for (const [name, ticks] of [
      ['JARL_SWEEP_WIND', SWEEP.wind],
      ['JARL_THROW_WIND', THROW.wind],
      ['JARL_LEAP_WIND', LEAP.wind],
      ['JARL_GRAB_WIND', GRAB.wind],
      ['JARL_CUT_WIND', FLURRY.every],
      ['JARL_POUNCE', POUNCE.wind],
      ['JARL_HOWL_WIND', HOWL.wind],
    ] as const) {
      expect(Math.abs(secs(name) - ticks / 60), name).toBeLessThan(0.06);
    }
  });

  it('are about as loud as the Dictator’s, none clipping the mix alone', () => {
    const top = (n: keyof typeof SOUND) =>
      peak(sound(n)) * gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
    for (const n of Object.keys(SOUND).filter(k => k.startsWith('JARL_'))) {
      expect(top(n as keyof typeof SOUND), n).toBeLessThan(1.25 * top('BOSS_WIND'));
    }
  });
});
