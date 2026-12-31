// The run-through played whole for its test and for tuning (glory/testing.ts), and what its test
// measures, on the skins as drawn: where the blade goes in and out of him, where the sole lands.
import { EXEC } from '../../../shared/constants/health';
import { nearest } from '../../../shared/maths/triangle';
import { kit } from '../../classes/kit';
import { STRIDE, add, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { solve } from '../../rig';
import { beast, body, skin } from '../../skin/pose';
import type { Skin } from '../../skin/lofts';
import { hunterPieces, placeHunterPart } from '../../soldier/hunter';
import { mark } from '../steel';
import { KIN, eyesOf, outsideOf } from '../testing';
import type { FoeRole, Shot } from '../testing';
import { STEEL } from './data/touch';
import { SKEWER } from './skewer';

const BOUT = { move: SKEWER, near: EXEC.REACH, hunter: false };
/** In his killer's eyes. */
export const eyes = (role: FoeRole, hits?: number, until?: number) =>
  eyesOf(BOUT, role, hits, until);
/** As the others see it. */
export const outside = (role: FoeRole, hits?: number, until?: number) =>
  outsideOf(BOUT, role, hits, until);

type Tri = [Vec3, Vec3, Vec3];
type Posed = Pick<ReturnType<typeof solve>, 'pos' | 'rot'>;
const WHITE = Array.from({ length: 256 }, () => [1, 1, 1]);
const cornered = (out: number[]): Tri[] =>
  Array.from({ length: out.length / STRIDE / 3 }, (_, t) =>
    [0, 1, 2].map(k => out.slice((3 * t + k) * STRIDE, (3 * t + k) * STRIDE + 3)),
  ) as Tri[];

/** The triangles of a skin in a pose that hang on joints `of` takes. */
const flesh = (s: Skin, at: Posed, of: (joint: number) => boolean): Tri[] => {
  const out: number[] = [];
  skin(out, s, at, WHITE);
  const on = (i: number) => of(s.j[2 * i + (s.w[i] < 0.5 ? 0 : 1)]);
  return cornered(out).filter((_, t) => [0, 1, 2].every(k => on(s.t[3 * t + k])));
};
const trunk = (joint: number) => joint <= J.CHEST;
/** The foe's trunk as drawn. */
export const trunkOf = ({ his }: Shot, role: FoeRole): Tri[] => {
  if (role !== 'hunter') {
    return flesh(role === 'xeno' ? beast(1) : body(1), his, trunk);
  }
  const out: number[] = [];
  const { pieces, bands } = hunterPieces(1, false);
  for (const p of pieces.filter(q => trunk(q.joint))) {
    placeHunterPart(out, p.vertices, his.pos[p.joint], his.rot[p.joint]);
  }
  for (const b of bands.filter(q => trunk(q.a) && trunk(q.b))) {
    kit.hunter.blendHunter(out, b, his.pos, his.rot);
  }
  return cornered(out);
};

/** Metres from `o` along `d` to each triangle it goes through. */
const cuts = (tris: Tri[], o: Vec3, d: Vec3): number[] =>
  tris
    .flatMap(([a, b, c]) => {
      const [u, v] = [sub(b, a), sub(c, a)];
      const p = cross(d, v);
      const det = dot(u, p);
      const s = sub(o, a);
      const q = cross(s, u);
      const [x, y, t] = [dot(s, p) / det, dot(d, q) / det, dot(v, q) / det];
      return Math.abs(det) > 1e-12 && x >= 0 && y >= 0 && x + y <= 1 ? [t] : [];
    })
    .sort((a, b) => a - b);

/** The blade in his trunk: how far off its mark it goes in, where on him, how much stands out of his back, and how long it is. */
export const run = (s: Shot, role: FoeRole) => {
  const [root, point] = s.blades;
  const long = Math.hypot(...sub(point, root));
  const d = unit(sub(point, root));
  const hits = cuts(trunkOf(s, role), root, d).filter(t => t > 0);
  const [spot] = mark(STEEL!, { ...s.his, kin: KIN[role] });
  const into = add(root, d.map(c => c * hits[0]) as Vec3);
  return {
    long,
    off: Math.hypot(...sub(into, spot)),
    clear: hits[0],
    out: long - hits.at(-1)!,
    deep: hits.at(-1)! - hits[0],
  };
};

/** Metres of his own body, but his hands, the blade goes through: from its root to its point. */
export const selfCut = ({ mine, blades: [root, point] }: Shot): number[] => {
  const d = sub(point, root);
  const limbs = flesh(body(1), mine, j => j !== J.HAND_L && j !== J.HAND_R);
  return cuts(limbs, root, d).filter(t => t > 0 && t < 1);
};

/** How far his right boot's sole is off the foe's trunk, metres, at its nearest. */
export const soleOff = (s: Shot, role: FoeRole): number => {
  const tris = trunkOf(s, role);
  const [o, q] = [s.mine.pos[J.FOOT_R], s.mine.rot[J.FOOT_R]];
  return Math.min(
    ...[0.04, -0.02, -0.08, -0.14].flatMap(z => {
      const p = add(o, turn(q, [0, -0.06, z]));
      return tris.map(t => {
        const [u, v, w] = nearest([...p, ...t.flat()], 0, 3, 6, 9, new Float64Array(3));
        const on = [0, 1, 2].map(i => u * t[0][i] + v * t[1][i] + w * t[2][i]);
        return Math.hypot(on[0] - p[0], on[1] - p[1], on[2] - p[2]);
      });
    }),
  );
};
