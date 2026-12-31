// The scenes played once ahead, a moment at a time, while the match loads: what they are the first to draw (the marine's body in
// each of its levels, the crawler clinging, the zombie of his looks, the dropped weapon) is built then and kept.
import { CAVES_PLACES } from '../../../shared/caves/places';
import { TEX } from '../../../shared/types';
import { build } from '../../../shared/world';
import type { WorldDef } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { scratch } from '../../verts';
import { LEAD } from './blast.data';
import { T } from './latched.data';
import { castOf } from '.';

/** The moments of each scene, seconds, and where it is seen from. */
const MOMENTS: Record<string, { at: readonly number[]; eye: Vec3 }> = {
  latched: {
    at: [0.5, 1, 2, T.leap + 0.1, T.grab + 0.4, T.latch + 0.2, T.dead + 0.1, T.rise + 1],
    eye: [8.4, 4.7, 25.4],
  },
  // Its ship is built on its own, behind the loading bar (ship/stand.ts readyShip()).
  leave: { at: [], eye: [0, 0, 0] },
  // From its own cameras, near and far.
  threat: { at: [-LEAD, 0.1, 1, 2.2, 3.2, 3.6, 5, 7.9].map(t => t + LEAD), eye: [76, 36.6, 53] },
  // The chief alone, whose body `threat` has built.
  escape: { at: [], eye: [0, 0, 0] },
  ceiling: { at: [0.1, 1.5, 3], eye: [8.7, 17.1, -47.5] },
};

/** The steps that play them, on a floor of `def`'s alone. */
export const warmScenes = (def: WorldDef): (() => void)[] => {
  const floor = { min: [-30, -1, -60], max: [30, 0, 60], top: TEX.ROCK, side: TEX.ROCK } as const;
  const world = build({
    ...def,
    brushes: [{ ...floor, min: [...floor.min], max: [...floor.max] }],
  });
  return CAVES_PLACES.scenes.flatMap(scene => {
    const { at, eye } = MOMENTS[scene.kind];
    const act = castOf(scene, world);
    return at.map(
      // Into a Verts, as a frame draws: after a plain array, the browser ran the hands' copy 17 times slower for the whole
      // match (body/glove.ts hand(), 17 ms a second of play became 282; monkey, seed 1, 2026-12-29).
      t => () =>
        scratch(v => act.draw({ v, pieces: [], eye: act.view?.(t).at ?? eye, t, dt: 1 / 60 })),
    );
  });
};
