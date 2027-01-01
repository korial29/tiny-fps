// The Dreadnought's fight heard (docs/DREADNOUGHT.md "Heard"): each act once as it comes, where it stands, every
// tell its own sound; its missiles at their marks, its beam's pitch, its hits by plate, its limp, its end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BLOWS } from '../../../boss/beats';
import { KNEEL, RISE, RISE_SHOCK } from '../../../../shared/boss/acts';
import { ACT, PHASE } from '../../../../shared/boss/data';
import { ORDER } from '../../../../shared/boss/wave';
import {
  BEAM,
  GUN,
  MISSILES,
  PLATE,
  RAM,
  SLAM,
  STOMP,
  VENT,
  VENT_CORE,
  WAKE,
} from '../../../../shared/boss/dread/data';
import { EXEC } from '../../../../shared/constants/health';
import type { BossState, DreadState } from '../../../../shared/types';
import { peak, rms, sound } from '../../../../../test/sfx';
import { setBoss } from '../../../survival/look';
import { gain, LEVELS } from '../../audio';
import { GROUP, LOUD } from '../../levels';
import { PRESENCE } from '../../presence/data';
import { BANKED } from '../../render';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import type { Body } from '../blows/hearing';
import { createFight, nearing } from './fight';
import { DREAD_SOUNDS } from './render';

const [IT, ME, MATE] = [7, 1, 2];
const NAMES = Object.fromEntries(
  Object.entries(SOUND).map(([k, v]) => [v, k.replace(/^DREAD_/, '')]),
);
/** The wire's ticks. */
const wire = (t: number) => 4 * Math.ceil(t / 4);

const setup = () => {
  const heard: string[] = [];
  const cuts: string[] = [];
  let now = 0;
  const hum = { set: vi.fn() };
  const audio = {
    bank: vi.fn(),
    loop: vi.fn(() => hum),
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
    its: Partial<DreadState> = {},
    it: Partial<Body> = {},
    over = false,
  ) => {
    now += 1 / 30;
    fight.see(
      {
        over,
        boss: {
          ...{ phase: PHASE.FORTRESS, wave: 0, left: 0, hp: 200, act: ACT.FIGHT, t: 0, foe: -1 },
          ...{ strikes: [], stones: 0, bursts: [] },
          ...b,
          dread: { heat: 0, line: 0, arc: 0, twin: false, rings: [], ...its },
        },
        players: [
          { id: IT, x: 5, y: 0, z: 0, yaw: 0, ground: true, ...it },
          { id: ME, x: 0, y: 0, z: 0, ground: true },
        ],
      },
      ME,
    );
  };
  /** Runs an act out, two ticks a snapshot. */
  const run = (act: number, ticks: number, phase: number = PHASE.FORTRESS) => {
    for (let t = ticks; t > 0; t -= 2) {
      see({ phase, act, t: wire(t) });
    }
  };
  return { audio, fight, heard, cuts, see, run, hum };
};

beforeEach(() => setBoss(IT, 'dreadnought'));
afterEach(() => setBoss(undefined, 'dictator'));

