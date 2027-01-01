// The Dictator in a xeno's teeth (boss/bite/), laid over his stunned stance (broken.ts).
import type { Bite } from '../../boss/bite/bite';
import { cries, grips } from '../../boss/bite/bite';
import { bitten } from '../../boss/bite/man';
import { HOLDS, PUSHES, SHOUTS, TAKES } from './bite-data';
import { mixed } from './body';
import type { Body } from './body';

const give = bitten(TAKES);

/** `b` as `bite` has him; with his katana in his hand only the left one is free. */
export const underJaws = (b: Body, bite: Bite, blade: boolean): Body => {
  if (!bite.w) {
    return b;
  }
  const { left, right } = grips(bite);
  const armR = blade ? 0 : right;
  const on = { ...b, armL: [...PUSHES.L], armR: blade ? b.armR : [...PUSHES.R] };
  return give(left || armR ? mixed(b, on, 0, { armL: left, armR }) : b, bite);
};

/** How much more closed his hands are, the left, the right. */
export const clutching = (bite: Bite): [number, number] => {
  const { left, right } = grips(bite);
  return [HOLDS * left, HOLDS * right];
};

/** His shout under it. */
export const shouting = (bite: Bite): number =>
  bite.w ? SHOUTS[1] * bite.w + SHOUTS[0] * cries(bite) : 0;
