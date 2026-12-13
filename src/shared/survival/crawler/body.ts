// The body every hit meets (shots, beams, cuts, fists, blasts, a hull): a man's cylinder, PLAYER_R
// round and heightOf() tall, but a crawler's small one (CRAWLER_BOX) on the ground and in its leap,
// and a crouching man's for a zombie that rises from the ground. The host tests with it and the
// clients draw by it. Bodies that stop one another keep the man's (physics/crowd.ts).
import { PLAYER_R } from '../../constants/core';
import { LOW_H } from '../../constants/movement';
import { heightOf } from '../../physics/state';
import type { PlayerState } from '../../types';
import { CRAWLER_BOX } from './data';

type Body = Pick<PlayerState, 'mode' | 'crawler' | 'rise'>;

/** The radius of the cylinder a hit meets, metres. */
export const girthOf = (p: Pick<Body, 'crawler'>): number =>
  p.crawler ? CRAWLER_BOX[0] : PLAYER_R;

/** Its height, metres. */
export const tallOf = (p: Body): number =>
  p.crawler ? CRAWLER_BOX[1] : p.rise ? LOW_H : heightOf(p);

/** The height over the feet of `p` a man is aimed at or looked for at, `h`: half of a crawler's body. */
export const aimedAt = (p: Pick<Body, 'crawler'>, h: number): number =>
  p.crawler ? CRAWLER_BOX[1] / 2 : h;
