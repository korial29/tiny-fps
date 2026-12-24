// The Dictator's fight heard (docs/BOSS.md; the user, 2026-12-24): each act once as it comes, told
// where he is; a volley of the storm few voices; his mark's alarm for him alone; nothing elsewhere.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHARGE_WIND,
  HEAVY_WIND,
  KNEEL,
  RISE,
  RISE_SHOCK,
  WARN,
} from '../../../../shared/boss/acts';
import { ACT, PHASE } from '../../../../shared/boss/data';
import type { BossState, Strike } from '../../../../shared/types';
import { peak, sound } from '../../../../../test/sfx';
import { hearStorm } from '../../../boss/storm/ear';
import { createStorm } from '../../../boss/storm/storm';
import { setBoss } from '../../../survival/look';
import { Verts } from '../../../verts';
import { gain, LEVELS } from '../../audio';
import { GROUP, LOUD } from '../../levels';
import { BANKED } from '../../render';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import { VOLLEY } from './data';
import { createFight } from './fight';
import { BOSS_SOUNDS } from './render';

const [HIM, ME] = [7, 1];
const NAMES = Object.fromEntries(Object.entries(SOUND).map(([k, v]) => [v, k]));

const setup = () => {
  const heard: string[] = [];
  const cuts: string[] = [];
  const audio = {
    bank: vi.fn(),
    play: vi.fn((id: number, _at?: unknown) => {
      heard.push(NAMES[id]);
      return () => void cuts.push(NAMES[id]);
    }),
  };
  let now = 0;
  const fight = createFight(
    audio,
    () => 0.5,
    () => now,
  );
  const storm = createStorm();
  let tick = 0;
  const base: BossState = {
    phase: PHASE.SABER,
    wave: 3,
    left: 0,
    hp: 200,
    act: ACT.FIGHT,
    t: 0,
    foe: -1,
    strikes: [],
  };
  /** A snapshot, two ticks after the last, as the match hears it then draws it (twice). */
  const see = (b: Partial<BossState> | undefined, ground = true, over = false) => {
    tick += 2;
    now = tick / 60;
    const s = {
      tick,
      over,
      boss: b && { ...base, ...b },
      players: [
        { id: HIM, x: 5, y: 0, z: 0, ground },
        { id: ME, x: 0, y: 0, z: 0, ground: true },
      ],
    };
    fight.see(s, ME);
    storm(new Verts(), [0, 1.7, 0], now, s);
    storm(new Verts(), [0, 1.7, 0], now + 0.01, s);
  };
  return { audio, fight, heard, cuts, see };
};

beforeEach(() => setBoss(HIM));
afterEach(() => {
  setBoss(undefined);
  hearStorm(undefined);
});

describe('his acts heard', () => {
  it('tells the heavy blow and the charge apart, once each, where he stands', () => {
    const { audio, heard, see } = setup();
    see({});
    // The wire's time, rounded up to 4 ticks.
    for (let t = HEAVY_WIND; t > 0; t -= 2) {
      see({ act: ACT.WINDUP, t: 4 * Math.ceil(t / 4) });
    }
    expect(heard).toEqual(['BOSS_WIND']);
    expect(audio.play.mock.calls[0][1]).toEqual([5, 1.2, 0]);
    see({ act: ACT.HEAVY, t: 20 });
    see({ act: ACT.REST, t: 72 });
    for (let t = CHARGE_WIND; t > 0; t -= 2) {
      see({ act: ACT.WINDUP, t: 4 * Math.ceil(t / 4) });
    }
    see({ act: ACT.CHARGE, t: 60 });
    expect(heard).toEqual(['BOSS_WIND', 'BOSS_RUN']);
    // Out of his bunker, the shove's.
    see({ phase: PHASE.BUNKER });
    see({ phase: PHASE.BUNKER, act: ACT.WINDUP, t: 36 });
    expect(heard.at(-1)).toBe('BOSS_WIND');
  });

  it('cuts the tell of a blow his knee or his stun takes from him, not one that comes', () => {
    const { cuts, see } = setup();
    see({});
    see({ act: ACT.WINDUP, t: 44 });
    see({ act: ACT.HEAVY, t: 20 });
    expect(cuts).toEqual([]);
    see({ act: ACT.WINDUP, t: 44 });
    see({ act: ACT.KNEEL, t: KNEEL });
    expect(cuts).toEqual(['BOSS_WIND']);
  });

  it('sounds his knee once, as it meets the floor when he falls from the air', () => {
    const { heard, see } = setup();
    see({ phase: PHASE.STORM, act: ACT.HOVER, t: 100 }, false);
    see({ phase: PHASE.STORM, act: ACT.KNEEL, t: 148 }, false);
    see({ phase: PHASE.STORM, act: ACT.KNEEL, t: 144 }, false);
    expect(heard).toEqual([]);
    see({ phase: PHASE.STORM, act: ACT.KNEEL, t: 140 });
    see({ phase: PHASE.STORM, act: ACT.KNEEL, t: 136 });
    expect(heard).toEqual(['BOSS_KNEE']);
  });

  it('tolls once for his empty bar, and sends one shock from his rise, when it is drawn', () => {
    const { heard, see } = setup();
    see({});
    see({ act: ACT.BROKEN, t: 420, hp: 0 });
    see({ act: ACT.BROKEN, t: 416, hp: 0 });
    expect(heard).toEqual(['BOSS_TOLL']);
    const at: number[] = [];
    for (let t = RISE; t > 0; t -= 2) {
      see({ phase: PHASE.STORM, act: ACT.RISE, t: 4 * Math.ceil(t / 4) });
      if (heard.length > 1 && !at.length) {
        at.push(t);
      }
    }
    expect(heard).toEqual(['BOSS_TOLL', 'BOSS_SHOCK']);
    expect(Math.abs(at[0] - RISE_SHOCK)).toBeLessThanOrEqual(3);
  });

  it('warns this player as he becomes the mark, once a hunt, and never for another’s', () => {
    const { audio, heard, see } = setup();
    see({ foe: 3 });
    expect(heard).toEqual([]);
    see({ foe: ME });
    see({ foe: ME });
    // His knee ends no hunt: the same mark after it is no news.
    see({ foe: ME, act: ACT.REST, t: 72 });
    see({ foe: ME });
    expect(heard).toEqual(['BOSS_MARK']);
    // Centred: his own.
    expect(audio.play.mock.calls[0][1]).toBeUndefined();
    see({ foe: -1 });
    see({ foe: ME });
    expect(heard).toEqual(['BOSS_MARK', 'BOSS_MARK']);
  });

  it('is silent with no Dictator, on his throne, on the first sight of an act, and once over', () => {
    const { heard, see } = setup();
    see(undefined);
    see(undefined);
    see({ act: ACT.BROKEN, t: 400 });
    see({ act: ACT.BROKEN, t: 396 });
    see({ phase: PHASE.THRONE });
    see({ phase: PHASE.THRONE });
    see({ act: ACT.WINDUP, t: 44, foe: ME }, true, true);
    see({ act: ACT.BROKEN, t: 400, foe: ME }, true, true);
    expect(heard).toEqual([]);
  });
});

