import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { ID, ORIGIN, filled, mesh } from '../render/store';
import { kit } from '../classes/kit';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import { warmXenoHands } from './hands';
import type { Runner } from './types';

// 2026-12-17: a dying xenomorph's hands going limp were built on the frames of its death, two pieces
// a frame (some 2 ms close up), and one of them grew the store, which was then sent whole (44 ms).
describe('the xenomorph’s hands at the warm-up', () => {
  it('leave nothing to build in its death, near or close, at an uneven time step', () => {
    // Its other pieces, as the warm-up makes them (render/shots.ts warmSteps()).
    [0, 1, 3].forEach(lod =>
      kit.xeno.partsOf(lod).forEach(({ key, make }) => mesh(key, o => make(o, ORIGIN, ID))),
    );
    warmXenoHands(true);
    warmXenoHands(false);
    let before = filled;
    const book = new Map<number, Runner>();
    const looks = new Map([[1, { role: ROLE.XENO }]]);
    const me = { ...STILL, id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true };
    const late: string[] = [];
    let t = 0;
    for (let n = 0; t < 2.5; n++) {
      const dt = (1 / 60) * (0.7 + ((n * 7) % 11) / 18);
      t += dt;
      // Alive and running for half a second, then put down.
      const p: PlayerState =
        t < 0.5
          ? { ...me, vx: 4, hp: 100 }
          : { ...me, hp: 0, down: Math.max(1, Math.round((3 - t) * 60)) };
      animate(book, [p], dt, undefined, undefined, [], undefined, looks);
      for (const lod of [1, 3]) {
        const pieces: Pieces = [];
        soldier(new Verts(), book.get(1)!, [1, 1, 1], lod, false, false, pieces);
      }
      // Its first frame makes what the warm-up's other steps would have (its tail's pieces).
      if (!n) {
        before = filled;
      } else if (filled !== before) {
        late.push(`${t.toFixed(2)} s: ${filled - before} floats`);
        before = filled;
      }
    }
    expect(late).toEqual([]);
  });
});
