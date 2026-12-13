import { afterEach, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { HIGHLINE } from '../../shared/map';
import { STILL } from '../../shared/physics';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import type { Draw } from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { setKin } from '../survival/crawler/kin';
import { createHorde } from '../survival/horde';
import { Verts } from '../verts';
import { CRAWLER, LODS, ZOMBIES } from './vertices.data';

// A guard on the vertices of survival's crawlers and zombies at each level of detail, as the horde
// draws them, with no GPU. To update a number on purpose, see vertices.data.ts.
const ME: PlayerState = {
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
};
/** A distance of the eye at which each level is drawn (render/constants.ts). */
const AWAY: Record<number, number> = { 0: 20, 1: 6, 2: 2, 3: 2 };
const world = build({ ...HIGHLINE, brushes: [] });
const hint = 'edit src/client/perf/vertices.data.ts only if this is intended';

afterEach(() => setKin([]));

describe('creature vertices', () => {
  it.each(Object.keys(CRAWLER).map(Number))('a crawler keeps its count at level %i', lod => {
    setKin([{ id: 1, kind: KIND.CRAWLER }]);
    const horde = createHorde(world);
    const v = new Verts();
    horde.begin([ME], undefined, [0, 1.6, AWAY[lod]]);
    expect(horde.takes(v, ME)).toBe(true);
    const got = v.length / STRIDE;
    expect(got, `crawler at level ${lod}: ${CRAWLER[lod]} -> ${got}; ${hint}`).toBe(CRAWLER[lod]);
  });

  it('pins every class a zombie wears', () => {
    const worn = Object.keys(ROLE).filter(r => r !== 'XENO');
    expect(Object.keys(ZOMBIES).sort()).toEqual(worn.sort());
  });

  it.each(Object.keys(ZOMBIES))('a zombie %s keeps its counts at every level', name => {
    setKin([{ id: 1, kind: KIND.ZOMBIE }]);
    const look = { role: ROLE[name as keyof typeof ROLE], tone: 0, hair: 0, body: 0 };
    const book = new Map<number, Runner>();
    for (let i = 0; i < 60; i++) {
      animate(book, [ME], 1 / 60, undefined, undefined, undefined, undefined, new Map([[1, look]]));
    }
    const r = book.get(1)!;
    for (const lod of LODS) {
      const horde = createHorde(world);
      const v = new Verts();
      horde.begin([ME], undefined, [0, 1.6, AWAY[lod]]);
      const s = soldier(v, r, [0.1, 0.8, 0.2], lod, true, true);
      const pieces: Draw[] = [];
      horde.wears(ME, s, r, pieces);
      // Its rider is a piece kept on the GPU (survival/crawler/rider.ts).
      const got = v.length / STRIDE + pieces.reduce((n, d) => n + d.m.count, 0);
      const want = ZOMBIES[name][lod];
      expect.soft(got, `zombie ${name} at level ${lod}: ${want} -> ${got}; ${hint}`).toBe(want);
    }
  });
});
