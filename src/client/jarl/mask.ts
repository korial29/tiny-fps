// The Jarl's war mask (data/mask.ts): a skull forged of steel, netted out of its distance (field.ts) and painted by it, the bones
// worn light, the hollows near black; what is laid on it: seams, rivets, the jaw's hinge, scratches; the teeth (teeth.ts), the eyes.
import { mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { STUFF } from '../guards/data/stuff';
import { ease } from '../shape/ease';
import { vertex } from '../shape/emit';
import { tube } from '../shape/sweep';
import { along } from '../shape/vec';
import {
  GAZE,
  GAZE_LIGHT,
  GROOVES,
  HINGE,
  MASK,
  MASK_CALM,
  MASK_CELL,
  MASK_HOLES,
  MASK_HOLLOWS,
  MASK_ROOM,
  MASK_TEMPLES,
  RIVETS,
  SCRATCHES,
  SEAM,
} from './data/mask';
import { METAL, SKULL_BONE, SKULL_DEEP, SKULL_PLATE } from './data/paint';
import { MASK_JAWS } from './data/teeth';
import { carve, mass, net, wayOut } from './field';
import type { Field } from './field';
import { CUT, SEAM as SEAMS, mark, paced, stud } from './marks';
import { rows } from './teeth';

/** The heart of his eyes. */
const HOT: Vec3 = [2.6, 0.55, 0.4];
/** Their light on the sockets' floor. */
const LIT: Vec3 = [0.75, 0.05, 0.03];
/** The glow's layer: its colour as it is, whatever the light. */
const GLOW = -2;

const iron = mass(MASK);
const calm = mass(MASK.slice(0, MASK_CALM));
const holes = mass(MASK_HOLES);
const hollows = mass(MASK_HOLLOWS);
const temples = mass(MASK_TEMPLES);
const inside = mass(MASK_ROOM);
const faceplate: Field = (px, y, z) => {
  const x = Math.abs(px);
  const d = carve(carve(iron(x, y, z), hollows(x, y, z), 0.024), temples(x, y, z), 0.03);
  return carve(carve(d, holes(x, y, z), 0.008), inside(x, y, z), 0.004);
};

/** How far the eye's light is from `p`, none to all of it. */
const litAt = (p: Vec3) =>
  1 - Math.min(...GAZE.slice(1, 4).map(([q]) => Math.hypot(...sub(p, q)))) / GAZE_LIGHT;

/**
 * The steel at `p` facing `n`: bone, plate or hollow. Its layer goes from polished to matt with the dark, not at once: the line
 * between the two is then smooth across the cells, not their steps.
 */
const paint = (px: number, y: number, z: number, n: Vec3): [number[], number] => {
  const x = Math.abs(px);
  // Worn light where it stands out of the calm of the cranium or is bent the most.
  const bump = (faceplate(px - n[0] * 0.012, y - n[1] * 0.012, z - n[2] * 0.012) + 0.012) / 0.012;
  const bone = Math.min(1, 0.85 * ease(calm(x, y, z) / 0.016) + 0.7 * ease(1.4 * bump));
  // Dark where the steel round it shuts out the sky, and in the hollows.
  const shut = ease(1.1 - faceplate(px + n[0] * 0.03, y + n[1] * 0.03, z + n[2] * 0.03) / 0.03);
  const hollow = hollows(x, y, z);
  const deep = ease((0.014 - hollow) / 0.012);
  const hole = Math.min(holes(x, y, z), inside(x, y, z));
  const cut = (0.0065 - hole) / 0.005;
  const dark = Math.max(
    0.6 * shut,
    0.985 * deep,
    0.8 * ease((0.014 - temples(x, y, z)) / 0.022),
    0.7 * ease((0.016 - hole) / 0.011),
    ease(cut),
  );
  const rgb = mix(mix(SKULL_PLATE, SKULL_BONE, bone), SKULL_DEEP, dark);
  const matt = Math.min(1, Math.max(0, 2 * cut - 1, (0.006 - hollow) / 0.004));
  return [
    mix(rgb, LIT, 0.85 * ease(litAt([x, y, z])) * ease(cut * 2 - 1)),
    METAL + matt * (-1 - METAL),
  ];
};

/** `p` on the mask, and the way out of it there. */
const onto = (p: Vec3): [Vec3, Vec3] => {
  let n = wayOut(faceplate, p);
  for (let i = 0; i < 5; i++) {
    p = along(p, n, -faceplate(...p));
    n = wayOut(faceplate, p);
  }
  return [p, n];
};

/** A mark laid on the mask along `knots`; broader from further, or it would shimmer. */
const cut = (o: number[], knots: Vec3[], half: number, strips: typeof CUT, lod: number) =>
  mark(
    o,
    paced(knots, lod > 2 ? 0.006 : 0.014).map(onto),
    half * (lod > 2 ? 1 : 1.4),
    strips,
    lod > 2 ? 0.0009 : 0.0016,
  );

/** The other side's of `p`. */
const over = ([x, y, z]: Vec3, s: number): Vec3 => [s * x, y, z];

const forged = new Map<number, number[]>();
/** The mask alone, in the head's space: made once a level, not to be written over. */
export const maskPart = (lod: number): number[] => {
  let o = forged.get(lod);
  if (o) {
    return o;
  }
  forged.set(lod, (o = []));
  const m = net(faceplate, [0, -0.08, -0.25], [0.17, 0.42, 0.21], MASK_CELL[lod > 2 ? 3 : lod]);
  const tints = m.p.map((p, i) => paint(...p, m.n[i]));
  for (const i of m.t) {
    const [rgb, l] = tints[i];
    vertex(o, m.p[i], m.n[i], rgb, l);
  }
  rows(o, MASK_JAWS, lod);
  const sides = lod > 2 ? 9 : 5;
  for (const s of [1, -1]) {
    tube(
      o,
      GAZE.map(([p]) => over(p, s)),
      i => [GAZE[i][1]],
      sides,
      (_, i) => mix(STUFF.seam as Vec3, HOT, i % 4 ? 0.6 : 0),
      [0, 1, 0],
      false,
      GLOW,
    );
    // The lit seam over his ear.
    const [a, b, w] = SEAM;
    tube(
      o,
      [0, 0.1, 0.9, 1].map(k => mix(over(a, s), over(b, s), k) as Vec3),
      i => [i % 3 ? w : 0.001],
      5,
      () => STUFF.seam as Vec3,
      [0, 1, 0],
      false,
      GLOW,
    );
    if (lod) {
      for (const [knots, half] of GROOVES) {
        cut(o, knots.map(p => over(p, s)), half, SEAMS, lod); // prettier-ignore
      }
      for (const [p, r] of RIVETS) {
        stud(o, onto(over(p, s)), r, lod);
      }
      const [hinge, r] = HINGE;
      stud(o, onto(over(hinge, s)), r, lod, SKULL_PLATE, 0.35);
      const [p, n] = onto(over(hinge, s));
      stud(o, [along(p, n, 0.3 * r), n], r * 0.5, lod);
    }
  }
  for (const [knots, half] of SCRATCHES) {
    if (lod && (lod > 2 || half > 0.002)) {
      cut(o, knots, half, CUT, lod);
    }
  }
  return o;
};
