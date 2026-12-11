import { armor } from './wear';
import { rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';

/** The skin at rest drawn, then the armour cut out of it: [the skin's floats, the armour's]. */
export const draw = (lod: number, build = 0) => {
  const out: number[] = [];
  const s = body(lod, build);
  skin(
    out,
    s,
    solve(rest([0, 0, 0], 0, build)),
    palette([0.9, 0.2, 0.1], undefined, undefined, true),
  );
  const n = out.length;
  armor(out, 0, s);
  return [out.slice(0, n), out.slice(n)];
};
