// Small arcs crawling over the Tesla gun's copper coils while its bolt is out, and jumping to the
// glove on its front grip (the user, 2026-12-12: the gun must feel powerful). Model space, as arc().
import { LEHMER, lehmer } from '../../shared/maths/rng';
import { TAU } from '../../shared/physics';
import { arcing } from './paint';
import { tube } from './loft';
import type { Station } from './loft';
import { FOREGRIP, axisY } from './railgun';
import { COILS, CRAWL } from './data/crawl';

/**
 * The arcs over the coils at the time `t` (s), `k` hard (tesla/tremor.ts strainOf(), 1 at the first
 * touch): 1 to CRAWL.most of them, each a spiral round the coils' rims over part of a turn, a new
 * shape CRAWL.rate times a second; past CRAWL.jump, one leaps from the first coil to the glove on
 * the front grip.
 */
export const crawl = (t: number, k: number): number[] => {
  const out: number[] = [];
  if (k <= 0) {
    return out;
  }
  const beat = Math.floor(t * CRAWL.rate);
  const next = lehmer((beat % 9973) + 1);
  const rnd = () => (next() / LEHMER) * 2 - 1;
  const n = Math.min(CRAWL.most, 1 + Math.floor(k * (0.8 + 0.4 * rnd())));
  const [from, to] = [COILS[0] - 0.012, COILS[COILS.length - 1] + 0.012];
  for (let j = 0; j < n; j++) {
    // Round the rims, a little out from them, from one coil on to the next.
    const f0 = from + (to - from) * (0.5 + 0.5 * rnd()) * 0.7;
    const a0 = TAU * rnd();
    const turn = (0.6 + 0.4 * rnd()) * Math.PI * (rnd() > 0 ? 1 : -1);
    const st: Station[] = [];
    for (let i = 0; i <= CRAWL.steps; i++) {
      const s = i / CRAWL.steps;
      const a = a0 + turn * s;
      const r = CRAWL.rim + Math.abs(rnd()) * CRAWL.jag;
      const f = f0 + CRAWL.along * s;
      const w = i && i < CRAWL.steps ? CRAWL.wide : 0;
      st.push([f, axisY(f) + Math.sin(a) * r, w, w, Math.cos(a) * r]);
    }
    tube(out, st, 3, arcing);
  }
  if (k > CRAWL.jump && rnd() > 0.2) {
    // From the first coil's rim under the barrel down to the back of the glove on the front grip.
    const [f0, f1] = [COILS[0] - 0.012, -FOREGRIP[2]];
    const side = rnd() > 0 ? 1 : -1;
    const st: Station[] = [];
    for (let i = 0; i <= CRAWL.steps; i++) {
      const s = i / CRAWL.steps;
      const f = f0 + (f1 - f0) * s;
      const y = axisY(f) - CRAWL.rim * (1 - s) + (CRAWL.glove[1] - axisY(f)) * s * s;
      const x = side * (CRAWL.rim * 0.7 * (1 - s) + CRAWL.glove[0] * s);
      const j = i && i < CRAWL.steps ? CRAWL.jag * 2 : 0;
      const w = i && i < CRAWL.steps ? CRAWL.wide : 0;
      st.push([f + rnd() * j, y + rnd() * j, w, w, x + rnd() * j]);
    }
    tube(out, st, 3, arcing);
  }
  return out;
};
