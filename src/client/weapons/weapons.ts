// The weapons' and vehicles' drawing code, the chunk loaded on demand (kit.ts loadWeapons()),
// gathered from the files that declare it. Nothing in the entry imports this file but as a type:
// whatever it reaches only through here stays out of the entry. What the simulation, the
// prediction or combat/ use stays in the entry.
import { createTracer } from '../beams';
import { createBody } from '../body/create';
import { craft } from '../craft/assembly';
import { createMelee } from '../melee';
import { createPuffPass } from '../rocket/pass';
import { grips, headlights, rolled, rover } from '../rover/draw';
import { electrocute } from '../tesla/shock';
import { victims } from '../tesla/victims';
import { chasePitch, createChase } from '../vehicle/chase';
import { createDust } from '../vehicle/dust';
import { createWrecks } from '../vehicle/wreck';

export const weapons = {
  // The own player's body in first person: its gait, arms, hands and what they hold (body/)
  // (play/parts.ts).
  createBody,
  // The tracer (beams/): the shots' beams, sparks and blasts, the rockets' flight and smoke
  // (rocket/), the tesla's bolts and rings (tesla/), the ninja's shuriken, bombs and smoke in
  // flight (ninja/flight.ts, smoke.ts, bomb/fuse.ts) (play/parts.ts).
  createTracer,
  // The rockets' smoke drawn as soft puffs (render.ts).
  createPuffPass,
  // A runner held by a tesla bolt, its bones lit (render/fill.ts), and who the bolts hold
  // (combat/frame/frame.ts). The numbers the entry reads (tesla/constants.ts) stay there.
  electrocute,
  victims,
  // A melee hit's scars, blood, sparks and sounds (play/parts.ts).
  createMelee,
  // The vehicles' damage: arcs, explosions, wrecks and their debris (play/parts.ts).
  createWrecks,
  // The vehicles (rover/, craft/, vehicle/): a rover and its wheels' roll, a ship, the dust off
  // the wheels (render/fill.ts), the headlights (render/lights.ts), the driver's hands on the wheel
  // (gait/reach.ts), the camera chasing a vehicle (play/parts.ts) and its pitch at the wheel
  // (play/frame/scene.ts). The vehicles' aim (vehicle/targeting.ts) keeps its own chunk.
  chasePitch,
  craft,
  createChase,
  createDust,
  grips,
  headlights,
  rolled,
  rover,
};

export type Weapons = typeof weapons;
