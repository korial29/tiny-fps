import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { add, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { inv } from '../body/constants';
import { KIND } from '../face/features';
import { JOINT as J, rest, solve, turn } from '../rig';
import { body, Q, skin } from '../skin/pose';
import { createGlory } from './glory';
import { axesOf, palmAt } from './grip';
import { force } from './moves';
import { TWIST } from './twist/twist';

type Solved = ReturnType<typeof solve>;
const MM = 1e-3;
const FULL = body(3);
const PALETTE = Array.from({ length: 64 }, () => [1, 1, 1]);
const HEAD = Array.from(FULL.w, (_, i) => i).filter(i => FULL.g[i] === KIND.HEAD);
/** The head's skin in the head joint's own frame, as the pose `s` leaves it: place and normal. */
const face = (s: Solved): [Vec3, Vec3][] => {
  skin([] as never, FULL, s, PALETTE);
  const own = inv(s.rot[J.HEAD]);
  return HEAD.map(i => [
    turn(own, sub([Q[6 * i], Q[6 * i + 1], Q[6 * i + 2]], s.pos[J.HEAD])),
    turn(own, [Q[6 * i + 3], Q[6 * i + 4], Q[6 * i + 5]]),
  ]);
};

/** Both bodies in the killer's eyes at each tick of the twist, solved. */
const film = () => {
  const out: { mine: Solved; his: Solved }[] = [];
  const g = createGlory();
  const player = (o: Partial<PlayerState>) =>
    ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hits: 0, wield: false, ...o }) as PlayerState;
  for (let e = 0; e <= 104; e++) {
    const lock = Math.max(EXEC.TICKS - 2 * Math.floor(e / 2), 0);
    const on = lock > 0;
    const me = player({ id: 1, z: 0.85, lock, foe: 2, exec: on ? EXEC.KILLER : 0 });
    const foe = player({ id: 2, lock, foe: 1, exec: on ? EXEC.VICTIM : 0, down: on ? 0 : 300 });
    g.frame(me, [foe], 1 / 60);
    const his = solve(g.pins()[0][1]!(rest([0, 0, 0], Math.PI)));
    const laid = g.laid();
    const own = rest([me.x, me.y, me.z]);
    out.push({ mine: solve(laid ? laid.pose(own) : own), his });
  }
  return out;
};

describe('the twist’s hold on the head', () => {
  beforeEach(() => force(TWIST.name));
  afterEach(() => force());

  it('leaves the face its shape once it is turned round', () => {
    // The jaw and the nape are skinned partly to the neck: a head turned 70 degrees on it pulled the chin 8 cm off its place.
    const still = face(solve(rest()));
    const seen = film();
    for (let e = 86; e <= 103; e++) {
      const now = face(seen[e].his);
      // The face from the chin up, not the throat under it.
      const off = still.map(([p], i) =>
        p[1] > -0.03 && p[2] < -0.03 ? Math.hypot(...sub(now[i][0], p)) : 0,
      );
      expect(Math.max(...off), `at ${e}`).toBeLessThan(MOVED);
    }
  });

  it('lays open palms flat on it, on the same spot before the snap and after', () => {
    const skull = face(solve(rest()));
    const seen = film();
    for (const [from, to] of [
      [53, 80],
      [91, 100],
    ]) {
      for (const limb of [J.ARM_L, J.ARM_R]) {
        let first: Vec3 | undefined;
        for (let e = from; e <= to; e++) {
          const { mine, his } = seen[e];
          const own = inv(his.rot[J.HEAD]);
          const q = mine.rot[limb + 2];
          const palm = turn(own, sub(palmAt(limb, mine.pos[limb + 2], q), his.pos[J.HEAD]));
          const back = turn(own, axesOf(limb, q)[1]);
          const near = skull.reduce((a, b) =>
            Math.hypot(...sub(a[0], palm)) < Math.hypot(...sub(b[0], palm)) ? a : b,
          );
          // The lie of the skin under the whole palm, not of its one nearest vertex.
          const under = skull
            .filter(([p]) => Math.hypot(...sub(p, palm)) < 30 * MM)
            .reduce((n, [, v]) => add(n, v), [0, 0, 0] as Vec3);
          const at = `limb ${limb} at ${e}`;
          expect(Math.hypot(...sub(near[0], palm)), `palm of ${at}`).toBeLessThan(15 * MM);
          expect(dot(unit(under), back), `lie of ${at}`).toBeGreaterThan(
            Math.cos((25 * Math.PI) / 180),
          );
          first ??= palm;
          expect(Math.hypot(...sub(palm, first)), `slide of ${at}`).toBeLessThan(10 * MM);
        }
      }
    }
  });

  it('always has a palm on it that drives it, from the clasp through the snap to the stare', () => {
    const skull = face(solve(rest()));
    const seen = film();
    const last = new Map<number, Vec3>();
    const handovers: number[] = [];
    for (let e = 46; e <= 100; e++) {
      const { mine, his } = seen[e];
      const own = inv(his.rot[J.HEAD]);
      const slides: number[] = [];
      let on = 0;
      for (const limb of [J.ARM_L, J.ARM_R]) {
        const q = mine.rot[limb + 2];
        const palm = turn(own, sub(palmAt(limb, mine.pos[limb + 2], q), his.pos[J.HEAD]));
        const was = last.get(limb);
        last.delete(limb);
        if (Math.min(...skull.map(([p]) => Math.hypot(...sub(p, palm)))) < 20 * MM) {
          on++;
          last.set(limb, palm);
          if (was) {
            slides.push(Math.hypot(...sub(palm, was)));
          }
        }
      }
      expect(on, `palms on him at ${e}`).toBeGreaterThan(0);
      // The tick one hand takes over from the other has no slide to measure.
      if (!slides.length) {
        handovers.push(e);
      } else {
        expect(Math.min(...slides), `slide at ${e}`).toBeLessThan(10 * MM);
      }
    }
    expect(handovers).toEqual([46, 85]);
  });
});

/** How far a point of the face may be off its place on the skull, metres. */
const MOVED = 5 * MM;
