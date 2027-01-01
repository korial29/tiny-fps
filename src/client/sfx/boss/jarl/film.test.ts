// The Jarl's cinematic heard (docs/JARL.md "Heard"): each sound once, at its beat, from where it is seen; all stopped on a
// skip; his order heard once, in it or after it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACT, PHASE } from '../../../../shared/boss/data';
import { BEATS } from '../../../boss/intro/beats';
import { tellIntro } from '../../../boss/intro/ear';
import { COMMAND } from '../../../jarl/acts/data';
import { orderAt } from '../../../jarl/acts/command';
import { setBoss } from '../../../survival/look';
import { SOUND } from '../../sounds';
import type { Body } from '../blows/hearing';
import { createFight } from './fight';
import { orderIn } from './film';
import { CUES, FIRE } from './film.data';

const HIM = 7;
const NAMES = Object.fromEntries(Object.entries(SOUND).map(([k, v]) => [v, k.slice(5)]));
const DT = 1 / 60;

const setup = () => {
  let now = 0;
  const heard: [at: number, name: string][] = [];
  const cut: string[] = [];
  const fire = vi.fn();
  const audio = {
    bank: vi.fn(),
    listen: vi.fn(),
    loop: vi.fn(() => ({ set: fire })),
    play: vi.fn((id: number, _at?: unknown) => {
      heard.push([now, NAMES[id]]);
      return () => void cut.push(NAMES[id]);
    }),
  };
  const fight = createFight(audio, () => now);
  const body = (id: number, x: number, z: number): Body => ({ id, x, y: 1, z, ground: true });
  const see = (act: number, over = false) =>
    fight.see(
      {
        over,
        boss: {
          ...{ phase: PHASE.HUNT, wave: 0, left: 4, hp: 200, act, t: 100, foe: -1 },
          ...{ strikes: [], stones: 0, bursts: [], jarl: { back: false, fed: 0 } },
        },
        players: [
          body(HIM, 61, 26),
          body(1, 61, 54),
          ...[8, 9, 10, 11].map(i => body(i, i + 50, 25)),
        ],
      },
      1,
    );
  /** The cinematic drawn from `a` to `b`. */
  const film = (a: number, b: number) => {
    for (let t = a; t < b; t += DT) {
      now = t;
      see(ACT.INTRO);
      tellIntro({ t, eye: [60, 2, 32], yaw: 0.2 });
    }
  };
  /** His watch for `secs` after it. */
  const watch = (secs: number) => {
    tellIntro(undefined);
    for (let t = 0; t < secs; t += DT) {
      now += DT;
      see(ACT.WATCH);
    }
  };
  return { audio, heard, cut, fire, film, watch, see };
};
const count = (heard: [number, string][], n: string) => heard.filter(h => h[1] === n).length;

beforeEach(() => setBoss(HIM, 'jarl'));
afterEach(() => setBoss(undefined, 'dictator'));

describe('the Jarl’s cinematic heard', () => {
  it('plays each sound once, on the frame of its beat', () => {
    const { audio, heard, cut, film, watch } = setup();
    film(0, 9);
    expect(heard.map(h => h[1])).toEqual(CUES.map(c => NAMES[c[1]]));
    heard.forEach(([at], i) => {
      expect(at - CUES[i][0]).toBeGreaterThan(-1e-6);
      expect(at - CUES[i][0]).toBeLessThan(DT + 1e-6);
    });
    const steps = heard.filter(h => h[1] === 'STEP').map(h => h[0]);
    steps.forEach((at, i) => expect(Math.abs(at - BEATS.treads[i])).toBeLessThan(0.02));
    expect(steps).toHaveLength(BEATS.treads.length);
    // Heard from its camera, his men from where they stand.
    expect(audio.listen).toHaveBeenLastCalledWith([60, 2, 32], 0.2);
    const from = audio.play.mock.calls.filter(c => c[0] === SOUND.JARL_ANSWER).map(c => c[1]);
    expect(new Set(from.map(String)).size).toBe(4);
    // Over by itself, what rings goes on; nothing comes again.
    const n = heard.length;
    watch(4);
    expect([heard.length, cut]).toEqual([n, []]);
  });

  it('stops all at once on a skip, and gives the order with the gesture that follows', () => {
    for (const at of [0.6, 4.5, 7.5]) {
      const { heard, cut, fire, film, watch } = setup();
      film(0, at);
      const before = heard.map(h => h[1]);
      expect(before).not.toContain('BARK');
      tellIntro(undefined);
      expect(cut).toEqual(before);
      expect(fire.mock.lastCall![0]).toBe(0);
      watch(3);
      expect([count(heard, 'BARK'), count(heard, 'ANSWER')]).toEqual([1, 4]);
      const said = heard.find(h => h[1] === 'BARK')![0];
      expect(said - at - orderIn(at)).toBeLessThan(0.04);
      expect(fire.mock.lastCall![0]).toBe(0);
    }
  });

  it('never barks twice: skipped past it, the order is silent', () => {
    const { heard, cut, film, watch } = setup();
    film(0, 8.2);
    watch(3);
    expect(count(heard, 'BARK')).toBe(1);
    expect(cut).toContain('BARK');
  });

  it('times the order alone by his model’s own gesture', () => {
    expect(BEATS.alone).toBe(COMMAND.wound);
    for (const t of [7, 7.4, 7.9]) {
      expect(orderIn(t)).toBeCloseTo(COMMAND.wound - orderAt(t), 6);
    }
    expect(orderIn(2)).toBe(COMMAND.wound);
  });

  it('plays nothing late after a page that was away, and lets the fire die down', () => {
    const { heard, fire, film, watch } = setup();
    film(0, 0.5);
    film(8.985, 9);
    expect(heard.map(h => h[1])).toEqual(['EXHALE']);
    const lit = fire.mock.lastCall![0];
    watch(FIRE.goes / 2);
    expect(fire.mock.lastCall![0]).toBeGreaterThan(0);
    expect(fire.mock.lastCall![0]).toBeLessThan(lit);
    watch(FIRE.goes);
    expect(fire.mock.lastCall![0]).toBe(0);
  });
});