describe('FORTRESS heard', () => {
  it('sends its guards with a signal of its own, once, before its opening', () => {
    const { heard, see } = setup();
    see({ act: ACT.ORDER, t: ORDER });
    expect(heard).toEqual([]);
    for (let t = ORDER - 2; t > 0; t -= 2) {
      see({ act: ACT.ORDER, t });
    }
    see({ act: ACT.WATCH, t: 0 });
    expect(heard).toEqual(['ORDER']);
    see({ act: ACT.WAKE, t: WAKE - 4 });
    expect(heard).toEqual(['ORDER', 'WAKE']);
  });

  it('wakes once, and not while the room waits for its first player', () => {
    const { heard, see, run } = setup();
    for (let k = 0; k < 30; k++) {
      see({ act: ACT.WAKE, t: WAKE });
    }
    expect(heard).toEqual([]);
    run(ACT.WAKE, WAKE);
    expect(heard).toEqual(['WAKE']);
  });

  it('tells each attack once by a sound of its own, at its hull, and its burst by one sound', () => {
    const { audio, heard, see, run } = setup();
    see({});
    run(ACT.SPIN, GUN.wind);
    run(ACT.SPRAY, GUN.ticks);
    run(ACT.FIGHT, 0);
    see({});
    run(ACT.MISSILES, MISSILES.ticks);
    see({});
    run(ACT.STOMP_WIND, STOMP.wind);
    run(ACT.STOMP, STOMP.ticks);
    run(ACT.VENT, VENT);
    expect(heard).toEqual([...['SPIN', 'SPRAY', 'RACKS', 'LAUNCH', 'STOMP_WIND', 'STOMP', 'VENT']]);
    expect(audio.play.mock.calls[0][1]).toEqual([5, 2.4, 0]);
  });

  it('whistles then blasts at each mark, and is silent for one called off', () => {
    const { audio, heard, see } = setup();
    const [a, b] = [
      { x: 1, y: 0, z: 2 },
      { x: 9, y: 0, z: 9 },
    ];
    see({ strikes: [{ ...a, t: 72 }] });
    see({
      strikes: [
        { ...a, t: 38 },
        { ...b, t: 60 },
      ],
    });
    see({
      strikes: [
        { ...a, t: 35 },
        { ...b, t: 58 },
      ],
    });
    see({
      strikes: [
        { ...a, t: 1 },
        { ...b, t: 50 },
      ],
    });
    see({});
    expect(heard).toEqual(['WHISTLE', 'BLAST']);
    expect(audio.play.mock.calls.map(c => c[1])).toEqual([
      [1, 2, 2],
      [1, 0.5, 2],
    ]);
  });

  it('cuts its burst when its knee takes it, and falls by a sound of its own', () => {
    const { heard, cuts, see } = setup();
    see({});
    see({ act: ACT.SPRAY, t: GUN.ticks });
    see({ act: ACT.KNEEL, t: KNEEL });
    expect([heard, cuts]).toEqual([['SPRAY', 'KNEE'], ['SPRAY']]);
  });

  it('tells its armour from its reactor, few at once, the own player’s over the others’', () => {
    const { audio, see } = setup();
    const hit = (n: number, plate: number, by = ME) => see({}, { hit: { n, plate, by, yaw: 0 } });
    see({});
    const gap = () => [0, 1].forEach(() => see({}, { hit: last }));
    let last = { n: 1, plate: PLATE.FRONT as number, by: ME, yaw: 0 };
    hit(1, PLATE.FRONT);
    // Two snapshots, 0.067 s: too soon for another.
    hit(2, PLATE.FRONT);
    last = { ...last, n: 2 };
    gap();
    hit(3, PLATE.SIDE);
    last = { ...last, n: 3 };
    gap();
    hit(4, PLATE.BARE, MATE);
    const [front, side, bare] = audio.play.mock.calls;
    expect(audio.play).toHaveBeenCalledTimes(3);
    expect([front[0], side[0], bare[0]]).toEqual([
      SOUND.DREAD_DULL,
      SOUND.DREAD_DULL,
      SOUND.DREAD_BRIGHT,
    ]);
    expect(side[3]!).toBeGreaterThan(front[3]!);
    expect(bare[2]!).toBeLessThan(front[2]!);
  });
});

