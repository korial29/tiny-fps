// The body every hit meets (shots, beams, cuts, fists, blasts, a hull): a man's cylinder, PLAYER_R
// round and heightOf() tall, but a crawler's small one (CRAWLER_BOX) on the ground and in its leap,
// a crouching man's for a zombie that rises from the ground, the Jarl's, big and tall (GIANT_BOX), the Dreadnought's (DREAD_BOX), Kazehime's (KAZE_BOX) and her shrines' (SHRINE_BOX),
// one under a ceiling flat against it (CEILING). The host tests with it and the
// clients draw by it. Bodies that stop one another keep the man's, but for the Dreadnought's (physics/crowd.ts).
import { PLAYER_H, PLAYER_R } from '../../constants/core';
import { LOW_H } from '../../constants/movement';
import { CEILING } from '../../constants/health';
import { heightOf, overhead } from '../../physics/state';
import type { PlayerState } from '../../types';
import { DREAD_BOX } from '../../boss/dread/data';
import { GIANT_BOX, GIANT_HEAD } from '../../boss/jarl/data';
import { KAZE_BOX, SHRINE_BOX } from '../../boss/kaze/data';
import { HEAD_R } from '../../constants/guns';
import { CRAWLER_BOX } from './data';

type Body = Pick<PlayerState, 'mode' | 'crawler' | 'giant' | 'dread' | 'kaze' | 'shrine' | 'rise'>;
type Kind = Pick<Body, 'crawler' | 'giant' | 'dread' | 'kaze' | 'shrine'>;
/** What tells one flat under a ceiling (physics/ceiling.ts). */
type Held = Partial<Pick<PlayerState, 'mode' | 'wall'>>;

/** A boss's box, or a shrine's (its radius, its height); undefined for any other body. */
const boxOf = (p: Omit<Kind, 'crawler'>): readonly [r: number, h: number] | undefined =>
  p.giant ? GIANT_BOX : p.dread ? DREAD_BOX : p.kaze ? KAZE_BOX : p.shrine ? SHRINE_BOX : undefined;

/** The radius of the cylinder a hit meets, metres. */
export const girthOf = (p: Kind & Held): number =>
  p.crawler ? CRAWLER_BOX[0] : (boxOf(p)?.[0] ?? (overhead(p) ? CEILING.R : PLAYER_R));

/** Its height, metres. */
export const tallOf = (p: Body & Held): number =>
  p.crawler ? CRAWLER_BOX[1] : (boxOf(p)?.[1] ?? (p.rise ? LOW_H : heightOf(p)));

/** The height over the feet of `p` a man is aimed at or looked for at, `h`: half of a crawler's body, the share of theirs the bosses are tall. */
export const aimedAt = (p: Kind, h: number): number => {
  const tall = boxOf(p)?.[1];
  return p.crawler ? CRAWLER_BOX[1] / 2 : tall === undefined ? h : (h * tall) / PLAYER_H;
};

/** The head's radius round the body's axis (headshot/line.ts), and the height its share is counted on: a man's, the Jarl's bigger. */
export const headOf = (p: Pick<Body, 'mode' | 'giant'>): [r: number, h: number] =>
  p.giant ? [GIANT_HEAD, GIANT_BOX[1]] : [HEAD_R, heightOf(p)];

/** How much nearer than its axis a blast finds the Dreadnought: its hull's edge, over a man's. Nothing for any other body, whose blasts are counted from the axis. */
export const hullOf = (p: Pick<Body, 'dread'>): number => (p.dread ? DREAD_BOX[0] - PLAYER_R : 0);
