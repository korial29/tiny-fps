// The landing's shell fire on the client (issue #964): the snapshots read into shells announced and
// burst, the craters kept for the round; the whistle, the burst's fireball and sand, the shake by
// the distance and the ringing under SHELL_R; the mark glowing on the sand and the craters drawn.
import { describe, expect, it } from 'vitest';
import { NONE, SHELL_R } from '../../../shared/assault/data';
import { WARN_TICKS } from '../../../shared/assault/shells';
import type { AssaultState, PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { ARENA } from '../../../../test/room';
import { STRIDE } from '../../mesh';
import { SOUND } from '../../sfx/sounds';
import { CRATERS, CRATER_GO, SAND, SHAKE_R, WHISTLE_OVER } from './data';
import { createShells, markGlow, ringAt, shakeAt } from '.';
import { createShellWatch } from './watch';
import type { ShellWatch } from './watch';

const SPOT = { x: 10, y: 1, z: 4, hit: 400 };

const landing = (over: Partial<AssaultState> = {}): AssaultState => ({
  round: 1,
  attack: 0,
  t: SPOT.hit - WARN_TICKS,
  bunkers: [{ held: 0, fallen: false }],
  guns: [],
  lanes: [],
  locked: true,
  summit: 0,
  first: NONE,
  firstFell: 0,
  owed: false,
  shells: [SPOT],
  ...over,
});

/** What a watch tells of the shells coming and the craters at `now`: hits and warnings, spots and sizes. */
const told = (w: ShellWatch<unknown>, now: number) => {
  const [coming, craters]: [number[][], [unknown, number][]] = [[], []];
  w.coming(now, (s, _, k) => coming.push([s.hit, k]));
  w.craters(now, (s, _, size) => craters.push([s, size]));
  return { coming, craters };
};

const NONE_SEEN = { come: [], burst: [] };

describe('the shells as the snapshots tell them', () => {
  it('announces a shell once, bursts it at its hit, and keeps its crater for the round', () => {
    const w = createShellWatch(() => 0);
    expect(w.see(landing(), 0)).toEqual({ come: [SPOT], burst: [] });
    expect(w.see(landing({ t: SPOT.hit - 10 }), 1400)).toEqual(NONE_SEEN);
    expect(told(w, 750).coming[0][1]).toBeCloseTo(0.5, 5);
    const next = { ...SPOT, x: 20, hit: SPOT.hit + 200 };
    expect(w.see(landing({ t: SPOT.hit, shells: [] }), 1500)).toEqual({ come: [], burst: [SPOT] });
    expect(told(w, 1500)).toEqual({ coming: [], craters: [[SPOT, 1]] });
    w.see(landing({ t: next.hit - 30, shells: [next] }), 4000);
    // Seen late: its warning is half gone.
    expect(told(w, 4000).coming[0][1]).toBeCloseTo(1 - 30 / WARN_TICKS, 5);
    // A snapshot skipped past its hit, the next shell already on the wire: it burst all the same.
    const third = { ...next, hit: next.hit + 200 };
    expect(w.see(landing({ t: third.hit - 50, shells: [third] }), 8000)).toEqual({
      come: [third],
      burst: [next],
    });
    expect(told(w, 8000).craters.map(([s]) => s)).toEqual([SPOT, next]);
    // A new round: no crater, no shell.
    expect(w.see(landing({ round: 2, t: 10, shells: [] }), 9000)).toEqual(NONE_SEEN);
    expect(told(w, 9000)).toEqual({ coming: [], craters: [] });
  });

  it('follows several announced at once, each to its own hit', () => {
    const w = createShellWatch(() => 0);
    const two = { ...SPOT, x: 30, hit: SPOT.hit + 60 };
    w.see(landing(), 0);
    expect(w.see(landing({ t: two.hit - WARN_TICKS, shells: [SPOT, two] }), 1000).come).toEqual([
      two,
    ]);
    expect(told(w, 1000).coming.map(([hit]) => hit)).toEqual([SPOT.hit, two.hit]);
    expect(w.see(landing({ t: SPOT.hit, shells: [two] }), 1500).burst).toEqual([SPOT]);
    expect(told(w, 1500).coming.map(([hit]) => hit)).toEqual([two.hit]);
    expect(w.see(landing({ t: two.hit, shells: [] }), 2500).burst).toEqual([two]);
  });

  it('keeps CRATERS craters, the oldest shrinking away in CRATER_GO seconds', () => {
    const w = createShellWatch(() => 0);
    for (let k = 0; k <= CRATERS; k++) {
      const s = { ...SPOT, x: k, hit: 100 + 60 * k };
      w.see(landing({ t: s.hit - 50, shells: [s] }), 1000 * k);
      w.see(landing({ t: s.hit, shells: [] }), 1000 * k + 500);
    }
    const end = 1000 * CRATERS + 500;
    const sizes = (now: number) => told(w, now).craters.map(([, size]) => size);
    expect(sizes(end)).toHaveLength(CRATERS + 1);
    expect(sizes(end + CRATER_GO * 500)[0]).toBeCloseTo(0.5, 5);
    expect(sizes(end + CRATER_GO * 1000)).toEqual(Array(CRATERS).fill(1));
  });
});

describe('the shells seen and felt', () => {
  const setup = () => {
    const played: [number, unknown, number | undefined][] = [];
    const banked: number[] = [];
    const puffs: number[] = [];
    const booms: number[][] = [];
    const quakes: number[] = [];
    const shells = createShells(
      build(ARENA),
      { play: (id, at, db) => void played.push([id, at, db]), bank: id => banked.push(id) },
      {
        rockets: {
          time: () => 0,
          puffs: { add: (kind: number) => puffs.push(kind) },
          explode: (p: number[]) => booms.push(p),
        } as never,
      },
      { quake: k => quakes.push(k) },
      () => 0.5,
    );
    return { shells, played, banked, puffs, booms, quakes };
  };
  const me = (d: number) => ({ x: SPOT.x + d, y: SPOT.y - 1, z: SPOT.z, down: 0 }) as PlayerState;

  it('banks its three sounds, whistles as a shell comes, bursts in fire and sand where it hits', () => {
    const { shells, played, banked, puffs, booms, quakes } = setup();
    expect(banked).toEqual([SOUND.SHELL_WHISTLE, SOUND.SHELL_BLAST, SOUND.SHELL_RING]);
    shells.frame(landing(), me(3), 0);
    expect(played).toEqual([[SOUND.SHELL_WHISTLE, [SPOT.x, SPOT.y, SPOT.z], 0]]);
    shells.frame(landing({ t: SPOT.hit, shells: [] }), me(3), 1500);
    expect(booms).toHaveLength(1);
    expect(puffs).toHaveLength(SAND.puffs);
    expect(quakes).toEqual([shakeAt(3)]);
    expect(played.slice(1).map(([id]) => id)).toEqual([SOUND.SHELL_BLAST, SOUND.SHELL_RING]);
    expect(played[2]).toEqual([SOUND.SHELL_RING, undefined, ringAt(3)]);
  });

  it('lowers a whistle under those still heard, but for one on the own player', () => {
    const { shells, played } = setup();
    const far = { ...SPOT, x: 60, hit: SPOT.hit + 50 };
    const near = { ...SPOT, x: 14, hit: SPOT.hit + 80 };
    shells.frame(landing(), me(3), 0);
    shells.frame(landing({ t: SPOT.hit - 40, shells: [SPOT, far] }), me(3), 830);
    shells.frame(landing({ t: SPOT.hit - 10, shells: [SPOT, far, near] }), me(3), 1330);
    expect(played.map(([, , db]) => db)).toEqual([0, WHISTLE_OVER[1], 0]);
    // All of them together: under 2 dB over one.
    const power = WHISTLE_OVER.reduce((sum, db) => sum + 10 ** (db / 10), 0);
    expect(10 * Math.log10(power)).toBeLessThan(2);
  });

  it('shakes less with the distance and rings only under SHELL_R', () => {
    expect([0, SHAKE_R / 2, SHAKE_R, 2 * SHAKE_R].map(shakeAt)).toEqual([1, 0.5, 0, 0]);
    expect(ringAt(0)).toBe(0);
    expect(ringAt(SHELL_R - 0.01)!).toBeLessThan(ringAt(2)!);
    expect(ringAt(SHELL_R)).toBeUndefined();
    const { shells, played, quakes } = setup();
    shells.frame(landing(), me(9), 0);
    shells.frame(landing({ t: SPOT.hit, shells: [] }), me(9), 1500);
    expect(quakes).toEqual([shakeAt(9)]);
    expect(played.map(([id]) => id)).not.toContain(SOUND.SHELL_RING);
  });

  it('draws the mark glowing brighter to the hit, then the crater for the round', () => {
    expect(markGlow(1, 0)).toBeGreaterThan(markGlow(0, 0));
    const { shells } = setup();
    shells.frame(landing(), me(3), 0);
    const mark: number[] = [];
    shells.draw(mark, [0, 2, 0], 500);
    expect(mark.length).toBeGreaterThan(0);
    for (let i = 0; i < mark.length; i += STRIDE) {
      expect(mark[i + 8]).toBe(-2);
      expect(Math.hypot(mark[i] - SPOT.x, mark[i + 2] - SPOT.z)).toBeLessThan(SHELL_R + 0.2);
    }
    shells.frame(landing({ t: SPOT.hit, shells: [] }), me(3), 1500);
    const crater: number[] = [];
    shells.draw(crater, [0, 2, 0], 1600);
    expect(crater.length).toBeGreaterThan(0);
    expect(crater.some((_, i) => i % STRIDE === 8 && crater[i] === -2)).toBe(false);
  });
});