describe('CORE heard', () => {
  const phase = PHASE.CORE;

  it('limps: a foot dragged, one in two, none standing', () => {
    const { heard, see } = setup();
    // 3 s at 4 m/s: 12 m, 1.1 m a step.
    for (let i = 0; i < 90; i++) {
      see({ phase }, {}, { x: 0.133 * i, vx: 4, vz: 0 });
    }
    const n = heard.length;
    expect(n).toBeGreaterThanOrEqual(9);
    expect(n).toBeLessThanOrEqual(12);
    heard.forEach((h, i) => expect(h).toBe(i % 2 ? 'LIMP' : 'STEP'));
    for (let i = 0; i < 30; i++) {
      see({ phase }, {}, { x: 12 });
    }
    expect(heard).toHaveLength(n);
  });

  it('steps as it turns on the spot', () => {
    const { heard, see } = setup();
    // 2 s at 1.2 rad/s: a step each 0.44 s.
    for (let i = 0; i < 60; i++) {
      see({}, {}, { yaw: 3 + 0.04 * i });
    }
    expect(heard.length).toBeGreaterThanOrEqual(4);
    expect(heard.length).toBeLessThanOrEqual(5);
  });

  it('sounds its horn, runs, and crashes against a wall in place of its knee', () => {
    const { heard, cuts, see, run } = setup();
    see({ phase });
    run(ACT.RAM_WIND, RAM.wind, phase);
    run(ACT.RAM, 40, phase);
    see({ phase, act: ACT.KNEEL, t: KNEEL });
    expect(heard).toEqual(['HORN', 'RAM', 'CRASH']);
    expect(cuts).toContain('RAM');
  });

  it('stops the sound of its run as the run stops, wall or not', () => {
    const { cuts, see, run } = setup();
    see({ phase });
    run(ACT.RAM, 40, phase);
    see({ phase });
    expect(cuts).toEqual(['RAM']);
  });

  it('slams once a ring, twice under half its bar', () => {
    const { heard, see, run } = setup();
    see({ phase });
    run(ACT.SLAM_WIND, SLAM.wind, phase);
    const at = { x: 5, y: 0, z: 0 };
    for (let t = 1; t < 110; t += 2) {
      const rings = [{ ...at, t }, ...(t > SLAM.gap ? [{ ...at, t: t - SLAM.gap }] : [])];
      see({ phase, act: ACT.SLAM, t: 30 }, { rings });
    }
    see({ phase });
    expect(heard).toEqual(['RATCHET', 'SLAM', 'SLAM']);
  });

  it('hums while its beam turns: higher as it comes round to the ear, low once it has gone by', () => {
    const { heard, see, run, hum } = setup();
    see({ phase });
    run(ACT.BEAM_WIND, BEAM.wind, phase);
    expect(heard).toEqual(['CHARGE']);
    // It is at (5, 0, 0), the ear at the origin: a bearing of a quarter turn.
    const beam = (line: number, arc = 6) => {
      see({ phase, act: ACT.BEAM, t: 200 }, { line, arc });
      return hum.set.mock.calls.at(-1)![1] as number;
    };
    const [far, near, past] = [beam(-1), beam(1.4), beam(1.8)];
    expect(near).toBeGreaterThan(far);
    expect(past).toBeLessThan(far);
    // The other way round it is the other way about.
    expect(beam(1.8, -6)).toBeGreaterThan(beam(1.4, -6));
    run(ACT.VENT, VENT_CORE, phase);
    expect(hum.set.mock.calls.at(-1)![0]).toBe(0);
    expect(heard).toEqual(['CHARGE', 'VENT']);
  });

  it('nears each of two beams twice a turn', () => {
    expect(nearing(0, 1, false, 0.1)).toBeGreaterThan(0.95);
    expect(nearing(0, 1, false, Math.PI + 0.1)).toBeCloseTo(0.5, 1);
    expect(nearing(0, 1, true, Math.PI + 0.1)).toBeGreaterThan(0.95);
    expect(nearing(0, -1, true, 0.1)).toBeLessThan(0.05);
  });

  it('rises with its engine, the shock and its plates torn off, once', () => {
    const { heard, see } = setup();
    see({});
    see({ act: ACT.BROKEN, t: 420, hp: 0 });
    let at = 0;
    for (let t = RISE; t > 0; t -= 2) {
      see({ phase, act: ACT.RISE, t: wire(t) });
      at ||= heard.includes('BOSS_SHOCK') ? t : 0;
    }
    see({ phase });
    expect(heard).toEqual(['BOSS_TOLL', 'RISE', 'BOSS_SHOCK', 'TEAR']);
    expect(Math.abs(at - RISE_SHOCK)).toBeLessThanOrEqual(3);
  });

  it('is torn by the execution’s last cut when there is one, and not again', () => {
    const { heard, see } = setup();
    see({});
    see({ act: ACT.BROKEN, t: 420, hp: 0 });
    for (const lock of [EXEC.TICKS, EXEC.TICKS - BLOWS.LAST, 1]) {
      see({ act: ACT.BROKEN, t: 300, hp: 0 }, {}, { exec: EXEC.VICTIM, lock });
    }
    for (let t = RISE; t > 0; t -= 2) {
      see({ phase, act: ACT.RISE, t: wire(t) });
    }
    expect(heard.filter(h => h === 'TEAR')).toHaveLength(1);
    expect(heard.indexOf('TEAR')).toBeLessThan(heard.indexOf('RISE'));
  });

  it('dies once, and is silent with the match over', () => {
    const { heard, see, hum } = setup();
    see({ phase, act: ACT.BROKEN, t: 300, hp: 0 });
    for (let k = 0; k < 5; k++) {
      see({ phase, act: ACT.BROKEN, t: 300, hp: 0 }, {}, { down: 60 });
    }
    see({ phase, act: ACT.BROKEN, t: 300, hp: 0 }, {}, { down: 60 }, true);
    expect(heard).toEqual(['DEATH']);
    expect(hum.set).not.toHaveBeenCalled();
  });
});

