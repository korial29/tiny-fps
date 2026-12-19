import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { RANK_MAX } from '../../shared/rank/data';
import type { PlayerState } from '../../shared/types';
import { armourRank } from '../armor/rank/pieces';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import type { Runner } from './types';

/** The pieces a standing runner of `role` wearing the armour of `rank` puts in the store at `lod`. */
const piecesOf = (role: number, rank: number, lod: number) => {
  const id = 7;
  const book = new Map<number, Runner>();
  const p: PlayerState = { ...STILL, id, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true };
  animate(
    book,
    [p],
    1 / 60,
    undefined,
    undefined,
    [],
    new Map([[id, 0]]),
    new Map([[id, { role, rank }]]),
  );
  const gpu: Pieces = [];
  soldier(new Verts(), book.get(id)!, [0.2, 0.4, 0.9], lod, false, true, gpu);
  return gpu;
};

// The user, 2026-12-19: a champion's armour pieces alone in gold, his body in its team's look;
// he wears all of them whatever his rank.
describe("a champion's gilt pieces", () => {
  it('are his whole armour set, whatever his rank', () => {
    expect(armourRank(1, true)).toBe(RANK_MAX);
    expect(armourRank(3, false)).toBe(3);
  });

  for (const role of [ROLE.MARINE, ROLE.NINJA]) {
    it(`are the armour's alone on the ${role ? 'ninja' : 'marine'}, at each level`, () => {
      for (const lod of [0, 1, 3]) {
        const all = piecesOf(role, RANK_MAX, lod);
        const gilt = all.filter(d => d.g);
        // The plates (the shader's armour, Sm 2), the pads and the helmet are gilt...
        expect(gilt.some(d => d.f?.kind === 2)).toBe(true);
        expect(gilt.length).toBeGreaterThan(1);
        // ...and his skin (Sm 1) never is.
        expect(all.some(d => d.f?.kind === 1 && !d.g)).toBe(true);
        expect(gilt.every(d => d.w)).toBe(true);
      }
    });
  }

  it('are none on a rank-1 marine, who wears no armour', () => {
    expect(piecesOf(ROLE.MARINE, 1, 1).filter(d => d.g)).toEqual([]);
  });
});
