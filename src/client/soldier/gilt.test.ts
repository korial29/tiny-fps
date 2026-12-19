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

/** A standing runner of `role` wearing the armour of `rank`, drawn at `lod`: his pieces and the runner. */
const drawn = (role: number, rank: number, lod: number) => {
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
  const out = new Verts();
  soldier(out, book.get(id)!, [0.2, 0.4, 0.9], lod, false, true, gpu);
  return { gpu, runner: book.get(id)!, floats: out.length };
};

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

  // The Hunter's plates, bracers and mask are pieces of their own on his joints (hunterRig()),
  // and near, where they bend, bands drawn in the stream whose floats his runner keeps.
  it("are the Hunter's armour alone, as pieces and as bands", () => {
    for (const lod of [0, 1]) {
      const { gpu, runner, floats } = drawn(ROLE.HUNTER, RANK_MAX, lod);
      expect(gpu.filter(d => d.g).length).toBeGreaterThan(4);
      expect(gpu.filter(d => !d.g).length).toBeGreaterThan(4);
      const runs = runner.gilt ?? [];
      expect(runs.length > 0).toBe(lod > 0);
      for (let i = 0; i < runs.length; i += 2) {
        expect(runs[i]).toBeLessThan(runs[i + 1]);
        expect(runs[i + 1]).toBeLessThanOrEqual(i + 2 < runs.length ? runs[i + 2] : floats);
      }
    }
  });

  it('are none on a rank-1 marine, who wears no armour', () => {
    expect(piecesOf(ROLE.MARINE, 1, 1).filter(d => d.g)).toEqual([]);
  });
});
