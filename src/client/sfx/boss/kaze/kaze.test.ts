// Kazehime's fight heard (docs/KAZEHIME.md "Heard"): each blade once as it is told, a flat one unlike an upright
// one, the gust from the side it blows from, her shrines a note apart, the storm by where the ear stands, the
// updrafts at their feet, a hit from the air brighter than one from the floor, her falls, her end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BLOWS } from '../../../boss/beats';
import { RISE } from '../../../../shared/boss/acts';
import { ACT, PHASE } from '../../../../shared/boss/data';
import { ORDER } from '../../../../shared/boss/wave';
import {
  CRESCENTS,
  DIVE,
  DRAFT,
  FALLEN,
  GALE,
  GUST,
  KNEEL_KAZE,
  SPENT,
  SUMMON,
  WHEEL,
} from '../../../../shared/boss/kaze/data';
import { EXEC } from '../../../../shared/constants/health';
import type { BossState, Gale, KazeState, Shrine } from '../../../../shared/types';
import { crossings, peak, rms, sound } from '../../../../../test/sfx';
import { setBoss } from '../../../survival/look';
import { gain, LEVELS } from '../../audio';
import { GROUP, LOUD } from '../../levels';
import { PRESENCE } from '../../presence/data';
import { BANKED } from '../../render';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import type { Body } from '../blows/hearing';
import { NOTES, UPWIND, stormAt } from './data';
import { createFight } from './fight';
import { KAZE_SOUNDS } from './render';

const [HER, ME, MATE] = [7, 1, 2];
const NAMES = Object.fromEntries(
  Object.entries(SOUND).map(([k, v]) => [v, k.replace(/^KAZE_/, '')]),
);
const gale = (kind: number, t: number, yaw = 0): Gale => ({ kind, t, yaw, x: 10, y: 5.6, z: 0 });

const setup = () => {
  const heard: string[] = [];
  const cuts: string[] = [];
  let now = 0;
  const storm = { set: vi.fn() };
  const audio = {
    bank: vi.fn(),
    loop: vi.fn(() => storm),
    play: vi.fn((id: number, _at?: unknown, _db?: number, _rate?: number) => {
      heard.push(NAMES[id]);
      return () => void cuts.push(NAMES[id]);
    }),
  };
  const fight = createFight(
    audio,
    () => 0.5,
    () => now,
  );
  const see = (
    b: Partial<BossState>,
    hers: Partial<KazeState> = {},
    her: Partial<Body> = {},
    mine: Partial<Body> = {},
    { over = false, more = [] as Body[] } = {},
  ) => {
    now += 1 / 10;
    fight.see(
      {
        over,
        boss: {
          ...{ phase: PHASE.SUMMONING, wave: 0, left: 0, hp: 200, act: ACT.FIGHT, t: 0, foe: -1 },
          ...{ strikes: [], stones: 0, bursts: [] },
          ...b,
          kaze: { round: 1, shrines: [], gales: [], drafts: [], ...hers },
        },
        players: [
          { id: HER, x: 10, y: 4, z: 0, yaw: 0, ground: false, ...her },
          { id: ME, x: 0, y: 0, z: 0, ground: true, ...mine },
          ...more,
        ],
      },
      ME,
    );
  };
  return { audio, fight, heard, cuts, see, storm };
};

beforeEach(() => setBoss(HER, 'kazehime'));
afterEach(() => setBoss(undefined, 'dictator'));

