// The landing's shell fire on the client (issue #964): the snapshots read into shells announced and
// burst, the craters kept for the round; the whistle, the burst's fireball and sand, the shake by
// the distance and the ringing under SHELL_R; the mark glowing on the sand and the craters drawn.
import { describe, expect, it } from 'vitest';
import { NONE, SHELL_R } from '../../../shared/assault/data';
import { WARN_TICKS } from '../../../shared/assault/shells';
import { NOBODY } from '../../../shared/types';
import type { AssaultState, PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { ARENA } from '../../../../test/room';
import { STRIDE } from '../../mesh';
import { SOUND } from '../../sfx/sounds';
import { SAND, SHAKE_R } from './data';
import { createShells, markGlow, ringAt, shakeAt } from '.';
import { createShellWatch } from './watch';

const SPOT = { x: 10, y: 1, z: 4, hit: 400 };

const landing = (over: Partial<AssaultState> = {}): AssaultState => ({
  round: 1,
  attack: 0,
  t: SPOT.hit - WARN_TICKS,
  bunkers: [{ held: 0, fallen: false, gunner: NOBODY, heat: 0, hot: false }],
  lanes: [],
  locked: true,
  summit: 0,
  first: NONE,
  firstFell: 0,
  shell: SPOT,
  ...over,
});

describe('the shells as the snapshots tell them', () => {
  it('announces a shell once, bursts it at its hit, and keeps its crater for the round', () => {
    const w = createShellWatch();
    expect(w.see(landing(), 0)).toEqual({ come: SPOT });
    expect(w.see(landing({ t: SPOT.hit - 10 }), 1400)).toEqual({});
    expect(w.coming(750)![1]).toBeCloseTo(0.5, 5);
    const next = { ...SPOT, x: 20, hit: SPOT.hit + 200 };
    expect(w.see(landing({ t: SPOT.hit, shell: undefined }), 1500)).toEqual({ burst: SPOT });
    expect(w.craters()).toEqual([SPOT]);
    expect(w.coming(1500)).toBeUndefined();
    expect(w.see(landing({ t: next.hit - 30, shell: next }), 4000)).toEqual({ come: next });
    // Seen late: its warning is half gone.
    expect(w.coming(4000)![1]).toBeCloseTo(1 - 30 / WARN_TICKS, 5);
    // A snapshot skipped past its hit, the next shell already on the wire: it burst all the same.
    const third = { ...next, hit: next.hit + 200 };
    expect(w.see(landing({ t: third.hit - 50, shell: third }), 8000)).toEqual({
      burst: next,
      come: third,
    });
    expect(w.craters()).toEqual([SPOT, next]);
    // A new round: no crater, no shell.
    expect(w.see(landing({ round: 2, t: 10, shell: undefined }), 9000)).toEqual({});
    expect(w.craters()).toEqual([]);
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
      { play: (id, at, db) => played.push([id, at, db]), bank: id => banked.push(id) },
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
    expect(played).toEqual([[SOUND.SHELL_WHISTLE, [SPOT.x, SPOT.y, SPOT.z], undefined]]);
    shells.frame(landing({ t: SPOT.hit, shell: undefined }), me(3), 1500);
    expect(booms).toHaveLength(1);
    expect(puffs).toHaveLength(SAND.puffs);
    expect(quakes).toEqual([shakeAt(3)]);
    expect(played.slice(1).map(([id]) => id)).toEqual([SOUND.SHELL_BLAST, SOUND.SHELL_RING]);
    expect(played[2]).toEqual([SOUND.SHELL_RING, undefined, ringAt(3)]);
  });

  it('shakes less with the distance and rings only under SHELL_R', () => {
    expect([0, SHAKE_R / 2, SHAKE_R, 2 * SHAKE_R].map(shakeAt)).toEqual([1, 0.5, 0, 0]);
    expect(ringAt(0)).toBe(0);
    expect(ringAt(SHELL_R - 0.01)!).toBeLessThan(ringAt(2)!);
    expect(ringAt(SHELL_R)).toBeUndefined();
    const { shells, played, quakes } = setup();
    shells.frame(landing(), me(9), 0);
    shells.frame(landing({ t: SPOT.hit, shell: undefined }), me(9), 1500);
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
    shells.frame(landing({ t: SPOT.hit, shell: undefined }), me(3), 1500);
    const crater: number[] = [];
    shells.draw(crater, [0, 2, 0], 1600);
    expect(crater.length).toBeGreaterThan(0);
    expect(crater.some((_, i) => i % STRIDE === 8 && crater[i] === -2)).toBe(false);
  });
});
