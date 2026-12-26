import { beforeAll, describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { anatomy } from '../pose/report/limits';
import { HUMAN } from '../pose/report/data';
import { GLORY, crossed } from '../pose/report/glory';
import { analyse } from '../pose/report/motion/analyse';
import { signals } from '../pose/report/motion/signals';
import { load, replay } from '../pose/report/run';
import type { Solved } from '../pose/report/angles';
import { JOINT as J } from '../rig';
import { KILL, LED, SEEN } from './data';
import { MOVES, pick } from './moves';
import { moveOf, played } from './played';
import type { Played } from './played';

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, hits: 0, wield: false, ...o }) as PlayerState;

/** Both bodies as drawn by a third player's client, a frame a tick from the lock's first. */
const film = (role: string) => {
  const [mine, his]: Solved[][] = [[], []];
  const keep = (s: Solved): Solved => ({
    pos: s.pos.map(v => [...v]) as Vec3[],
    rot: s.rot.map(q => [...q]) as Solved['rot'],
  });
  replay({ role, move: 'glorykill' }, ({ i, s, killer }) => {
    if (i >= GLORY.FROM) {
      mine.push(keep(s));
      his.push(keep(killer!.s));
    }
  });
  return { mine, his };
};

beforeAll(load);

describe.each(['marine', 'ninja', 'hunter'])(
  'the fists’ glory kill of a %s seen from outside',
  role => {
    const all = () => film(role);
    it('puts no limb of the one through the other', () => {
      const { mine, his } = all();
      const bad = mine.flatMap((s, e) =>
        crossed(s, his[e], 0.05).map(([n, d]) => `${n} at ${e}: ${d.toFixed(2)}`),
      );
      expect(bad).toEqual([]);
    });

    it('keeps the planted feet where they are', () => {
      const { mine } = all();
      const { outside, killer } = MOVES[0];
      for (const [track, joint] of [
        [outside.footL ?? killer.footL, J.FOOT_L],
        [outside.footR ?? killer.footR, J.FOOT_R],
      ] as const) {
        track.slice(1).forEach(([to, b], i) => {
          const [from, a] = track[i];
          if (from >= LED.IN[1] && to <= KILL + SEEN.STAY && a.every((v, c) => v === b[c])) {
            for (let e = from + 1; e <= to; e++) {
              expect(dist(mine[e].pos[joint], mine[from].pos[joint]), `at ${e}`).toBeLessThan(0.01);
            }
          }
        });
      }
    });

    it('goes from pose to pose with no jump, into the lock, at the kill and out of it', () => {
      const { mine, his } = all();
      for (const [who, film] of [
        ['killer', mine],
        ['foe', his],
      ] as const) {
        film.slice(1).forEach((s, e) =>
          s.pos.forEach((p, j) => {
            // The boot comes back and the head is struck faster than anything else.
            const most = j === J.HEAD || j >= J.THIGH_L ? 0.33 : 0.25;
            expect(dist(p, film[e].pos[j]), `${who} joint ${j} at ${e + 1}`).toBeLessThan(most);
          }),
        );
      }
    });

    it('keeps the killer’s joints in range and none as one with the next', () => {
      const { mine } = all();
      const out = mine.flatMap((s, e) => anatomy(s, HUMAN).map(o => `${o.joint} ${o.dof} at ${e}`));
      expect(out).toEqual([]);
      const { curves, ranges } = signals(mine.slice(LED.IN[1], KILL + SEEN.STAY));
      const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
      expect(bad.map(v => `${v.joint} ${v.flags.join()}`)).toEqual([]);
    });
  },
);

describe('which kill is a move', () => {
  const by = player({ id: 1, exec: EXEC.KILLER, lock: 80, foe: 2 });
  const foe = player({ id: 2, exec: EXEC.VICTIM, lock: 80, foe: 1 });
  it('is a man’s by the fists alone: a boss keeps his own execution, the katana its own', () => {
    expect(moveOf(by, foe)).toBe(MOVES[0]);
    expect(moveOf({ ...by, wield: true }, foe)).toBeUndefined();
    for (const boss of [{ giant: true }, { dread: true }, { kaze: true }]) {
      expect(moveOf(by, { ...foe, ...boss } as PlayerState)).toBeUndefined();
    }
  });

  it('is picked by the seed alone, the same for both bodies on every client', () => {
    const at = (p: PlayerState) => played(undefined, p, id => (id === 1 ? by : foe), 1 / 60)!;
    expect(at(by).fate).toBe(at(foe).fate);
    expect(at(by).move).toBe(pick(at(foe).fate, null));
    expect(at(by).g).toEqual(at(foe).g);
  });

  /** One of the two through `n` ticks of the lock, then `then`. */
  const run = (mine: PlayerState, then: Partial<PlayerState>, other: Partial<PlayerState> = {}) => {
    const them = (o: Partial<PlayerState>) => (id: number) =>
      id === 1 ? { ...by, ...(mine.id === 2 ? o : {}) } : { ...foe, ...(mine.id === 1 ? o : {}) };
    let k: Played | undefined;
    for (let e = 0; e < 40; e++) {
      const lock = EXEC.TICKS - e;
      k = played(k, { ...mine, lock }, them({ lock }), 1 / 60);
    }
    const seen: (Played | undefined)[] = [];
    for (let e = 0; e < 30; e++) {
      const p = { ...mine, exec: 0, lock: 0, foe: 0, ...then };
      k = played(k, p, them({ exec: 0, lock: 0, ...other }), 1 / 60);
      seen.push(k && { ...k });
    }
    return seen;
  };
  it('fades back into each one’s own body when the lock is let go of midway', () => {
    for (const p of [by, foe]) {
      const seen = run(p, {});
      expect(seen[0]?.cut).toBeCloseTo(1);
      expect(seen[LED.CUT + 1]).toBeUndefined();
    }
  });

  it('lets go of the foe when his killer is put down midway, and of the killer', () => {
    expect(run(by, { down: 300 })[0]?.cut).toBeDefined();
    expect(run(foe, {}, { down: 300 })[0]?.cut).toBeDefined();
  });
});
