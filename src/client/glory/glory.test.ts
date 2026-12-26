import { describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { anatomy } from '../pose/report/limits';
import { HUMAN } from '../pose/report/data';
import { analyse } from '../pose/report/motion/analyse';
import { signals } from '../pose/report/motion/signals';
import { rest, solve } from '../rig';
import { KILL, LED } from './data';
import { createGlory } from './glory';
import { MOVES, pick } from './moves';

const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hits: 0, wield: false, ...o }) as PlayerState;

/** Plays a whole kill at 60 fps, the lock as the snapshots bring it (every second tick), `see` told each frame. */
const play = (
  see: (g: ReturnType<typeof createGlory>, e: number, me: PlayerState) => void,
  hits = 0,
  until = LED.LIES,
) => {
  const g = createGlory();
  for (let e = 0; e <= until; e++) {
    const lock = Math.max(EXEC.TICKS - 2 * Math.floor(e / 2), 0);
    const on = lock > 0;
    const me = player({ id: 1, z: 0.85, hits, lock, foe: 2, exec: on ? EXEC.KILLER : 0 });
    const foe = player({ id: 2, lock, foe: 1, exec: on ? EXEC.VICTIM : 0, down: on ? 0 : 300 });
    g.frame(me, [foe], 1 / 60);
    see(g, e, me);
  }
  return g;
};
const own = { at: [0, 1.6, 0.85] as Vec3, yaw: 0.4, pitch: 0.1, roll: 0, fov: 0 };
const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

/** Both bodies, solved, over the ticks each is wholly the move's. */
const bodies = (hits = 0) => {
  const [mine, his]: ReturnType<typeof solve>[][] = [[], []];
  play((g, _, me) => {
    const pose = g.pins()[0]?.[1];
    his.push(solve(pose!(rest([0, 0, 0], Math.PI))));
    const laid = g.laid();
    mine.push(solve(laid ? laid.pose(rest([me.x, me.y, me.z])) : rest([me.x, me.y, me.z])));
  }, hits);
  return { mine, his };
};

describe.each(MOVES)('the glory kill $name in its killer’s eyes', move => {
  const force = MOVES.indexOf(move);
  /** Hits that seed this move. */
  const hits = Array.from({ length: 64 }, (_, i) => i).find(
    i => pick((0.382 + 2 * 0.271 + i * 0.618) % 1, null) === MOVES[force],
  )!;

  it('leaves his own look and comes back to it with no jump', () => {
    let last: { at: Vec3; yaw: number; pitch: number } = own;
    let still = true;
    play((g, e) => {
      const v = g.view(own);
      // Nothing moves faster than a blow throws it: no cut anywhere.
      expect(dist(v.at, last.at), `eye at ${e}`).toBeLessThan(0.09);
      expect(Math.abs(v.yaw - last.yaw), `yaw at ${e}`).toBeLessThan(0.16);
      expect(Math.abs(v.pitch - last.pitch), `pitch at ${e}`).toBeLessThan(0.16);
      still &&= !g.led || e < LED.OUT[1] + 4;
      last = v;
    }, hits);
    expect(still).toBe(true);
    expect(last).toEqual(own);
  });

  it('keeps every joint in a man’s range', () => {
    const { mine, his } = bodies(hits);
    /** Each joint's worst: the ticks it is out on, and how far. */
    const out: Record<string, string> = {};
    const worst: Record<string, number> = {};
    const told = (who: string, s: (typeof mine)[0], e: number) => {
      for (const o of anatomy(s, HUMAN)) {
        const k = `${who} ${o.joint} ${o.dof}`;
        if (o.over > (worst[k] ?? 0)) {
          worst[k] = o.over;
          out[k] = `${o.value.toFixed(0)} at ${e}, ${o.over.toFixed(0)} over`;
        }
      }
    };
    mine.forEach((s, e) => e >= LED.IN[1] && e <= LED.OUT[0] && told('killer', s, e));
    // His head is gone after the kill, his neck with it.
    his.forEach((s, e) => e >= LED.FOE[1] && told('foe', s, e));
    expect(out).toEqual({});
  });

  it('moves every joint, none as one with the next', () => {
    const { mine, his } = bodies(hits);
    for (const [who, frames] of [
      ['killer', mine.slice(LED.IN[1], LED.OUT[0])],
      ['foe', his.slice(LED.FOE[1], KILL)],
    ] as const) {
      const { curves, ranges } = signals(frames);
      // One blow after another, not a gait: a swing there and back is no loop (as pose/report/machine.ts).
      const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
      expect(bad.map(v => `${who} ${v.joint} ${v.flags.join()} ${v.with.join()}`)).toEqual([]);
    }
  });

  it('meets him with every blow', () => {
    const { mine, his } = bodies(hits);
    for (const t of move.touches) {
      for (const [e, [w]] of t.on) {
        if (w === 1) {
          const reach = dist(mine[e].pos[t.limb + 2], his[e].pos[t.joint]);
          expect(reach, `limb ${t.limb} at ${e}`).toBeLessThan(Math.hypot(...t.off) + 0.05);
        }
      }
    }
  });
});

describe('whose kill it is', () => {
  const locked = (foe: Partial<PlayerState>, me: Partial<PlayerState> = {}) => {
    const g = createGlory();
    g.frame(
      player({ id: 1, z: 0.85, lock: 60, foe: 2, exec: EXEC.KILLER, ...me }),
      [player({ id: 2, lock: 60, foe: 1, exec: EXEC.VICTIM, ...foe })],
      1 / 60,
    );
    return g;
  };
  it('is the fists’ over a man alone: the katana’s and a boss’s stay seen from outside', () => {
    expect(locked({}).mine(2)).toBe(true);
    expect(locked({}, { wield: true }).mine(2)).toBe(false);
    expect(locked({}, { exec: 0 }).mine(2)).toBe(false);
    expect(locked({ giant: true }).mine(2)).toBe(false);
  });

  it('gives the foe his own body back once he is up again', () => {
    const g = play(() => {});
    expect(g.pins()).toHaveLength(1);
    expect(g.mine(2)).toBe(true);
    g.frame(player({ id: 1 }), [player({ id: 2 })], 1 / 60);
    expect(g.pins()).toEqual([[2]]);
    expect(g.pins()).toEqual([]);
    expect(g.mine(2)).toBe(false);
  });
});
