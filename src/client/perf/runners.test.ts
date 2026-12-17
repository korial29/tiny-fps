import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { Choice, PlayerState } from '../../shared/types';
import { STRIDE } from '../mesh';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { LODS, RANKED, RUNNERS } from './vertices.data';

// A guard on the vertices soldier() draws for each role at each level of detail, with no GPU. To
// update a number on purpose, see vertices.data.ts.
const DT = 1 / 60;

/** A runner of `role` standing still after 60 frames. */
const runner = (role: number, rank?: number): Runner => {
  const book = new Map<number, Runner>();
  const p: PlayerState = {
    id: 1,
    x: 5,
    y: 1,
    z: -3,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    ...STILL,
  };
  const look: Choice = { role, tone: 0, hair: 0, body: 0, ...(rank && { rank }) };
  for (let i = 0; i < 60; i++) {
    animate(book, [p], DT, undefined, undefined, undefined, undefined, new Map([[1, look]]));
  }
  return book.get(1)!;
};

describe('runner vertices', () => {
  it('pins a count for every role', () => {
    expect(Object.keys(RUNNERS).sort()).toEqual(Object.keys(ROLE).sort());
  });

  it.each(Object.entries(ROLE))('%s keeps its vertex counts at every level', (name, role) => {
    const r = runner(role);
    for (const lod of LODS) {
      const out: number[] = [];
      soldier(out, r, [0.1, 0.8, 0.2], lod, true, true);
      const got = out.length / STRIDE;
      const want = RUNNERS[name][lod];
      expect(
        got,
        `${name} at level ${lod}: the runner's vertices changed, ${want} -> ${got}; edit src/client/perf/vertices.data.ts only if this is intended`,
      ).toBe(want);
    }
  });

  it.each(
    Object.entries(RANKED).flatMap(([name, ranks]) => Object.keys(ranks).map(rank => [name, rank])),
  )('the ranked %s keeps his counts at rank %s', (name, rank) => {
    const r = runner(ROLE[name as keyof typeof ROLE], +rank);
    for (const lod of LODS) {
      const out: number[] = [];
      soldier(out, r, [0.1, 0.8, 0.2], lod, false, true);
      expect(out.length / STRIDE, `${name} rank ${rank} at level ${lod}`).toBe(
        RANKED[name][+rank][lod],
      );
    }
  });
});
