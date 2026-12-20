import { afterEach, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MAPS } from '../../shared/maps';
import { STILL, spawn } from '../../shared/physics';
import { build } from '../../shared/world';
import type { PlayerState } from '../../shared/types';
import { setBoss } from '../survival/look';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { STRIDE } from '../mesh';
import { JOINT as J } from '../rig';
import { LODS, PIECES, pieceOf, warmDictator } from './draw';
import { throne } from './throne';
import { setPhase } from './state';
import { PHASE } from '../../shared/boss/data';

/** Runner 1 drawn close after `frames` steps: his vertices and his pelvis's height. */
const drawn = (boss: boolean, phase: number, frames = 1) => {
  setBoss(boss ? 1 : undefined);
  setPhase(phase);
  const world = build(MAPS.highline);
  const p: PlayerState = { ...STILL, ...spawn(0, world, 0, 0), id: 1 };
  const book = new Map<number, Runner>();
  for (let f = 0; f < frames; f++) {
    animate(
      book,
      [p],
      1 / 60,
      world,
      undefined,
      [],
      new Map([[1, 0]]),
      new Map([[1, { role: ROLE.MARINE }]]),
    );
  }
  const out: number[] = [];
  soldier(out, book.get(1)!, [0.23, 0.42, 0.89], 3, false, false);
  return { verts: out.length / STRIDE, pelvis: book.get(1)!.s!.pos[J.PELVIS]![1] - p.y };
};

afterEach(() => {
  setBoss(undefined);
  setPhase(0);
});

describe('the Dictator', () => {
  it('wears his robes as the boss alone, and sits on his throne in phase 1 alone', () => {
    const plain = drawn(false, PHASE.THRONE).verts;
    const robed = drawn(true, PHASE.SABER).verts;
    const throned = drawn(true, PHASE.THRONE).verts;
    expect(robed).toBeGreaterThan(plain);
    expect(throned - robed).toBe(pieceOf('throne', 3, throne).length / STRIDE);
  });

  it('sits in phase 1, his pelvis down to the seat, and stands in the others', () => {
    expect(drawn(true, PHASE.THRONE, 30).pelvis).toBeLessThan(0.7);
    expect(drawn(true, PHASE.SABER, 30).pelvis).toBeGreaterThan(0.85);
  });

  it('warms every piece at every level', () => {
    LODS.forEach(warmDictator);
    for (const lod of LODS) {
      for (const [key, , make] of PIECES) {
        expect(pieceOf(key, lod, make).length).toBeGreaterThan(0);
      }
    }
  });
});
