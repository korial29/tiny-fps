// Test helper: the insurgent city as it is drawn near the eye (client/revolt/revolt.ts), piece list by piece list.
import { car } from '../src/client/revolt/cars/car';
import { bevel } from '../src/client/highline/bevel';
import { plain } from '../src/client/revolt/drawn';
import { siteOf } from '../src/client/revolt/kit';
import { ground } from '../src/client/revolt/street/ground';
import { west } from '../src/client/revolt/street/west';
import { LEADER, TOWERS } from '../src/client/revolt/towers/data';
import { tower } from '../src/client/revolt/towers/tower';
import { palette } from '../src/client/render/level';
import { CARS } from '../src/shared/revolt/cars';
import { REVOLT } from '../src/shared/revolt/level';
import { build } from '../src/shared/world';

/** Lists of triangles, STRIDE numbers a vertex; `faction` is whose statue lies there. */
export interface Piece {
  /** Who drew it: the line of street/west.ts that asked for the list. */
  by: string;
  v: number[];
}
export const scene = (faction = 0): Piece[] => {
  const world = build(REVOLT);
  const pal = palette(world);
  const all: Piece[] = [
    {
      by: 'plain',
      v: bevel({ ...world, def: { ...world.def, brushes: plain(REVOLT.brushes) } }, pal),
    },
  ];
  const list = (by: string) => {
    const v: number[] = [];
    all.push({ by, v });
    return siteOf(v, pal, []);
  };
  const near = () => list(/west\.ts:\d+/.exec(new Error().stack!)?.[0] ?? '');
  const lost = () => siteOf([], pal, [], true);
  ground(list('ground'));
  TOWERS.forEach((t, i) => tower(list(`tower ${i}`), t, i * 31 + 7));
  tower(list('leader'), LEADER, 999, 8);
  const places = { land: list('land'), bare: near, near, far: lost, cast: lost };
  const steps = west(places, faction);
  while (!steps.next().done) {
    // Built a step at a time.
  }
  CARS.forEach((c, i) => car(list(`car ${i}`).out, c, i + 1));
  return all;
};
