// The weapons' and vehicles' drawing code, the chunk loaded on demand (kit.ts loadWeapons()),
// gathered from the files that declare it. Nothing in the entry imports this file but as a type:
// whatever it reaches only through here stays out of the entry. What the simulation, the
// prediction or combat/ use stays in the entry.
import { createMelee } from '../melee';
import { char, createWrecks, pose } from '../vehicle/wreck';

export const weapons = {
  // A melee hit's scars, blood, sparks and sounds (play/parts.ts).
  createMelee,
  // The vehicles' damage: arcs, explosions, wrecks and their debris (play/parts.ts), and a wreck's
  // char and slump on the models.
  char,
  createWrecks,
  pose,
};

export type Weapons = typeof weapons;
