// The shots page's fighters standing in the map (Config.squad) and the overhead view's cut-away
// round them (Fly.cut, render/cut/, 2026-12-20). A tree from before the cut-away has none of its
// modules: its picture is the scenery whole, the before.
import { floorAt } from '../src/shared/physics/collision';
import { spawn, STILL } from '../src/shared/physics';
import { KITS, ROLE } from '../src/shared/kit';
import type { PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';
import type { Vec3 } from './shots-types';

/** The first fighter's id: past the page's own runners (shots/state.ts id to id + 3). */
export const SQUAD = 40;
/** Each side's colour, red's first, as the page's runner and foe have them. */
export const SQUAD_COLORS = ['#e23b3b', '#3b6be2'];

export type SquadSpot = [number, number, number, number, number, number?, number?];
/**
 * The fighters, marines with their guns out, each [x, y, z, team, yaw in degrees]: on the highest
 * floor under (x, z) at most `y` high (the ground or a brush's top).
 */
export const squadOf = (world: World, at: SquadSpot[] = []) =>
  at.map(
    ([x, y, z, team, deg, role = ROLE.MARINE, speed = 0], i) =>
      ({
        ...STILL,
        ...spawn(SQUAD + i, world, team, 0, KITS[role]),
        id: SQUAD + i,
        role,
        x,
        y: floorAt(world, x, z, y),
        z,
        yaw: (deg * Math.PI) / 180,
        pitch: -0.1,
        ...{
          vx: -Math.sin((deg * Math.PI) / 180) * speed,
          vy: 0,
          vz: -Math.cos((deg * Math.PI) / 180) * speed,
          ammo: -1,
          wield: true,
          railed: false,
          blade: false,
        },
        ground: true,
      }) as PlayerState & { role: number },
  );

type Cuts = {
  createCut: () => { at: Float32Array; n: number };
  cutRound: (
    cut: { at: Float32Array; n: number },
    runners: readonly PlayerState[],
    me: PlayerState | undefined,
    look: readonly number[],
    r: number,
  ) => { at: Float32Array; n: number };
};
const [cuts] = Object.values(
  import.meta.glob<Cuts>('../src/client/render/cut/spots.ts', { eager: true }),
);
const [view] = Object.values(
  import.meta.glob<{ overhead: { cut?: unknown } }>('../src/client/render/overhead.ts', {
    eager: true,
  }),
);
const spots = cuts?.createCut();

/** Before each frame: the cut-away round `squad`, `r` metres, looking at `look`; none when `r` is absent. */
export const cutFor = (squad: readonly PlayerState[], look: Vec3, r?: number) => {
  if (view && cuts && spots) {
    view.overhead.cut =
      r === undefined ? undefined : cuts.cutRound(spots, squad, undefined, look, r);
  }
};
