// The caves heard: levels and lengths against the game's own, the scenes' cues, the warning, no music.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crossings, rms, sound } from '../../../../test/sfx';
import { LAND, SCENE_TICKS } from '../../../shared/caves/data';
import type { CavesWire } from '../../../shared/caves/state';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { TICK_HZ } from '../../../shared/constants/core';
import { MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { SHOTS, T } from '../../caves/cast/latched.data';
import { LEAD } from '../../caves/cast/blast.data';
import { CAMERA, CHARGE, SAYS, VANISH } from '../../caves/cast/escape.data';
import { FALLS, ROCK_AT } from '../../caves/rockfall/data';
import { CLOSE_UP, FACED } from '../../caves/cast/threat.data';
import { PLACES } from '../../caves/cast/threat';
import { MEN, STAMP } from '../../guards/data/threat';
import { setGuards } from '../../guards/state';
import { LANDS } from '../../caves/ship/arrival.data';
import { SECS } from '../../voice/evac/secs';
import { PARTING } from '../../voice/guard/parting';
import { THREAT } from '../../voice/guard/play';
import type { Audio } from '../audio';
import { bandpass } from '../bandpass';
import { GATHERS } from '../halberd/chief/vanish';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { ENGINE, MUFFLE, SHUT } from './data';
import { createDen } from './index';
import type { Heed } from './index';
import { COMES, FEET, LATCHED, LEAVE, PITCH, THREATENS } from './mix';
import { CAVES_SOUNDS } from './render';
import { BIG, BURIED, LASTS, ROCKS } from './rockfall/data';
import { partsOf } from './scenes';

const secs = (s: Float32Array) => s.length / RATE;

describe('the caves’ sounds', () => {
  it('are each given to the bank, once', () => {
    const own = Object.entries(SOUND).filter(([name]) => name.startsWith('CAVES_'));
    expect([...CAVES_SOUNDS].sort((a, b) => a - b)).toEqual(own.map(([, id]) => id));
  });

  it('bring the rock down in the way out: dull heavy blocks that do not ring, then the dust that thins out', () => {
    const s = sound('CAVES_ROCKFALL');
    const over = (a: number, b: number, x = s) => rms(x.subarray(a * RATE, b * RATE));
    expect(s.length / RATE).toBeCloseTo(LASTS.secs, 2);
    // Each slab is heard as it is seen to land.
    for (const [late] of BIG) {
      expect(over(late, late + 0.05)).toBeGreaterThan(1.3 * over(late - 0.03, late));
    }
    // No note in it: over any half second it is never like itself one period later (a resonance is, past 0.6).
    for (let t = ROCKS; t < BURIED; t += 0.2) {
      const x = s.subarray(t * RATE, (t + 0.5) * RATE);
      const e = x.reduce((m, v) => m + v * v, 0);
      for (const hz of [60, 80, 100, 130, 170, 220, 300, 400]) {
        // Eight periods on, 20 ms or more: what still beats then rings.
        const lag = Math.round((8 * RATE) / hz);
        expect(x.reduce((m, v, i) => m + v * (x[i + lag] ?? 0), 0) / e, `${hz} Hz`).toBeLessThan(
          0.3,
        );
      }
    }
    // The dust under the blocks, thinner and thinner, then nothing.
    expect(over(1.8, 2.2)).toBeLessThan(0.6 * over(ROCKS, BURIED));
    expect(over(2.8, 3.2)).toBeLessThan(0.6 * over(1.8, 2.2));
    expect(over(3.6, 3.8)).toBeLessThan(0.003);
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
  let said: Parameters<Audio['line']>[];
  let hushed: number;
  let loaded: unknown[];
  let loops: Map<number, number>;
  let took: ReturnType<typeof vi.fn<Audio['stage']>>;
  let den: ReturnType<typeof createDen>;
  let time: number;

  const wire = (more: Partial<CavesWire> = {}) =>
    ({ scene: -1, dive: 0, diver: -1, came: 0, ...more }) as CavesWire;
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
    [played, cut, loops, took, time] = [[], 0, new Map(), vi.fn(), 1000];
    [said, hushed, loaded] = [[], 0, []];
    const audio: Parameters<typeof createDen>[1] = {
      bank: () => {},
      play: (id, at, db = 0) => {
        played.push([id, at, db]);
        return () => cut++;
      },
      loop: id => ({ set: v => void loops.set(id, v) }),
      listen: () => {},
      stage: took,
      load: sprite => void loaded.push(sprite),
      line: (...line) => {
        said.push(line);
        return () => hushed++;
      },
    };
    den = createDen(CAVES_PLACES, audio, () => 0.5);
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

  /** The guards' cinematic up to `end` s, its lens where the cast has it. */
  const threatened = (end: number) => {
    for (let t = 0; t < end; t += 1 / 60) {
      frame({ scene: { kind: 'threat', t }, film: true, eye: [78.6, 36, 53.3] });
    }
  };

  it('has the chief’s words ready, his threat and his last as the level loads', () => {
    den.ahead()[0]();
    expect(loaded).toEqual([THREAT.sprite, PARTING.sprite]);
  });

  it('has the chief speak once his face is on the screen, from his mouth, and be done before the fight', () => {
    const over = THREATENS.at + THREAT.clip[1];
    expect(THREATENS.at).toBeGreaterThan(CLOSE_UP);
    // His face stays till his last word is out (the user, 2026-12-30).
    expect(over).toBeLessThan(FACED);
    expect(over).toBeGreaterThan(FACED - 0.4);
    threatened(LEAD + THREATENS.at - 0.05);
    expect(said).toHaveLength(0);
    threatened(SCENE_TICKS.threat / TICK_HZ);
    expect(said).toHaveLength(1);
    const [sprite, clip, at] = said[0];
    expect([sprite, clip]).toEqual([THREAT.sprite, THREAT.clip]);
    const [x, y, z] = PLACES[0].at;
    expect(at).toEqual([x, y + THREATENS.tall, z]);
  });

  it('cuts the chief short as the scene is skipped, and says nothing of it after', () => {
    threatened(LEAD + 5);
    expect([said.length, hushed]).toEqual([1, 0]);
    frame();
    expect(hushed).toBe(1);
    expect(cut).toBe(played.filter(p => p[0] !== SOUND.CAVES_BIRD).length);
    for (let i = 0; i < 240; i++) {
      frame();
    }
    expect([said.length, hushed]).toEqual([1, 1]);
    // Skipped before he speaks.
    threatened(LEAD + 2);
    frame();
    expect(said).toHaveLength(1);
  });

  it('hears the chief strike the ground and each man come on guard, then nothing but the chief', () => {
    const { cues } = partsOf(CAVES_PLACES).threat;
    threatened(SCENE_TICKS.threat / TICK_HZ);
    expect(heard(SOUND.HALBERD_BUTT)).toHaveLength(1);
    expect(cues.find(c => c[1] === SOUND.HALBERD_BUTT)![0]).toBe(LEAD + STAMP);
    // One foot each, and nobody's run (the user, 2026-12-30: they are there from the first).
    expect(heard(SOUND.STEP)).toHaveLength(MEN.length);
    expect(heard(SOUND.FLAK_SNAP)).toHaveLength(0);
    MEN.forEach(({ from, lift, fall }, i) => {
      const his = cues.filter(c => c[2] === i + 1).map(c => c[0]);
      expect(his[0]).toBeGreaterThan(LEAD + from);
      expect(his.at(-1)!).toBeLessThan(LEAD + from + lift + fall + 0.1);
    });
    expect(Math.max(...cues.map(c => c[0]))).toBeLessThan(LEAD + CLOSE_UP);
  });

  // The user, 2026-12-31: beaten, he defies him one last time and teleports away.
  describe('as the chief gets away', () => {
    const him = one({ id: 4, x: 70, y: 34, z: 50 });
    const flees = (from: number, end: number) => {
      for (let t = from; t < end; t += 1 / 60) {
        frame({ scene: { kind: 'escape', t }, film: true, eye: [71, 35, 50], others: [him] });
      }
    };
    beforeEach(() => setGuards([4], [4]));
    afterEach(() => setGuards());

    it('speaks from his mouth, then folds away from where the last blow found him, the field with his charge', () => {
      flees(0, SAYS - 0.02);
      expect(said).toHaveLength(0);
      flees(SAYS - 0.02, CHARGE - 0.02);
      expect(said.map(s => s.slice(0, 3))).toEqual([
        [PARTING.sprite, PARTING.clip, [70, 34 + CAMERA.face.up, 50]],
      ]);
      expect(heard(SOUND.CHIEF_VANISH)).toHaveLength(0);
      flees(CHARGE - 0.02, SCENE_TICKS.escape / TICK_HZ);
      expect(heard(SOUND.CHIEF_VANISH).map(p => p[1])).toEqual([[70, 34, 50]]);
      expect(VANISH - GATHERS).toBeCloseTo(CHARGE, 5);
      // Over by itself, its last glitter is left to die away.
      frame();
      expect(cut).toBe(0);
    });

    it('is cut short, word and field, as the scene is skipped', () => {
      flees(0, CHARGE + 0.5);
      frame();
      expect([hushed, cut]).toEqual([1, 1]);
      frame({}, 1);
      expect([said.length, heard(SOUND.CHIEF_VANISH).length]).toEqual([1, 1]);
    });
  });

  // The user, 2026-12-31: a blast brings the rock down behind him.
  it('hears the rock come down once, on the blast’s frame, where it falls, and never when it is over', () => {
    threatened(FALLS.blast - 0.02);
    expect(heard(SOUND.CAVES_ROCKFALL)).toHaveLength(0);
    threatened(SCENE_TICKS.threat / TICK_HZ);
    expect(heard(SOUND.CAVES_ROCKFALL)).toEqual([[SOUND.CAVES_ROCKFALL, ROCK_AT, 0]]);
    for (let i = 0; i < 60; i++) {
      frame({ now: wire({ fell: true }) });
    }
    expect(heard(SOUND.CAVES_ROCKFALL)).toHaveLength(1);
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

  it('takes the music’s bus and plays nothing on it (the user, 2026-12-29)', () => {
    expect(took).toHaveBeenCalledOnce();
    // Anything it did with them would throw.
    const [take] = took.mock.calls[0];
    expect(() => take(undefined!, undefined!)).not.toThrow();
  });

  /** The call `s` seconds ago. */
  const called = (s: number) =>
    wire({ called: true, came: Math.min(LAND.LONG, Math.round(60 * s)) });

  it('hears no ship before the last guard is down, then far off, and near it once it stands', () => {
    const at = (eye: [number, number, number], s = -1) => {
      frame({ eye, now: s < 0 ? wire() : called(s) });
      return loops.get(SOUND.CAVES_ENGINE)!;
    };
    expect(at([0, 1.6, 0])).toBe(0);
    const [x, y, z] = CAVES_PLACES.ship.at;
    // The guards first (the user, 2026-12-29).
    expect(at([66, 36, 52])).toBe(0);
    frame({ eye: [66, 36, 52], scene: { kind: 'threat', t: 2 }, film: true });
    expect(loops.get(SOUND.CAVES_ENGINE)).toBe(0);
    let far = 0;
    for (let i = 1; i < 60 * LANDS.done; i++) {
      if (i === 60) {
        far = loops.get(SOUND.CAVES_ENGINE)!;
        expect(far).toBeGreaterThan(0.1);
        expect(far).toBeLessThan(0.3);
      }
      at([66, 36, 52], i / 60);
    }
    const mouth = at([66, 36, 52], LANDS.done);
    expect(mouth).toBeGreaterThan(0.2);
    expect(at([x - 6, y + 1.6, z], LANDS.done)).toBeGreaterThan(2 * mouth);
    expect(loops.get(SOUND.CAVES_STREAM)).toBe(0);
  });

  it('answers his own steps by where he is, louder, and leaves the others’ alone', () => {
    const feet = den.feet({
      play: (id: number, at?: readonly number[], db = 0) => void played.push([id, at, db]),
    } as unknown as Audio);
    const step = (x: number, y: number, z: number, at?: [number, number, number]) => {
      frame({ me: one({ id: 0, x, y, z }) });
      played = [];
      feet.play(SOUND.STEP, at, -4);
      return played[0];
    };
    // The first passage, the pit, the clearing.
    expect(step(11, 1, 52)).toEqual([SOUND.CAVES_STEP, undefined, -4 + FEET.rock]);
    expect(step(-18, 0, 46)).toEqual([SOUND.CAVES_STEP_HALL, undefined, -4 + FEET.rock]);
    expect(step(89, 35, 52)).toEqual([SOUND.STEP, undefined, -4 + FEET.open]);
    expect(step(-18, 0, 46, [1, 2, 3])).toEqual([SOUND.STEP, [1, 2, 3], -4]);
  });

  it('comes down at the call: swelling till it touches, its feet, its ramp heard home as it is down, each once', () => {
    const eye: [number, number, number] = [67, 36, 53];
    frame({ eye });
    const levels: number[] = [];
    const { touch, open } = LANDS;
    for (let i = 0; i <= (open + 2) * 60; i++) {
      frame({ eye, now: called(i / 60) });
      levels.push(loops.get(SOUND.CAVES_ENGINE)!);
      if (i === Math.round((touch - 0.1) * 60)) {
        expect(played.map(p => p[0])).not.toContain(SOUND.CAVES_LAND);
      }
    }
    const level = (s: number) => levels[Math.round(60 * s)];
    // Each quarter of its way louder than the last, and no hole in it.
    for (let k = 1; k <= 3; k++) {
      expect(level((k * touch) / 4)).toBeGreaterThan(1.1 * level(((k - 1) * touch) / 4));
    }
    for (let s = 1; s < open; s += 0.25) {
      expect(level(s + 0.25)).toBeGreaterThan(0.6 * level(s));
    }
    expect(level(open + 2)).toBeLessThan(level(touch - 0.5));
    expect(heard(SOUND.CAVES_LAND)).toHaveLength(1);
    expect(heard(SOUND.CAVES_RAMP)).toHaveLength(1);
    expect(Math.abs(COMES.ramp.at + SHUT / COMES.ramp.rate - open)).toBeLessThan(0.1);
  });

  it('finds the ship standing when the call was before the page', () => {
    for (let i = 0; i < 600; i++) {
      frame({ eye: [67, 36, 53], now: called(LANDS.done) });
    }
    expect(heard(SOUND.CAVES_LAND)).toHaveLength(0);
  });

  it('has a heavy rotor for a ship: 10 to 14 slaps a second, most of it at 40 to 160 Hz', () => {
    const rates = [...COMES.power, ...LEAVE.engine].map(k => k[2]);
    for (const pitch of Object.values(PITCH)) {
      expect(ENGINE.chop * pitch * Math.min(...rates)).toBeGreaterThanOrEqual(10);
      expect(ENGINE.chop * pitch * Math.max(...rates)).toBeLessThanOrEqual(14);
    }
    // A whole number of turns a loop.
    expect((ENGINE.secs * ENGINE.chop) % ENGINE.blades).toBe(0);
    const s = sound('CAVES_ENGINE');
    const share = (hz: number, q: number) => {
      const [one, two] = [bandpass(RATE), bandpass(RATE)];
      return rms(s.map(v => two(one(v, hz, q), hz, q))) / rms(s);
    };
    expect(share(80, 0.7)).toBeGreaterThan(0.6);
    // What a laptop's speakers have of it, and no whine.
    expect(share(320, 1)).toBeGreaterThan(0.12);
    expect(share(2000, 0.7)).toBeLessThan(0.08);
  });

  it('leaves with the ship: its ramp, its rotors, its flight, then nothing', () => {
    for (let t = 0; t <= 5; t += 1 / 60) {
      frame({ scene: { kind: 'leave', t }, film: true, eye: [33, 36, 41] });
    }
    expect(played.map(p => p[0])).toEqual([SOUND.CAVES_SPIN, SOUND.CAVES_RAMP, SOUND.CAVES_LIFT]);
    expect(loops.get(SOUND.CAVES_ENGINE)).toBeLessThan(0.02);
  });
});
