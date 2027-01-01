// The Jarl in a xeno's teeth (boss/bite/), laid over his stunned stance (beaten.ts broken()).
import { bitten } from '../../boss/bite/man';
import { grips } from '../../boss/bite/bite';
import { mixed } from '../../dictator/acts/body';
import { CLUTCH, STRAINS, TAKES } from '../data/bite';
import type { Stance } from './body';
import { strained } from './moment';
import type { Moment } from './moment';

const give = bitten(TAKES);

/** `b` as the bite of `m` has him. */
export const underJaws = (b: Stance, { bite, T }: Moment): Stance => {
  if (!bite.w) {
    return b;
  }
  const { left, fights } = grips(bite);
  const on = left > 0 ? mixed(b, { ...b, armL: CLUTCH }, 0, { armL: left }) : b;
  return strained(give(on, bite), T, STRAINS * fights);
};
