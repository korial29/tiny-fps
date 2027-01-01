// The uprising's leader in gold from head to foot (the user, 2027-01-01), whatever his class: his cloth in the
// palette, his plates in the livery. His skin, his face, his hands and his weapons keep their colours.
import { ROLE } from '../../../shared/kit';
import type { Livery } from '../../deathmatch/livery';
import { REGION } from '../../skin/head';
import type { Look } from '../../soldier/types';
import { LEADER_GILT, LEADER_GOLD, LEADER_PARTS } from './data';

const shade = (k: number) => LEADER_GOLD.map(v => v * k);
const [PLATE, COAT, TRIM, LEGS, BELT, BOOTS] = [
  shade(LEADER_PARTS.plate),
  shade(LEADER_PARTS.coat),
  shade(LEADER_PARTS.trim),
  shade(LEADER_PARTS.legs),
  shade(LEADER_PARTS.belt),
  shade(LEADER_PARTS.boots),
];

const livery = (gold: number[]): Livery => ({
  ...{ plate: gold, accent: gold, breast: true, hunter: gold, sign: gold, stump: gold },
});
/** Made once: no object a frame. */
const [DYED, GILT] = [livery(PLATE), livery([...LEADER_GILT])];

/** His plates, the ninja's tabard and the Hunter's armour. */
export const leaderLivery = (role: number | undefined): Livery =>
  role === ROLE.NINJA ? GILT : DYED;

/** His armour is dyed gold: the shader's gilt, paler in the dark, is not laid over it. */
export const dyedGold = (look: Look | undefined): boolean =>
  !!look?.gold && look.role !== ROLE.NINJA && look.role !== ROLE.XENO;

/** Dyes the cloth in the palette `colors`, over what his class wears: the gloves and the soles stay. */
export const gildCloth = (colors: number[][]): void => {
  colors[REGION.JACKET] = COAT;
  colors[REGION.TRIM] = TRIM;
  colors[REGION.PANTS] = LEGS;
  colors[REGION.STRIPE] = COAT;
  colors[REGION.STRIPE_LOW] = TRIM;
  colors[REGION.BELT] = BELT;
  colors[REGION.UPPER] = BOOTS;
};
