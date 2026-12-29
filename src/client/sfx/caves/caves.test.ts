// The caves heard: levels and lengths against the game's own, the scenes' cues, the warning, the music's layers.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { crossings, peak, rms, sound } from '../../../../test/sfx';
import { SCENE_TICKS } from '../../../shared/caves/data';
import type { CavesWire } from '../../../shared/caves/state';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { TICK_HZ } from '../../../shared/constants/core';
import { MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { SHOTS, T } from '../../caves/cast/latched.data';
import { SECS } from '../../voice/evac/secs';
import type { Audio } from '../audio';
import { bandpass } from '../bandpass';
import { perform } from '../conquest/tracker';
import { MUSIC_RATE } from '../music';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { MUFFLE } from './data';
import { createDen } from './index';
import type { Heed } from './index';
import { LATCHED } from './mix';
import { CAVES_SOUNDS } from './render';
import { partsOf } from './scenes';
import { DAYLIGHT, HOLLOW, LOOP, SWARM } from './songs';

const secs = (s: Float32Array) => s.length / RATE;

describe('the caves’ sounds', () => {
  it('are each given to the bank, once', () => {
    const own = Object.entries(SOUND).filter(([name]) => name.startsWith('CAVES_'));
    expect([...CAVES_SOUNDS].sort((a, b) => a - b)).toEqual(own.map(([, id]) => id));
  });

  it('warn of a drop at once, and higher than a gun', () => {
    const [warn, gun] = [sound('CAVES_WARN'), sound('LASER')];
    const loud = warn.findIndex(x => Math.abs(x) > 0.4) / RATE;
    expect(loud).toBeLessThan(0.03);
    // Its first quarter of a second carries as much as a shot's whole.
    expect(rms(warn.subarray(0, RATE / 4))).toBeGreaterThan(0.8 * rms(gun));
    expect(crossings(warn.subarray(0, RATE / 2))).toBeGreaterThan(5000);
  });

  it('scream long, then through the body on his mouth', () => {
    const s = sound('CAVES_SCREAM');
    const { shut, over } = MUFFLE;
    const part = (a: number, b: number) => s.subarray(a * RATE, b * RATE);
    // How much of it is a voice's edge, round 3 kHz.
    const edge = (x: Float32Array) => {
      const [one, two] = [bandpass(RATE), bandpass(RATE)];
      return rms(x.map(v => two(one(v, 3000, 3), 3000, 3))) / rms(x);
    };
    expect(edge(part(0.2, shut))).toBeGreaterThan(2 * edge(part(shut + over, 1.8)));
    expect(rms(part(1, 1.8))).toBeGreaterThan(0.25 * rms(part(0.2, shut)));
    // Still his voice in the hall as his breath goes, out of it before he stirs.
    expect(secs(s)).toBeLessThan(T.rise - T.latch + LATCHED.scream.early + 0.5);
  });

  it('join their loops’ ends', () => {
    for (const name of [
      'CAVES_WIND',
      'CAVES_STREAM',
      'CAVES_FALL',
      'CAVES_INSECTS',
      'CAVES_ENGINE',
    ] as const) {
      const s = sound(name);
      const step = s.reduce((m, x, i) => (i ? Math.max(m, Math.abs(x - s[i - 1])) : 0), 0);
      expect(Math.abs(s[0] - s[s.length - 1]), name).toBeLessThanOrEqual(1.2 * step);
    }
  });
});

describe('the caves’ music', () => {
  it('has its two layers of one length, on the same chords', () => {
    expect(perform(HOLLOW)).toHaveLength(LOOP * MUSIC_RATE);
    expect(perform(SWARM)).toHaveLength(LOOP * MUSIC_RATE);
    expect(SWARM.changes).toBe(HOLLOW.changes);
  });

  it('is at the maps’ level', () => {
    for (const song of [HOLLOW, SWARM, DAYLIGHT]) {
      const s = perform(song);
      expect(peak(s)).toBeLessThanOrEqual(0.27);
      expect(20 * Math.log10(rms(s))).toBeGreaterThan(-28);
    }
  });
});

describe('the mentors’ calls', () => {
  it('last as long as they are read', () => {
    for (const s of Object.values(SECS)) {
      expect(s).toBeGreaterThan(3);
      expect(s).toBeLessThan(6);
    }
  });
});

describe('the caves heard', () => {
  type Played = [id: number, at: readonly number[] | undefined, db: number];
  let played: Played[];
  let cut: number;
  let loops: Map<number, number>;
  let levels: number[];
  let den: ReturnType<typeof createDen>;
  let time: number;

  const wire = (more: Partial<CavesWire> = {}) =>
    ({ scene: -1, dive: 0, diver: -1, ...more }) as CavesWire;
  const one = (more: Partial<PlayerState>) =>
    ({
      id: 5,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      mode: 0,
      wall: 0,
      down: 0,
      ...more,
    }) as PlayerState;
  const frame = (h: Partial<Heed> = {}, dt = 1 / 60) => {
    time += dt * 1000;
    den.frame({
      now: wire(),
      me: one({ id: 0 }),
      others: [],
      eye: [0, 1.6, 0],
      yaw: 0,
      film: false,
      whose: 'gear',
      time,
      ...h,
    });
  };
  const heard = (id: number) => played.filter(p => p[0] === id);

  beforeEach(() => {
    [played, cut, loops, levels, time] = [[], 0, new Map(), [0, 0, 0], 1000];
    class Buffer {
      data: Float32Array;
      constructor({ length }: { length: number }) {
        this.data = new Float32Array(length);
      }
      getChannelData() {
        return this.data;
      }
    }
    vi.stubGlobal('AudioBuffer', Buffer);
    let k = 0;
    const node = () => ({ connect: () => {}, start: () => {} });
    const ctx = {
      currentTime: 0,
      createBufferSource: node,
      createGain: () => {
        const n = k++;
        return {
          ...node(),
          gain: { value: 0, setTargetAtTime: (v: number) => (levels[n] = v) },
        };
      },
    } as unknown as AudioContext;
    const audio: Pick<Audio, 'bank' | 'play' | 'loop' | 'listen' | 'stage'> = {
      bank: () => {},
      play: (id, at, db = 0) => {
        played.push([id, at, db]);
        return () => cut++;
      },
      loop: id => ({ set: v => void loops.set(id, v) }),
      listen: () => {},
      stage: take => take(ctx, {} as GainNode),
    };
    den = createDen(CAVES_PLACES, audio, () => 0.5);
    den
      .ahead()
      .slice(-3)
      .forEach(step => step());
    return () => vi.unstubAllGlobals();
  });

  it('plays each of a scene’s cues once, in its time, and lets them end with it', () => {
    const { cues } = partsOf(CAVES_PLACES).latched;
    const whole = SCENE_TICKS.latched / TICK_HZ;
    for (let t = 0; t < whole; t += 1 / 60) {
      frame({ scene: { kind: 'latched', t } });
    }
    for (const id of new Set(cues.map(c => c[1]))) {
      expect(heard(id)).toHaveLength(cues.filter(c => c[1] === id).length);
    }
    expect(heard(SOUND.CAVES_SHOT)).toHaveLength(SHOTS.length);
    frame();
    expect(cut).toBe(0);
  });

  it('stops what a skipped cinematic was saying', () => {
    for (let t = 0; t < 1; t += 1 / 60) {
      frame({ scene: { kind: 'ceiling', t }, film: true });
    }
    const n = played.length;
    expect(n).toBeGreaterThan(3);
    frame();
    expect(cut).toBe(n);
  });

  it('does not play over a scene joined late', () => {
    frame({ scene: { kind: 'latched', t: 5 } });
    expect(heard(SOUND.CAVES_SHOT)).toHaveLength(0);
  });

  it('warns once a drop, from over his head', () => {
    const others = [one({ id: 7, y: 11 })];
    for (let dive = 30; dive > 0; dive--) {
      frame({ now: wire({ dive, diver: 7 }), others });
    }
    expect(heard(SOUND.CAVES_WARN)).toHaveLength(1);
    expect(heard(SOUND.CAVES_WARN)[0][1]).toEqual([0, 12, 0]);
    frame({ others });
    frame({ now: wire({ dive: 30, diver: 7 }), others });
    expect(heard(SOUND.CAVES_WARN)).toHaveLength(2);
  });

  it('lets the claws overhead be heard now and then, of those that move alone', () => {
    const up = { mode: MODE.CLING, wall: SIDE.CEILING, y: 8 };
    for (let i = 0; i < 600; i++) {
      frame({ others: [one({ id: 7, ...up })] });
    }
    expect(heard(SOUND.CAVES_CLAWS)).toHaveLength(0);
    for (let i = 0; i < 600; i++) {
      frame({ others: [one({ id: 7, ...up, vx: 4 })] });
    }
    expect(heard(SOUND.CAVES_CLAWS).length).toBeGreaterThan(3);
    expect(heard(SOUND.CAVES_CLAWS).length).toBeLessThan(11);
  });

  it('brings the ambush’s layer in with it and lets it go after', () => {
    frame();
    const [calm] = levels;
    expect(calm).toBeGreaterThan(0);
    expect(levels[1]).toBe(0);
    frame({ others: [one({ x: 6, vx: 5 })] });
    expect(levels[1]).toBeGreaterThan(calm / 2);
    expect(levels[0]).toBeLessThan(calm);
    // One that lies in wait starts none.
    for (let i = 0; i < 300; i++) {
      frame({ others: [one({ x: 6 })] });
    }
    expect(levels[1]).toBe(0);
  });

  it('hears the ship from the canyon’s mouth on, louder near, and never under the rock', () => {
    const at = (eye: [number, number, number]) => {
      frame({ eye });
      return loops.get(SOUND.CAVES_ENGINE)!;
    };
    expect(at([0, 1.6, 0])).toBe(0);
    const [x, y, z] = CAVES_PLACES.ship.at;
    const mouth = at([15, 36, 50]);
    expect(mouth).toBeGreaterThan(0.1);
    expect(at([x - 6, y + 1.6, z])).toBeGreaterThan(2.5 * mouth);
    expect(loops.get(SOUND.CAVES_STREAM)).toBe(0);
  });

  it('leaves with the ship: its ramp, its rotors, its flight, then nothing', () => {
    for (let t = 0; t <= 5; t += 1 / 60) {
      frame({ scene: { kind: 'leave', t }, film: true, eye: [33, 36, 41] });
    }
    expect(played.map(p => p[0])).toEqual([SOUND.CAVES_SPIN, SOUND.CAVES_RAMP, SOUND.CAVES_LIFT]);
    expect(loops.get(SOUND.CAVES_ENGINE)).toBeLessThan(0.02);
    expect(levels[2]).toBe(0);
  });
});
