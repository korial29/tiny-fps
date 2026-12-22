import { describe, expect, it, vi } from 'vitest';
import { EYE, SWIM_DEPTH, TICK_HZ } from '../../../shared/constants/core';
import { DASH_COOLDOWN } from '../../../shared/constants/movement';
import { STILL } from '../../../shared/physics';
import { MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type * as Claws from '../../body/claws';
import { createBody } from '../../body/create';
import { STRIDE } from '../../mesh';
import { JOINT as J } from '../../rig';
import { GESTURE_CELL } from './data';
import { gestureOf } from './guard';

/** The own hands' vertices as last drawn, left then right (body/claws.ts). */
let drawn: number[] = [];
vi.mock('../../body/claws', async importOriginal => {
  const m = await importOriginal<typeof Claws>();
  return {
    ...m,
    ownClaws: (...a: Parameters<typeof Claws.ownClaws>) => {
      const from = a[0].length;
      m.ownClaws(...a);
      drawn = a[0].slice(from, a[0].length);
    },
  };
});

const DT = 1 / TICK_HZ;
type Move = (k: number) => Partial<PlayerState>;
/** Each move from its first tick `k`, as the host has it. */
const MOVES: Record<string, Move> = {
  dash: k => ({ ground: false, vz: -16, dash: Math.max(DASH_COOLDOWN - k, 0) }),
  jump: k => ({ ground: false, vy: 7 - 20 * k * DT, y: 7 * k * DT - 10 * (k * DT) ** 2 }),
  'wall-run': () => ({ mode: MODE.WALLRUN, ground: false, y: 1.2, vz: -8, wall: SIDE.EAST }),
  swim: () => ({ mode: MODE.SWIM, ground: false, y: -SWIM_DEPTH, vz: -4 }),
};

describe('a move started in the middle of a gesture', () => {
  /** The wrists' and the claws' worst step of a frame, metres in the view, over `move` started at `start` s. */
  const play = (move: Move, start: number) => {
    const body = createBody();
    body.wear(0, undefined, false, true);
    const first = Math.round(start / DT);
    let was: { wrists: number[][]; claws: number[] } | undefined;
    const worst = { wrists: 0, claws: 0 };
    for (let i = 0; i < first + 24; i++) {
      const p: PlayerState = {
        id: 1,
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        yaw: 0,
        pitch: 0,
        ground: true,
        ...STILL,
        ...(i >= first ? move(i - first) : {}),
      };
      body.update(p, DT);
      if (i < first - 2) {
        continue;
      }
      const eye: [number, number, number] = [0, p.y + EYE, 0];
      const s = body.pose(eye, 0, 0)!;
      body.draw([], eye, 0, 0, 0, [1, 0, 0]);
      const rise = (v: number, k: number) => (k == 1 ? v - eye[1] : v);
      const now = {
        wrists: [J.HAND_L, J.HAND_R].map(j => s.pos[j].map(rise)),
        claws: drawn.map((v, k) => (k % STRIDE == 1 ? v - eye[1] : v)),
      };
      if (was) {
        const { wrists, claws } = was;
        now.wrists.forEach((w, h) => {
          const far = Math.hypot(...w.map((v, k) => v - wrists[h][k]));
          worst.wrists = Math.max(worst.wrists, far);
        });
        for (let v = 0; v < claws.length; v += STRIDE) {
          const far = Math.hypot(
            now.claws[v] - claws[v],
            now.claws[v + 1] - claws[v + 1],
            now.claws[v + 2] - claws[v + 2],
          );
          worst.claws = Math.max(worst.claws, far);
        }
      }
      was = now;
    }
    return worst;
  };

  // The step depends on where the breath and the sway stand as the move starts (the swim's wrists,
  // 38 to 44 mm from calm alone): held against the worst of calm starts at both ends of each cell.
  it.each(Object.keys(MOVES))(
    'pops no more than from the calm guard: %s',
    name => {
      const calm = { wrists: 0, claws: 0 };
      const amid = { wrists: 0, claws: 0 };
      const worse = (to: typeof calm, start: number) => {
        const { wrists, claws } = play(MOVES[name], start);
        to.wrists = Math.max(to.wrists, wrists);
        to.claws = Math.max(to.claws, claws);
      };
      const kinds = new Set<number>();
      for (let n = 0; kinds.size < 3; n++) {
        const [, kind, from] = gestureOf(n, [0, 0, 0, 0, 0]);
        if (kinds.has(kind)) {
          continue;
        }
        kinds.add(kind);
        worse(calm, n * GESTURE_CELL + 0.05);
        worse(calm, (n + 1) * GESTURE_CELL - 0.1);
        worse(amid, from + 1);
      }
      expect(calm.claws).toBeGreaterThan(0);
      expect(amid.wrists).toBeLessThan(calm.wrists + 0.005);
      expect(amid.claws).toBeLessThan(calm.claws + 0.015);
    },
    60_000,
  );
});
