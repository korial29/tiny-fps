// The halberds' blades of energy, blended over the finished scene (over.ts).
import { HALBERD } from '../data/halberd';
import { LASER } from '../data/laser';
import { lit } from './lit';
import { blades } from './over';
import { bodies, cores } from './shape';

export const createLasers = blades({
  lit,
  head: HALBERD.blade[0][1],
  bodies: () => bodies(HALBERD, LASER),
  cores: () => cores(HALBERD, LASER),
  light: LASER,
});
