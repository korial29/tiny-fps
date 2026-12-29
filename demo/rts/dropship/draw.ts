// The dropships of the frame (lot 3, 2026-12-20, in place of the drops' light columns): each drop
// under way brings one in, sets it down by its landing spot and takes it away after the squad has
// run out. The ships follow the drops they saw: a drop leaves the list as it lands, its ship stays
// till its flight ends. Placed with mesh.ts place(): the body, the ramp turned about its hinge, the legs unfolded, each
// fan's blades turned about its axis, the lights pulsing.
import { basis, place } from '../../../src/client/mesh';
import type { Vec3 } from '../../../src/client/mesh';
import type { Out } from '../../../src/client/verts';
import { FAR_AT, FLIGHT, RAMP_Y, RAMP_Z, SPIN } from '../../../src/shared/tactics/dropship/data';
import { poseAt } from '../../../src/shared/tactics/dropship/flight';
import type { Pose } from '../../../src/shared/tactics/dropship/flight';
import { shipOf as terran } from '../../../src/client/dropship/model';
import { legPlaces } from '../../../src/client/dropship/legs';
import type { Gear } from '../../../src/client/dropship/legs';
import { ease, span } from '../../../src/client/shape/ease';
import { rampAxes } from '../../../src/client/dropship/ramp';
import type { ShipOf } from '../../../src/client/dropship/fleet';

/** A drop as the tactics layer lists it (tactics.ts drops()): its team, spot, due tick and seconds left. */
export interface DropView {
  team: number;
  n: number;
  at: Vec3;
  due: number;
  left: number;
}

/** A ship in flight: its team, where it sets down and its heading (yaw), the time it lands, whose it is. */
interface Flight {
  team: number;
  spot: Vec3;
  yaw: number;
  lands: number;
  /** Its faction's meshes (fleets.ts), the Terrans' when absent. */
  shipOf?: ShipOf;
}

/** The fans' turns from the start of the flight to `t` (their thrust integrated: they idle on the ground). */
const turns = (t: number) => {
  const F = FLIGHT;
  const idle = 0.45;
  const g =
    Math.min(t, F.DOWN) +
    idle * Math.max(0, Math.min(t, F.LIFT) - F.DOWN) +
    Math.max(0, t - F.LIFT);
  return g * SPIN;
};

const mul = (k: number, v: Vec3): Vec3 => [v[0] * k, v[1] * k, v[2] * k];
const sum = (...v: Vec3[]): Vec3 =>
  v.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);

/** The legs' own times on the drop's (FLIGHT): out over the spot, all their weight on them, folded as it climbs away. */
const LEGS = {
  out: [FLIGHT.SETTLE - 0.9, FLIGHT.DOWN - 0.5],
  bear: [FLIGHT.DOWN - 0.15, FLIGHT.DOWN + 0.15],
  in: [FLIGHT.LIFT + 0.45, FLIGHT.LIFT + 2.4],
} as const;
/** Its legs' moment (client/dropship/legs.ts), `t` seconds from the landing, the ship as `p` has it. */
export const legsAt = (t: number, { up, ahead, pitch, roll }: Pose): Gear => ({
  out: span(t, ...LEGS.out),
  fold: span(t, ...LEGS.in),
  bears: ease(span(t, ...LEGS.bear)),
  hull: { at: [0, up, -ahead], yaw: 0, pitch, roll },
});

/**
 * The ship placed for `t` seconds from its landing, into `out`: the near model within FAR_AT of
 * `eye`, else the far one.
 */
export const drawShip = (out: Out, f: Flight, t: number, eye: Vec3) => {
  const p = poseAt(t);
  if (!p) {
    return;
  }
  const [, , f0] = basis(f.yaw, 0);
  const at: Vec3 = sum(f.spot, mul(p.ahead, f0), [0, p.up, 0]);
  const lod = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) < FAR_AT ? 2 : 0;
  const ship = (f.shipOf ?? terran)(lod, f.team);
  const [r, u, fw] = basis(f.yaw, p.pitch, p.roll);
  /** A model-space vector in the world (place(): x right, y up, z back). */
  const W = (v: Vec3): Vec3 => sum(mul(v[0], r), mul(v[1], u), mul(-v[2], fw));
  place(out, ship.body, at, [r, u, fw], [0, 0, 0], 1);
  // The ramp about its hinge: shut, up the bay's mouth; down, its lip on the ground.
  const [ry, rz] = rampAxes(p.ramp).map(W);
  place(out, ship.ramp, sum(at, W([0, RAMP_Y, RAMP_Z])), [r, ry, mul(-1, rz)], [0, 0, 0], 1);
  // Its legs, out over the spot, tucked again once it is off it.
  const { joints, temper } = ship.legs;
  for (const { piece, at: joint, axes } of legPlaces(joints, temper, legsAt(t, p))) {
    const [x, y, z] = axes.map(W);
    const j = sum(at, W(joint));
    place(out, ship.legs.pieces[piece], j, [x, y, mul(-1, z)], [0, 0, 0], 1);
  }
  // Each fan's blades about its pod's axis.
  if (ship.blades.length) {
    const spin = turns(t - FLIGHT.IN) * 2 * Math.PI;
    for (const { c, axes } of ship.rotors) {
      const [X, A, Z] = axes;
      const k = Math.sign(c[0]) * spin;
      const [ck, sk] = [Math.cos(k), Math.sin(k)];
      const bx = W(sum(mul(ck, X), mul(sk, Z)));
      const bz = W(sum(mul(-sk, X), mul(ck, Z)));
      place(out, ship.blades, sum(at, W(c)), [bx, W(A), mul(-1, bz)], [0, 0, 0], 1);
    }
  }
  // The lights pulse, the pair on the spine out of step with the pods'.
  const glow = 0.65 + 0.35 * Math.sin(t * 5.3) ** 2;
  place(out, ship.lights, at, [r, u, fw], [0, 0, 0], 1, [glow, glow, glow]);
};

/**
 * The dropships of the drops in sight. `landing(spot, team)` gives where a ship sets down and its
 * yaw (land.ts), `shipOf(team)` whose ship a side's drop takes, chosen once as it sets out;
 * `draw` takes the drops listed this frame, the time in seconds and the eye.
 */
export const createDropships = (
  landing: (spot: Vec3, team: number) => { at: Vec3; yaw: number },
  shipOf?: (team: number) => ShipOf,
) => {
  const flights = new Map<string, Flight>();
  return {
    draw(out: Out, drops: readonly DropView[], now: number, eye: Vec3) {
      for (const d of drops) {
        const key = `${d.team} ${d.n} ${d.due}`;
        const f = flights.get(key);
        if (f) {
          f.lands = now + d.left;
        } else {
          const { at, yaw } = landing(d.at, d.team);
          const f = { team: d.team, spot: at, yaw, lands: now + d.left };
          flights.set(key, { ...f, shipOf: shipOf?.(d.team) });
        }
      }
      for (const [key, f] of flights) {
        const t = now - f.lands;
        if (t > FLIGHT.GONE) {
          flights.delete(key);
          continue;
        }
        drawShip(out, f, t, eye);
      }
    },
  };
};