describe('the sounds themselves', () => {
  const OWN = Object.keys(SOUND).filter(k => k.startsWith('DREAD_')) as (keyof typeof SOUND)[];
  const heardAt = (n: keyof typeof SOUND) => gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));

  it('are banked one at a time, all of them, each with a cap on its number', () => {
    const { audio, fight } = setup();
    while (fight.bank()) {
      // Each call banks one.
    }
    expect(audio.bank.mock.calls.map(c => c[0])).toEqual(DREAD_SOUNDS);
    expect(DREAD_SOUNDS).toHaveLength(4 + OWN.length);
    expect(DREAD_SOUNDS.every(id => BANKED.includes(id))).toBe(true);
    for (const n of OWN.filter(k => k !== 'DREAD_HUM')) {
      expect(PRESENCE[SOUND[n]]?.voices, n).toBeLessThanOrEqual(3);
    }
  });

  it('last as long as what they tell', () => {
    for (const [name, ticks] of [
      ['DREAD_SPIN', GUN.wind],
      ['DREAD_STOMP_WIND', STOMP.wind],
      ['DREAD_HORN', RAM.wind],
      ['DREAD_RATCHET', SLAM.wind],
      ['DREAD_CHARGE', BEAM.wind],
    ] as const) {
      expect(Math.abs(sound(name).length / RATE - ticks / 60), name).toBeLessThan(0.06);
    }
  });

  it('are about as loud as the Dictator’s; its tells stay over its burst and the hits it takes', () => {
    const top = (n: keyof typeof SOUND) => peak(sound(n)) * heardAt(n);
    /** The loudest tenth of a second. */
    const loud = (n: keyof typeof SOUND) => {
      const [s, w] = [sound(n), RATE / 10];
      let most = 0;
      for (let i = 0; i < s.length; i += w / 2) {
        const part = s.subarray(i, i + w);
        most = Math.max(most, rms(part) * Math.sqrt(part.length / w));
      }
      return most * heardAt(n);
    };
    for (const n of OWN) {
      expect(top(n), n).toBeLessThan(1.35 * top('BOSS_WIND'));
    }
    const under = Math.max(...(['DREAD_SPRAY', 'DREAD_DULL', 'DREAD_BRIGHT'] as const).map(loud));
    for (const n of ['SPIN', 'RACKS', 'STOMP_WIND', 'VENT', 'HORN', 'RATCHET', 'CHARGE'] as const) {
      expect(loud(`DREAD_${n}`), n).toBeGreaterThan(1.3 * under);
    }
  });

  it('has a dull hit and a bright one: seven times as many crossings a second at least', () => {
    const hz = (s: Float32Array) => {
      let n = 0;
      for (let i = 1; i < s.length; i++) {
        n += +(s[i] < 0 !== s[i - 1] < 0);
      }
      return n / s.length;
    };
    expect(hz(sound('DREAD_BRIGHT'))).toBeGreaterThan(7 * hz(sound('DREAD_DULL')));
  });
});
