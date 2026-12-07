// The moon's spaceship, drawn (the simulation is shared/ship/): a single-seat strike fighter of
// the game's own design. A long, slender nose that tapers straight to a sensor tip, close to half
// the ship; the cockpit set well back behind it under a low canopy of flat panes in a frame, which
// runs into a spine; an engine against each flank of the hull's back, a wide cowl and a thinner
// exhaust; two wings out from under them, swept back and drooping; a laser cannon under each wing,
// missiles further out, two canted fins on the hull's back and the stripes in the team's colour; three legs
// it stands on, folded away in flight. Near by the hull shows what it is made of: grooves at the
// nose's joints and along its sides, a trench of pipes under the cockpit, an open bay of pipes
// and units in the back, ribs and pipes on the exhausts. A pure function of the ship's state: no
// state, no DOM. The rigid parts are built once a level of detail in the ship's frame (x right, y
// up, -z the nose, the origin at the centre) and placed each frame; the legs, the flames, the
// missiles left and the lights are added after them.
import { NOBODY } from '../../shared/types';
import type { Rover } from '../../shared/types';
import { PODS, SHIP } from '../../shared/ship/constants';
import { glow } from '../flag/flag';
import { basis, mix, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { LINK, TUBE, rod } from '../rover/mesh';
import { arms } from '../weapons/kit';
import type { Out } from '../verts';
import { build } from './build';
import { BEAD, CONE } from './parts';
import {
  CORE,
  FEET,
  FLAME,
  FRAME,
  GREY,
  HIPS,
  LIGHTS,
  NOZZLES,
  O,
  STOWED,
  WHITE,
} from './constants';
import { ease } from '../shape/ease';

const kits: [number[], number[]][] = [];

/** The ship's frame in the world: where a point right, up and ahead of its centre is, and its axes. */
const frame = (r: Rover): [(p: number[]) => Vec3, Vec3[]] => {
  const axes = basis(r.yaw, r.pitch, r.roll);
  const [R, U, F] = axes;
  return [
    ([x, y, a]) => [
      r.x + R[0] * x + U[0] * y + F[0] * a,
      r.y + R[1] * x + U[1] * y + F[1] * a,
      r.z + R[2] * x + U[2] * y + F[2] * a,
    ],
    axes,
  ];
};

/** How hard the engines burn, 0 to 1: idling with a pilot, up with the speed; out without one. */
export const burn = (r: Rover): number =>
  r.driver === NOBODY || r.wreck
    ? 0
    : 0.3 + 0.7 * Math.min(1, Math.hypot(r.vx, r.vy, r.vz) / (SHIP.VMAX * SHIP.BOOST));

/** How far out the legs are, 0 folded to 1 down: down with nobody aboard and at a crawl, folded by 12 m/s. */
export const legs = (r: Rover): number =>
  r.driver === NOBODY ? 1 : Math.min(1, Math.max(0, 1 - (Math.hypot(r.vx, r.vy, r.vz) - 3) / 9));

/**
 * Appends the ship as the state has it, at the level of detail `lod` (0 far to 2 near): the hull
 * pitched and banked, the stripes and fins in `rgb` (the team's colour, 0 to 1), its legs down or
 * folding, the missiles it has left under the wings, the flames of its engines and its navigation
 * lights. `t` is the time in seconds, for the strobe. Its damage shows (wreck.ts, `n` its index
 * among the map's vehicles): scorched where it arcs; a wreck on its belly, its legs gone, charred,
 * no light on it, falling apart at the end.
 */
export const craft = (out: Out, state: Rover, rgb: number[], t: number, lod = 2, n = 0): void => {
  const start = out.length;
  const r = arms.pose(state);
  const whole = r === state;
  const kit = (kits[Math.min(lod, 2)] ??= build(Math.min(lod, 2)));
  const [to, axes] = frame(r);
  const at: Vec3 = [r.x, r.y, r.z];
  place(out, kit[0], at, axes, O, 1);
  place(out, kit[1], at, axes, O, 1, rgb);
  // The legs: a strut from the hip to the foot and a shoe under it, swung back into the hull as they fold.
  const g = whole ? legs(r) : 0;
  if (g > 0.02) {
    FEET.forEach((f, i) => {
      const e = ease(g);
      const foot = mix(STOWED[i], f, e);
      const ankle: Vec3 = [foot[0], foot[1] + 0.09, foot[2]];
      rod(out, lod ? TUBE : LINK, to(HIPS[i]), to(ankle), 0.055, GREY);
      rod(
        out,
        TUBE,
        to([ankle[0], ankle[1], ankle[2] - 0.28]),
        to([ankle[0], ankle[1], ankle[2] + 0.28]),
        0.09,
        FRAME,
      );
      if (lod > 1) {
        const knee = mix(HIPS[i], ankle, 0.55);
        rod(out, LINK, to([HIPS[i][0], HIPS[i][1], HIPS[i][2] - 0.7]), to(knee), 0.03, FRAME);
      }
    });
  }
  // The missiles left, inner ones first: white bodies with a red tip.
  for (let k = 0; k < (r.nades ?? 0); k++) {
    const [px, py, pa] = PODS[k % 2];
    const x = px + (k < 2 ? 0 : Math.sign(px) * 0.55);
    rod(out, lod ? TUBE : LINK, to([x, py, pa - 1.8]), to([x, py, pa + 0.3]), 0.13, WHITE);
    if (lod) {
      rod(out, LINK, to([x, py, pa + 0.3]), to([x, py, pa + 0.7]), 0.09, [0.85, 0.15, 0.1]);
    }
  }
  // The flames: a glowing cone back from each nozzle, longer and brighter as it burns.
  const k = burn(r);
  if (k > 0) {
    const L = 0.6 + 2.8 * k;
    for (const [x, y, a] of NOZZLES) {
      const from = out.length;
      place(out, CONE, to([x, y, a + 0.25 - L]), axes, O, [0.34, 0.34, L], FLAME);
      if (lod > 1) {
        place(out, CONE, to([x, y, a + 0.25 - 0.55 * L]), axes, O, [0.2, 0.2, 0.55 * L], CORE);
      }
      glow(out, from, 1 + 2 * k);
    }
  }
  // Red to port, green to starboard, a white strobe on the spine.
  const lights: [number[], number][] = [
    [[1, 0.1, 0.05], 2],
    [[0.1, 1, 0.3], 2],
    [[1, 1, 1], (t * 1.4) % 1 < 0.12 ? 3 : 0],
  ];
  lights.forEach(([c, n], i) => {
    if (n && whole) {
      const from = out.length;
      place(out, BEAD, to(LIGHTS[i]), axes, O, 1, c);
      glow(out, from, n);
    }
  });
  arms.char(out, start, state, n);
};