describe('SUMMONING heard', () => {
  it('sends its guards with a signal of its own, once, before its opening', () => {
    const { heard, see } = setup();
    see({ act: ACT.ORDER, t: ORDER });
    expect(heard).toEqual([]);
    for (let t = ORDER - 2; t > 0; t -= 2) {
      see({ act: ACT.ORDER, t });
    }
    see({ act: ACT.WATCH, t: 0 });
    expect(heard).toEqual(['ORDER']);
    see({ act: ACT.SUMMON, t: SUMMON - 4 });
    expect(heard).toEqual(['ORDER', 'SUMMON']);
  });

  it('takes shape once, and not while the room waits for its first player', () => {
    const { heard, see } = setup();
    for (let k = 0; k < 10; k++) {
      see({ act: ACT.SUMMON, t: SUMMON });
    }
    expect(heard).toEqual([]);
    for (let t = SUMMON; t > 0; t -= 6) {
      see({ act: ACT.SUMMON, t });
    }
    expect(heard).toEqual(['SUMMON']);
  });

  it('tells each blade once, from her hands, a flat one and an upright one by sounds of their own', () => {
    const { audio, heard, see } = setup();
    see({});
    const act = { act: ACT.CRESCENTS, t: 100 };
    see(act, { gales: [gale(GALE.FLAT, 2)] });
    see(act, { gales: [gale(GALE.FLAT, 20)] });
    // The next leaves from the same place on the same way: another blade all the same.
    see(act, { gales: [gale(GALE.FLAT, 44), gale(GALE.FLAT, 2)] });
    see(act, { gales: [gale(GALE.FLAT, 86), gale(GALE.FLAT, 44), gale(GALE.EDGE, 2)] });
    // Let go, it still runs: nothing more is told.
    see({}, { gales: [gale(GALE.FLAT, 90), gale(GALE.FLAT, 50), gale(GALE.EDGE, 8)] });
    expect(heard).toEqual(['FLAT', 'FLAT', 'EDGE']);
    expect(audio.play.mock.calls[0][1]).toEqual([10, 5.6, 0]);
  });

  it('blows once from upwind of the ear, wherever she is', () => {
    const { audio, heard, see } = setup();
    see({});
    // Yaw zero pushes toward -z: it comes from +z.
    for (let t = GUST.wind + GUST.ticks; t > 0; t -= 6) {
      see({ act: ACT.GUST, t }, { gust: { yaw: 0, t } });
    }
    expect(heard).toEqual(['GUST']);
    const [x, , z] = audio.play.mock.calls[0][1] as number[];
    expect(x).toBeCloseTo(0, 6);
    expect(z).toBeCloseTo(UPWIND, 6);
  });

  it('rings a shrine a few times a second at most, however fast it is struck', () => {
    const { heard, see } = setup();
    // Two seconds of shots, ten a second.
    for (let hp = 24; hp > 4; hp--) {
      see({}, { shrines: [{ id: 20, priest: -1, hp }] });
    }
    expect(heard.length).toBeGreaterThanOrEqual(6);
    expect(heard.length).toBeLessThanOrEqual(10);
  });

  it('counts her shrines: open, struck, each broken one a note higher, then her fall and the floor', () => {
    const { audio, heard, cuts, see } = setup();
    const whole = (k: number): Shrine => ({ id: 20 + k, priest: 30 + k, hp: 24 });
    const shrines = [0, 1, 2].map(whole);
    const more: Body[] = [0, 1, 2].map(k => ({ id: 20 + k, x: k, y: 0, z: 5, ground: true }));
    const say = (b: Partial<BossState> = {}, her = {}) =>
      see(b, { shrines: shrines.map(s => ({ ...s })) }, her, {}, { more });
    say();
    see(
      {},
      { shrines: shrines.map(o => ({ ...o })), gales: [gale(GALE.EDGE, 2)] },
      {},
      {},
      { more },
    );
    for (let k = 0; k < 3; k++) {
      shrines[k].priest = -1;
      say();
      shrines[k].hp = 12;
      say();
      Object.assign(shrines[k], { id: -1, hp: 0 });
      say(k === 2 ? { act: ACT.FALLEN, t: FALLEN } : {});
    }
    say({ act: ACT.FALLEN, t: FALLEN - 30 }, { y: 0, ground: true });
    say({ act: ACT.FALLEN, t: FALLEN - 40 }, { y: 0, ground: true });
    const one = ['OPEN', 'STRUCK', 'BREAK'];
    expect([...heard].sort()).toEqual(['EDGE', ...one, ...one, ...one, 'FALL', 'LAND'].sort());
    const rates = (id: number) => audio.play.mock.calls.filter(c => c[0] === id).map(c => c[3]);
    expect(rates(SOUND.KAZE_BREAK)).toEqual([...NOTES]);
    expect(rates(SOUND.KAZE_STRUCK)).toEqual([...NOTES]);
    // At its place, though its body has left the room.
    const spots = audio.play.mock.calls.filter(c => c[0] === SOUND.KAZE_BREAK).map(c => c[1]);
    expect(spots).toEqual([0, 1, 2].map(k => [k, 1.2, 5]));
    // What she was throwing dies with her last shrine.
    expect(cuts).toContain('EDGE');
    // Up again behind three more.
    [0, 1, 2].forEach(k => (shrines[k] = whole(k)));
    see({}, { round: 2, shrines }, {}, {}, { more });
    expect(heard.at(-1)).toBe('RAISE');
  });
});

