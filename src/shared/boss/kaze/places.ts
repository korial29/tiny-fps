// Where Kazehime's shrines and their priests stand on a map (docs/KAZEHIME.md "SUMMONING").
import type { Lair } from '../data';
import { SHRINE } from './data';

/** Metres from the altar to each shrine on a map that has no place for them. */
const RING = 9;

/** Where shrine `k` stands. */
export const shrineAt = ({ shrines, arena }: Lair, k: number): readonly [x: number, z: number] => {
  const a = (2 * Math.PI * k) / SHRINE.n;
  return shrines?.[k] ?? [arena[0] + RING * Math.cos(a), arena[2] + RING * Math.sin(a)];
};

/** Its priest's post, before it, toward the altar. */
export const postAt = (lair: Lair, k: number): [x: number, y: number, z: number] => {
  const [x, z] = shrineAt(lair, k);
  const [dx, dz] = [lair.arena[0] - x, lair.arena[2] - z];
  const d = Math.hypot(dx, dz) || 1;
  return [x + (dx / d) * SHRINE.post, lair.arena[1], z + (dz / d) * SHRINE.post];
};