describe('the storm heard', () => {
  const bolt = (x: number, t: number): Strike => ({ x, y: 0, z: 0, t });

  it('warns then cracks for the nearest of a volley alone, once each', () => {
    const { audio, heard, see } = setup();
    see({ phase: PHASE.STORM, act: ACT.CAST });
    // The ring's twelve at once.
    for (let t: number = WARN; t > 0; t -= 2) {
      const strikes = Array.from({ length: 12 }, (_, i) => bolt(12 - i, t));
      see({ phase: PHASE.STORM, act: ACT.CAST, strikes });
    }
    expect(heard).toEqual(Array(VOLLEY.near).fill('BOSS_WARN'));
    expect(audio.play.mock.calls.map(c => c[1])).toEqual([1, 2, 3].map(x => [x, 0, 0]));
    see({ phase: PHASE.STORM, act: ACT.SINK, t: 240 });
    expect(heard.slice(VOLLEY.near)).toEqual(Array(VOLLEY.near).fill('BOSS_BOLT'));
  });

  it('keeps at most four warnings sounding, a nearer one fading the farthest out', () => {
    const { heard, cuts, see } = setup();
    const row = (n: number, x: number) => [0, 1, 2].map(i => bolt(x + i, WARN - 2 * n));
    see({ phase: PHASE.STORM });
    see({ phase: PHASE.STORM, strikes: row(0, 10) });
    see({ phase: PHASE.STORM, strikes: [...row(1, 10), ...row(0, 20)] });
    // One place left, for the nearest of the far row.
    expect([heard.length, cuts.length]).toEqual([VOLLEY.most, 0]);
    see({ phase: PHASE.STORM, strikes: [...row(2, 10), ...row(1, 20), ...row(0, 2)] });
    expect([heard.length, cuts.length]).toEqual([VOLLEY.most + 3, 3]);
  });
});

describe('the sounds themselves', () => {
  it('are banked one at a time, all of them, and rendered by no one else', () => {
    const { audio, fight } = setup();
    let n = 1;
    while (fight.bank()) {
      n++;
    }
    expect(n).toBe(8);
    expect(audio.bank.mock.calls.map(c => c[0])).toEqual(BOSS_SOUNDS);
    expect(BOSS_SOUNDS.every(id => BANKED.includes(id))).toBe(true);
  });

  it('last as long as what they tell', () => {
    const secs = (n: keyof typeof SOUND) => sound(n).length / RATE;
    expect(secs('BOSS_WARN')).toBeCloseTo(WARN / 60, 1);
    expect(secs('BOSS_WIND')).toBeCloseTo(HEAVY_WIND / 60, 1);
    expect(secs('BOSS_RUN')).toBeCloseTo(CHARGE_WIND / 60, 1);
  });

  it('leave room under full scale for the loudest moment: a volley’s cracks at his feet, the wave', () => {
    const top = (n: keyof typeof SOUND) =>
      peak(sound(n)) * gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
    expect(VOLLEY.near * top('BOSS_BOLT') + top('BOSS_SHOCK')).toBeLessThan(1.05);
    expect(top('BOSS_MARK')).toBeLessThan(0.5 * top('LASER'));
  });
});
