// The call to the ship on the page (docs/CAVES.md "The way out"): on the radio's screen once, with his mentor's words
// and voice; and the ship's leaving, from its place to out of sight.
import { describe, expect, it, vi } from 'vitest';
import { CAVES_PLACES } from '../../shared/caves/places';
import { SCENE_TICKS } from '../../shared/caves/data';
import type { CavesWire } from '../../shared/caves/state';
import { TICK_HZ } from '../../shared/constants/core';
import { basis } from '../mesh';
import { CALL_SECS, createCall } from './call';
import { flightAt, watchAt } from './ship/flight';

const at = (called: boolean) => ({ called }) as CavesWire;
const line = () => ({
  hud: { comm: vi.fn(), hush: vi.fn() },
  audio: { load: vi.fn(), radio: vi.fn() },
});

describe('the call to the ship', () => {
  it('is said when the host says so, once', () => {
    const l = line();
    const see = createCall({ who: 'Old chief', words: 'Run!' }, l);
    [undefined, at(false), at(true), at(true)].forEach(now => see(now));
    expect(l.hud.comm.mock.calls).toEqual([['Old chief', 0, CALL_SECS, undefined, 'Run!']]);
    expect(l.audio.radio).not.toHaveBeenCalled();
  });

  it('is off the screen once he is aboard', () => {
    const l = line();
    const see = createCall({ who: 'Old chief', words: 'Run!' }, l);
    [at(false), at(true)].forEach(now => see(now));
    expect(l.hud.hush).not.toHaveBeenCalled();
    see(at(true), true);
    see(at(true), true);
    expect(l.hud.hush).toHaveBeenCalledTimes(1);
  });

  it('is not said again to a page that joins after it', () => {
    const l = line();
    const see = createCall({ who: 'Old chief', words: 'Run!' }, l);
    [at(true), at(true)].forEach(now => see(now));
    expect(l.hud.comm).not.toHaveBeenCalled();
  });

  it('keeps to its voice’s length, its sprite loaded ahead', () => {
    const l = line();
    const voice = { sprite: [], clip: [1, 3.5] as const };
    const see = createCall({ who: 'a', words: 'b', voice }, l);
    expect(l.audio.load).toHaveBeenCalledWith(voice.sprite);
    [at(false), at(true)].forEach(now => see(now));
    expect(l.hud.comm.mock.calls[0][2]).toBe(3.5);
    expect(l.audio.radio).toHaveBeenCalledWith(voice.sprite, voice.clip);
  });
});

describe('the ship’s leaving', () => {
  const { ship } = CAVES_PLACES;
  const END = SCENE_TICKS.leave / TICK_HZ;

  it('starts where the ship stood, its ramp down, and lifts once it is shut', () => {
    const { berth, motion } = flightAt(ship, 0);
    expect([berth.at, berth.yaw, motion.ramp, motion.turns]).toEqual([ship.at, ship.yaw, 1, 0]);
    for (let t = 0; t < END; t += 1 / 60) {
      const now = flightAt(ship, t);
      if (now.berth.at[1] > ship.at[1] + 0.3) {
        expect(now.motion.ramp).toBeLessThan(0.05);
      }
      const next = flightAt(ship, t + 1 / 60);
      // Eased: never faster than 60 m/s, and up all the way.
      expect(next.berth.at[1]).toBeGreaterThanOrEqual(now.berth.at[1]);
      expect(Math.hypot(...next.berth.at.map((v, i) => v - now.berth.at[i])) * 60).toBeLessThan(60);
    }
    // Over the trees round the clearing, 53 m up at most (day/glade.data.ts).
    expect(flightAt(ship, 4.6).berth.at[1]).toBeGreaterThan(54);
  });

  it('is watched till it leaves the camera’s sight, and is out of it at the end', () => {
    const off = (t: number) => {
      const { at: eye, yaw, pitch } = watchAt(ship, t);
      const [, , f] = basis(yaw, pitch);
      const to = flightAt(ship, t).berth.at.map((v, i) => v - eye[i]);
      const d = Math.hypot(...to);
      return (Math.acos((to[0] * f[0] + to[1] * f[1] + to[2] * f[2]) / d) * 180) / Math.PI;
    };
    expect([0, 1, 2, 3, 3.5].every(t => off(t) < 18)).toBe(true);
    expect(off(END)).toBeGreaterThan(30);
  });
});
