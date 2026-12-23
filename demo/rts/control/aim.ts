// What the cursor is over in the tactics view (from control.ts, 2026-12-23): a fighter's marker, a
// vehicle, or the ground, and what a right click would do there. The vehicles are picked on their
// body or their marker (the user, 2026-12-22).
import { floorNear } from '../../../src/shared/tactics/formation';
import { PLANE } from '../../../src/shared/tactics/vehicles/data';
import type { TacticsVehicle } from '../../../src/shared/protocol/vehicles';
import type { Squad } from '../../../src/shared/tactics/squads';
import type { Vec3 } from '../../../src/shared/nav';
import type { World } from '../../../src/shared/world';
import { PICK_PX } from '../data';
import { hitAt } from '../hits';
import type { Side } from '../link/types';
import { headOf, projector } from '../marks';
import type { View } from '../marks';
import { groundHit, rayOf } from '../pick';
import { markOf } from '../vehicles/marks';
import { spotOf } from '../vehicles/spot';

/** CSS pixels round a vehicle's body or marker a click picks it within: a jeep's, a plane's. */
export const [JEEP_PX, PLANE_PX] = [26, 34];

export type AimTactics = Pick<Side, 'squads' | 'team' | 'alive' | 'sees' | 'vehicles'>;

/** What the cursor is over (aim()): `at` where one of ours stands, `id` whom an attack goes for. */
export type Aim =
  | { kind: 'arrow' }
  | { kind: 'move'; at: Vec3 }
  | { kind: 'attack'; id: number }
  | { kind: 'select'; at: Vec3 };

/** Under the cursor: a vehicle up, or a fighter of a squad. */
export type Under = { ride: TacticsVehicle } | { id: number; squad: Squad } | undefined;

export const createAim = (o: {
  world: World;
  tactics: AimTactics;
  view: () => View | undefined;
  /** Whether squads or vehicles are under orders. */
  any: () => boolean;
}) => {
  const { tactics } = o;
  const vehicles = () => tactics.vehicles().filter(v => v.state === 'up');

  /** The floor under the screen point (x, y), CSS pixels. */
  const ground = (x: number, y: number): Vec3 | undefined => {
    const view = o.view();
    return (
      view &&
      groundHit(o.world, rayOf(view, x / innerWidth, y / innerHeight, innerWidth / innerHeight))
    );
  };

  /** The vehicle or the fighter up whose marker is nearest (x, y); an enemy in the fog has none. */
  const under = (x: number, y: number): Under => {
    const view = o.view();
    if (!view) {
      return undefined;
    }
    const to = projector(view);
    // Each candidate's distance as a share of its own reach: the least under 1 wins.
    let best: { score: number; hit: Under } = { score: 1, hit: undefined };
    const weigh = (s: [number, number] | undefined, lift: number, reach: number, hit: Under) => {
      const score = s ? Math.hypot(s[0] - x, s[1] - y + lift) / reach : Infinity;
      if (score < best.score) {
        best = { score, hit };
      }
    };
    for (const sq of tactics.squads()) {
      for (const id of sq.ids) {
        const p = tactics.sees(tactics.team(), id) ? tactics.alive(id) : undefined;
        if (p) {
          weigh(headOf(to, p), 4, PICK_PX, { id, squad: sq });
        }
      }
    }
    for (const v of vehicles()) {
      const [vx, vy, vz] = spotOf(v, tactics.alive);
      const reach = v.kind === PLANE ? PLANE_PX : JEEP_PX;
      for (const up of [1, markOf(v.kind)]) {
        weigh(to(vx, vy + up, vz), 0, reach, { ride: v });
      }
    }
    return best.hit;
  };

  /** The own squads with fighters' markers in the box, and the own vehicles in it. */
  const inBox = ([x0, y0, x1, y1]: [number, number, number, number]) => {
    const view = o.view();
    if (!view) {
      return { squads: [], slots: [] };
    }
    const to = projector(view);
    const in_ = (s: [number, number] | undefined) =>
      !!s && s[0] >= x0 && s[0] <= x1 && s[1] >= y0 && s[1] <= y1;
    const squads = tactics
      .squads()
      .filter(sq => sq.team === tactics.team())
      .filter(sq =>
        sq.ids.some(id => {
          const p = tactics.alive(id);
          return p && in_(headOf(to, p));
        }),
      );
    const slots = vehicles()
      .filter(v => v.team === tactics.team())
      .filter(v => {
        const [x, y, z] = spotOf(v, tactics.alive);
        return in_(to(x, y + 1, z)) || in_(to(x, y + markOf(v.kind), z));
      })
      .map(v => v.slot);
    return { squads, slots };
  };

  /**
   * What a right click at (x, y) does, the cursor's kind with it: at an enemy, the selection
   * attacks him; on the ground, it goes there; over one of ours, a click selects him.
   */
  const aim = (x: number, y: number): Aim => {
    // No fighter nor ground behind the consoles.
    if (!o.view() || hitAt(x, y)) {
      return { kind: 'arrow' };
    }
    const u = under(x, y);
    if (u && 'ride' in u) {
      if (u.ride.team === tactics.team()) {
        const at = spotOf(u.ride, tactics.alive);
        return { kind: 'select', at: floorNear(o.world, at, at) };
      }
      if (o.any()) {
        return { kind: 'attack', id: u.ride.driver };
      }
    } else if (u) {
      if (u.squad.team === tactics.team()) {
        const p = tactics.alive(u.id)!;
        return { kind: 'select', at: [p.x, p.y, p.z] };
      }
      if (o.any()) {
        return { kind: 'attack', id: u.id };
      }
    }
    const hit = o.any() ? ground(x, y) : undefined;
    return hit ? { kind: 'move', at: hit } : { kind: 'arrow' };
  };

  return { under, inBox, aim, ground };
};
