// The body every hit meets (shots, beams, cuts, fists, blasts, a hull): a man's cylinder, PLAYER_R
// round and heightOf() tall, but a crawler's small one (CRAWLER_BOX) on the ground and in its leap,
// a crouching man's for a zombie that rises from the ground, and the Jarl's, big and tall (GIANT_BOX). The host tests with it and the
// clients draw by it. Bodies that stop one another keep the man's (physics/crowd.ts).
import { PLAYER_H, PLAYER_R } from '../../constants/core';
import { LOW_H } from '../../constants/movement';
import { heightOf } from '../../physics/state';
import type { PlayerState } from '../../types';
import { GIANT_BOX, GIANT_HEAD } from '../../boss/jarl/data';
import { HEAD_R } from '../../constants/guns';
import { CRAWLER_BOX } from './data';

type Body = Pick<PlayerState, 'mode' | 'crawler' | 'giant' | 'rise'>;

/** The radius of the cylinder a hit meets, metres. */
export const girthOf = (p: Pick<Body, 'crawler' | 'giant'>): number =>
  p.crawler ? CRAWLER_BOX[0] : p.giant ? GIANT_BOX[0] : PLAYER_R;

/** Its height, metres. */
export const tallOf = (p: Body): number =>
  p.crawler ? CRAWLER_BOX[1] : p.giant ? GIANT_BOX[1] : p.rise ? LOW_H : heightOf(p);

/** The height over the feet of `p` a man is aimed at or looked for at, `h`: half of a crawler's body, the Jarl's share of his. */
export const aimedAt = (p: Pick<Body, 'crawler' | 'giant'>, h: number): number =>
  p.crawler ? CRAWLER_BOX[1] / 2 : p.giant ? (h * GIANT_BOX[1]) / PLAYER_H : h;

/** The head's radius round the body's axis (headshot/line.ts), and the height its share is counted on: a man's, the Jarl's bigger. */
export const headOf = (p: Pick<Body, 'mode' | 'giant'>): [r: number, h: number] =>
  p.giant ? [GIANT_HEAD, GIANT_BOX[1]] : [HEAD_R, heightOf(p)];