describe('the EYE heard', () => {
  const phase = PHASE.EYE;

  it('changes with the storm, the shock and her face cracked, once', () => {
    const { heard, see } = setup();
    see({});
    see({ act: ACT.BROKEN, t: 420, hp: 0 });
    for (let t = RISE; t > 0; t -= 6) {
      see({ phase, act: ACT.RISE, t });
    }
    see({ phase });
    expect(heard).toEqual(['BOSS_TOLL', 'HIT', 'EYE', 'CRACK', 'BOSS_SHOCK']);
  });

  it('cracks at the execution’s last cut when there is one, not again as she changes', () => {
    const { heard, see } = setup();
    see({});
    see({ act: ACT.BROKEN, t: 420, hp: 0 });
    for (const lock of [EXEC.TICKS, EXEC.TICKS - BLOWS.LAST, 1]) {
      see({ act: ACT.BROKEN, t: 300, hp: 0 }, {}, { exec: EXEC.VICTIM, lock });
    }
    see({ phase, act: ACT.RISE, t: RISE });
    expect(heard.filter(h => h === 'CRACK')).toHaveLength(1);
  });

  it('breathes round who stands in it, and roars at who stands out', () => {
    const { see, storm } = setup();
    const eye = { x: 0, z: 0, r: 9 };
    const at = (x: number) => {
      see({ phase }, { eye }, {}, { x });
      return storm.set.mock.calls.at(-1)! as [number, number];
    };
    const [middle, edge, out] = [at(0), at(9), at(12)];
    expect(middle[0]).toBeLessThan(0.1);
    expect(edge[0]).toBeGreaterThan(3 * middle[0]);
    expect(out[0]).toBeGreaterThan(2 * edge[0]);
    expect(out[1]).toBeGreaterThan(middle[1]);
    see({ phase });
    expect(at(0)[0]).toBeLessThan(0.1);
    see({ phase });
    expect(storm.set.mock.calls.at(-1)![0]).toBe(0);
    for (let d = -12; d < 9; d += 0.25) {
      expect(stormAt(d + 0.25)).toBeGreaterThanOrEqual(stormAt(d));
    }
  });

  it('calls from each updraft’s foot, two notes that agree, then lifts', () => {
    const { audio, heard, see } = setup();
    const drafts = (t: number) => ({ drafts: [3.2, -3.2].map(x => ({ x, z: 1, t })) });
    see({ phase });
    for (let t = 2; t < DRAFT.wind + 60; t += 6) {
      see({ phase }, drafts(t));
    }
    expect(heard).toEqual(['DRAFT', 'DRAFT', 'LIFT', 'LIFT']);
    expect(audio.play.mock.calls.slice(0, 2).map(c => c[1])).toEqual([
      [3.2, 1.2, 1],
      [-3.2, 1.2, 1],
    ]);
    expect(audio.play.mock.calls[1][3]).not.toBe(audio.play.mock.calls[0][3]);
  });

  it('tells feathers, the wheel and her dive, which passes near the ear and stops with her', () => {
    const { audio, heard, cuts, see } = setup();
    see({ phase });
    see({ phase, act: ACT.FEATHERS, t: 130 }, { gales: [gale(GALE.FAN, 2)] });
    see({ phase, act: ACT.WHEEL, t: 58 }, { gales: [gale(GALE.WHEEL, 2)] });
    const lane = { x: 2, z: 10, yaw: 0, run: 18 };
    see({ phase, act: ACT.DIVE_WIND, t: DIVE.wind }, { lane });
    see({ phase, act: ACT.DIVE, t: 70 }, { lane });
    see({ phase, act: ACT.SPENT, t: SPENT });
    expect(heard).toEqual(['FEATHERS', 'WHEEL', 'HAWK', 'DIVE', 'SPENT']);
    expect(cuts).toEqual(['DIVE']);
    // The lane runs along x 2 past the ear at the origin.
    const [x, , z] = audio.play.mock.calls[3][1] as number[];
    expect([x, z].map(v => Math.round(v * 100) / 100 + 0)).toEqual([2, 0]);
  });

  it('rings when she is struck from the air, by the player over a mate, and knocks from the floor', () => {
    const { audio, see } = setup();
    let hp = 200;
    const hit = (mine: Partial<Body>, more: Body[] = []) => {
      see({ phase, hp: (hp -= 4) }, {}, { x: 0, y: 5 }, mine, { more });
      return audio.play.mock.calls.at(-1)!;
    };
    see({ phase, hp });
    const mate = { id: MATE, x: 1, y: 4, z: 0, ground: false };
    const [floor, up, his, far] = [
      hit({}),
      hit({ y: 4, ground: false }),
      hit({}, [mate]),
      hit({}, [{ ...mate, x: 9 }]),
    ];
    expect([floor, up, his, far].map(c => NAMES[c[0]])).toEqual([
      ...['HIT', 'HIT_AIR', 'HIT_AIR', 'HIT'],
    ]);
    expect(his[2]!).toBeLessThan(up[2]!);
  });

  it('kneels once on the floor, her throw cut, and dies once', () => {
    const { heard, cuts, see, storm } = setup();
    const eye = { x: 0, z: 0, r: 9 };
    see({ phase }, { eye });
    see({ phase, act: ACT.WHEEL, t: 58 }, { eye, gales: [gale(GALE.WHEEL, 2)] });
    see({ phase, act: ACT.KNEEL, t: KNEEL_KAZE }, { eye });
    expect([heard, cuts]).toEqual([['WHEEL'], ['WHEEL']]);
    see({ phase, act: ACT.KNEEL, t: 100 }, { eye }, { y: 0, ground: true });
    see({ phase, act: ACT.KNEEL, t: 90 }, { eye }, { y: 0, ground: true });
    expect(heard).toEqual(['WHEEL', 'KNEE']);
    for (let k = 0; k < 3; k++) {
      see({ phase, act: ACT.KNEEL, t: 80 }, { eye }, { y: 0, ground: true, down: 60 });
    }
    expect(heard).toEqual(['WHEEL', 'KNEE', 'DEATH']);
    expect(storm.set.mock.calls.at(-1)![0]).toBe(0);
  });
});

