// What knocks Kazehime about: the floor she meets, the execution's cuts, the burst of her change, the hits. Each a
// push on the speed of her springs (degrees or metres a second), which ring after it.
import { ACT } from '../../../shared/boss/data';
import { drift } from '../../dictator/acts/life';
import { STRUCK } from './data';
import type { Bits } from './stance';

/** She meets the floor. */
export const LANDS: Bits = {
  ...{ py: -1.3, pp: -60, pr: 40, cp: -80, ct: 40, cr: -60, np: -100, hp: -100, ht: 70, hr: 80 },
  ...{ rsx: -90, lsx: -70, rez: 40, rex: 190, lez: -60, rwx: 120, lwx: 150, or: -3, ol: -4 },
};
/** The first cut, the last. */
export const CUTS: readonly Bits[] = [
  { ct: 190, pr: -60, cr: -80, nt: 120, ht: 170, hp: 60, lsz: 160, lex: 120, ol: 3 },
  { pp: 120, cp: 230, np: 160, hp: 210, py: 0.7, rsz: 120, lsz: 150, or: 6, ol: 5 },
];
/** The burst of her change. */
export const BURSTS: Bits = {
  ...{ py: 0.9, cp: 160, np: 90, hp: 150, hr: 90, rsz: 150, lsz: 120, rwz: 140, lwz: 170 },
  ...{ or: 7, ol: 6 },
};
/** What an act throws her with as it starts. */
export const STARTS: Partial<Record<number, Bits>> = {
  // Out of the air, struck.
  [ACT.FALLEN]: { py: 0.5, pp: 70, cp: 120, np: 60, hp: 160, rsz: 140, lsz: 120, pr: -40, or: 3 },
  [ACT.KNEEL]: { py: 0.4, pp: 60, cp: 110, hp: 140, rsz: 120, lsz: 130, cr: 50, ol: 4 },
  [ACT.BROKEN]: { pp: 50, cp: 120, cr: -60, hp: 150, ht: 90, rsz: 90, lsz: 110 },
};

/** The hit `n`, from a side of its own: no snapshot says where it came from. */
export const buffet = (n: number): Bits => {
  const side = Math.sign(drift(n * 2.7, 440, 1)) || 1;
  const by = 0.6 + 0.5 * Math.abs(drift(n * 1.3, 441, 1));
  const back = drift(n * 3.1, 442, 1) > -0.4 ? 1 : -0.6;
  return {
    ...{ pp: 26 * back, pr: 24 * side * by, pt: 30 * side },
    ...{ cp: 62 * back, ct: 70 * side * by, cr: 40 * side, np: 40 * back, nr: 30 * side },
    ...{ hp: 80 * back, ht: -60 * side * by, hr: 75 * side },
    ...{ px: -0.35 * side * by, pz: 0.4 * back, py: 0.12 },
    ...{ rsz: 60, lsz: 12, lsx: 45, rwx: 90, lwx: -80, or: -1.5, ol: 1.2 },
  };
};
/** How hard a hit that took `lost` points is. */
export const force = (lost: number): number =>
  Math.min(STRUCK.most, Math.max(STRUCK.least, STRUCK.by * lost));
