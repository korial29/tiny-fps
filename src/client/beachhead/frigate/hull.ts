// The frigate's hull: its two sides from under the water to the deck's edge, raked and flared at the bow,
// the boot topping round its waterline, the transom and the deck.
import { clamp } from '../../../shared/maths/clamp';
import { tri } from '../../flag/flag';
import type { Vec3 } from '../../mesh';
import { grid } from '../../shape/grid';
import { skin } from '../../shape/sweep';
import { lerp } from '../../shape/vec';
import { flat } from '../paint';
import { HULL, ROWS, STATIONS, TONES } from './data';

/** The deck's height at the share `u` of the length, its sheer climbing to the bow. */
export const deckAt = (u: number) =>
  HULL.deck + HULL.climb * clamp((u - HULL.sheer[0]) / (1 - HULL.sheer[0])) ** HULL.sheer[1];

/** The half beam at `u`, along the waterline or the deck's edge. */
const beam = (u: number, { from, pow, stern }: typeof HULL.water) =>
  HULL.half * (1 - clamp((u - from) / (1 - from)) ** pow) * lerp(stern, 1, Math.min(u / 0.3, 1));

/** The hull's side at the share `u` of its length, `y` over the waterline; `side` 1 to starboard. */
const at = (u: number, y: number, side: number): Vec3 => {
  const up = y / deckAt(u);
  const out = lerp(beam(u, HULL.water), beam(u, HULL.edge), Math.max(up, 0) ** HULL.flare);
  return [lerp(HULL.stern, lerp(HULL.stem[0], HULL.stem[1], up), u), y, side * out];
};

export const hull = (o: number[]) => {
  const { under, boot } = HULL;
  const row = (y: (u: number) => number, side: number) => STATIONS.map(u => at(u, y(u), side));
  for (const side of [1, -1]) {
    // Each side on its own, so the stem and the transom's corners keep their edge.
    skin(o, [row(() => under, side), row(() => boot, side)], flat(TONES.boot), false, side < 0);
    const rows = ROWS.map(t => row(u => lerp(boot, deckAt(u), t), side));
    skin(o, rows, flat(TONES.hull), false, side < 0);
  }
  // The transom, facing aft.
  for (const [low, high, rgb] of [
    [under, boot, TONES.boot],
    [boot, HULL.deck, TONES.hull],
  ] as [number, number, number[]][]) {
    const [a, b, c, d] = [at(0, low, -1), at(0, low, 1), at(0, high, 1), at(0, high, -1)];
    tri(o, a, b, c, rgb);
    tri(o, a, c, d, rgb);
  }
  grid(o, STATIONS.length - 1, 1, (i, j) => {
    const u = STATIONS[i];
    return [at(u, deckAt(u), j ? -1 : 1), [0, 1, 0], TONES.deck];
  });
};