describe('the sounds themselves', () => {
  const OWN = Object.keys(SOUND).filter(k => k.startsWith('KAZE_')) as (keyof typeof SOUND)[];
  const level = (n: keyof typeof SOUND) => gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
  /** The loudest tenth of a second. */
  const loud = (n: keyof typeof SOUND) => {
    const [s, w] = [sound(n), RATE / 10];
    let most = 0;
    for (let i = 0; i < s.length; i += w / 2) {
      const part = s.subarray(i, i + w);
      most = Math.max(most, rms(part) * Math.sqrt(part.length / w));
    }
    return most * level(n);
  };

  it('are banked one at a time, all of them, each with a cap on its number', () => {
    const { audio, fight } = setup();
    while (fight.bank()) {
      // Each call banks one.
    }
    expect(audio.bank.mock.calls.map(c => c[0])).toEqual(KAZE_SOUNDS);
    expect(KAZE_SOUNDS).toHaveLength(4 + OWN.length);
    expect(KAZE_SOUNDS.every(id => BANKED.includes(id))).toBe(true);
    for (const n of OWN.filter(k => k !== 'KAZE_STORM')) {
      expect(PRESENCE[SOUND[n]]?.voices, n).toBeLessThanOrEqual(2);
    }
  });

  it('tell a flat blade low and sinking, an upright one high and climbing, each its throw’s time', () => {
    const throwAt = (CRESCENTS.wind / 60) * RATE;
    const [flat, edge] = (['KAZE_FLAT', 'KAZE_EDGE'] as const).map(n => sound(n));
    const hz = (s: Float32Array, a: number, b: number) =>
      crossings(s.subarray(a * throwAt, b * throwAt));
    expect(crossings(edge)).toBeGreaterThan(5 * crossings(flat));
    expect(hz(flat, 0.6, 0.9)).toBeLessThan(hz(flat, 0.15, 0.4));
    expect(hz(edge, 0.6, 0.9)).toBeGreaterThan(1.2 * hz(edge, 0.25, 0.5));
    for (const s of [flat, edge]) {
      expect(s.length).toBeGreaterThan(throwAt);
      expect(s.length).toBeLessThan(2 * throwAt);
    }
  });

  it('last as long as what they tell', () => {
    const lasts = (n: keyof typeof SOUND) => sound(n).length / RATE;
    expect(lasts('KAZE_SUMMON')).toBeCloseTo(SUMMON / 60, 1);
    expect(lasts('KAZE_HAWK')).toBeCloseTo(DIVE.wind / 60, 1);
    expect(Math.abs(lasts('KAZE_GUST') - (GUST.wind + GUST.ticks) / 60)).toBeLessThan(0.15);
    expect(lasts('KAZE_WHEEL')).toBeGreaterThan(WHEEL.wind / 60);
  });

  it('are about as loud as the Dictator’s; her tells stay over the hits she takes, and far over the wind of the eye', () => {
    const top = (n: keyof typeof SOUND) => peak(sound(n)) * level(n);
    for (const n of OWN) {
      expect(top(n), n).toBeLessThan(1.35 * top('BOSS_WIND'));
    }
    const wind = stormAt(-9) * loud('KAZE_STORM');
    for (const n of ['FLAT', 'EDGE', 'FEATHERS', 'WHEEL', 'GUST', 'HAWK', 'DRAFT'] as const) {
      expect(loud(`KAZE_${n}`), n).toBeGreaterThan(1.5 * loud('KAZE_HIT'));
      // 20 dB.
      expect(loud(`KAZE_${n}`), n).toBeGreaterThan(10 * wind);
    }
  });

  it('has a hit from the air brighter than one from the floor', () => {
    expect(crossings(sound('KAZE_HIT_AIR'))).toBeGreaterThan(4 * crossings(sound('KAZE_HIT')));
  });
});
