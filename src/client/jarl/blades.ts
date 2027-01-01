// The blades of energy of the Jarl's axe and claws, blended over the finished scene as the Dictator's guards' are
// (guards/laser/over.ts). His den's chunk brings them (Decor.lasers).
import { energy } from '../guards/energy';
import { LASER } from '../guards/data/laser';
import { blades } from '../guards/laser/over';
import { bodies, cores } from '../guards/laser/shape';
import { edgeCores, edges } from './edges';
import { AXE, LIGHT } from './data/axe';
import { lit } from './lit';

export const lasers = energy(
  blades({
    lit: lit.axe,
    head: AXE.blade[0][1],
    bodies: () => bodies(AXE, LIGHT),
    cores: () => cores(AXE, LIGHT),
    light: LIGHT,
  }),
  blades({ lit: lit.claws, head: -0.4, bodies: edges, cores: edgeCores, light: LASER }),
);
