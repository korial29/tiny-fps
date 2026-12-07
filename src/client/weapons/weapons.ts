// The weapons' and vehicles' drawing code, the chunk loaded on demand (kit.ts loadWeapons()),
// gathered from the files that declare it. Nothing in the entry imports this file but as a type:
// whatever it reaches only through here stays out of the entry. What the simulation, the
// prediction or combat/ use stays in the entry.
import { createTracer } from '../beams';
import { createMelee } from '../melee';
import { createPuffPass } from '../rocket/pass';
import { electrocute } from '../tesla/shock';
import { victims } from '../tesla/victims';
import { char, createWrecks, pose } from '../vehicle/wreck';

export const weapons = {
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
  // The vehicles' damage: arcs, explosions, wrecks and their debris (play/parts.ts), and a wreck's
  // char and slump on the models.
  char,
  createWrecks,
  pose,
};

export type Weapons = typeof weapons;
