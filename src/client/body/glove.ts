import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { room } from '../verts';
import type { Out } from '../verts';
import type { Claws } from './fingers';
import { GROW_REACH, KEPT, TALON_STUB } from './data/glove';
import { shape } from './hand-shape';
import type { Built } from './hand-shape';

/**
 * A gloved hand at the wrist `end`: the fingers along `f`, the back of the hand along `u`, the thumb
 * toward `th` (unit vectors). `curl` runs from 0, a flat open hand with the fingers spread, to 1, a
 * fist. The palm is one tube that starts as the sleeve's cuff ends and spreads to the knuckles,
 * and each finger and the thumb one tube from there, bent at its joints: no solid meets another
 * in a line, and the normals are smooth all over. A tactical glove (the user, 2026-11-09: more
 * detail): fingerless from halfway along the middle phalanx, the bare tips in `bare` with a nail
 * each; a hard shell over the knuckles, a padded plate on the back, a strap round the wrist.
 */
export const hand = (
  out: Out,
  end: Vec3,
  f: Vec3,
  u: Vec3,
  th: Vec3,
  curl: number,
  tint: number[],
  point = 0,
  push = 0,
  to?: Vec3,
  bare = tint,
  /** 0 to 1: the thumb out of the fist to CUP, up the side of what the palm carries. */
  cup = 0,
  /** A near runner's hand: fewer sides, on the near sleeve's cuff, and none of the glove's small parts. */
  lite = false,
  /** The marine's: lit buttons on the strap round the wrist (WRIST_LIGHTS). */
  lights = false,
  /** The xeno's claws on the fingertips (Grip). */
  claws: Claws = false,
  /** Its size: the xeno's grows from the wrist over 4 cm, hers is smaller (hands()). */
  grow = 1,
  /** How far the fingers fan out, times an open hand's (phalanges()). */
  spread = 1,
  /** How far the fingers' last bones bend further, radians (phalanges()). */
  hook = 0,
  /** How far the little finger closes past the others toward a fist, 0 to 1, unhooked (an archer's draw). */
  little = 0,
  /** The ninja's glove (Grip's `kote`): its steel plate's layer. */
  kote?: number,
  /** A zombie's talons' length, 0 (none yet, his nails) to 1 (Grip's `talon`). */
  talon = 1,
  /** Only the hand without its claws, or only its claws (Grip's `part`). */
  part?: 'hand' | 'claws',
  /** The marine's in his own eyes: a fitted glove, its fingers of an even thickness (Grip's `fit`). */
  fit = false,
) => {
  // A hand is built in its own space, the same as long as nothing it is made of changes (a grip
  // held, the hand at rest): some ten thousand vertices that are then only carried to the wrist.
  // Its numbers to a billionth: a grip's curl eased onto its 0.9 wanders in its last bits frame
  // to frame, and every frame built the hand again.
  [curl, point, push, cup, little] = [curl, point, push, cup, little].map(tidy);
  to &&= to.map(tidy) as Vec3;
  // One of another size is a copy of the one of a man's size grown: the build is nearly all of the cost
  // (4 ms, 2026-12-13), so hers costs next to nothing once his is built.
  const key = `${claws} ${+lite} ${+lights} ${curl} ${point} ${push} ${to} ${cup} ${tint} ${bare} ${+(bare === tint)} ${spread} ${hook} ${little} ${kote} ${+fit}`;
  const make = () =>
    shape(
      curl,
      tint,
      point,
      push,
      to,
      bare,
      cup,
      lite,
      lights,
      claws,
      spread,
      hook,
      little,
      kote,
      undefined,
      fit,
    );
  const { v: m, claws: nails } =
    grow === 1
      ? built(key, make)
      : built(`${key} ${grow}`, () => grown(built(key, make), grow, !!claws));
  // Hand space (x toward the thumb, y the back, z toward the fingers), a point and a direction, to the world.
  // A growing talon is its full one drawn smaller about its root: no hand built for it.
  const size = TALON_STUB + (1 - TALON_STUB) * talon;
  const claw = part || talon < 1 ? nails : undefined;
  let o = out.length;
  const dst = room(out, (m.length / 10) * STRIDE);
  let n = 0;
  for (let i = 0; i < m.length; i += 10) {
    let x = m[i];
    let y = m[i + 1];
    let z = m[i + 2];
    if (claw) {
      while (n < claw.length && i >= claw[n].to) {
        n++;
      }
      const c = n < claw.length && i >= claw[n].from ? claw[n].at : undefined;
      if (c ? part === 'hand' : part === 'claws') {
        continue;
      }
      if (c) {
        x = c[0] + (x - c[0]) * size;
        y = c[1] + (y - c[1]) * size;
        z = c[2] + (z - c[2]) * size;
      }
    }
    const a = m[i + 3];
    const b = m[i + 4];
    const c = m[i + 5];
    dst[o] = end[0] + th[0] * x + u[0] * y + f[0] * z;
    dst[o + 1] = end[1] + th[1] * x + u[1] * y + f[1] * z;
    dst[o + 2] = end[2] + th[2] * x + u[2] * y + f[2] * z;
    dst[o + 3] = th[0] * a + u[0] * b + f[0] * c;
    dst[o + 4] = th[1] * a + u[1] * b + f[1] * c;
    dst[o + 5] = th[2] * a + u[2] * b + f[2] * c;
    dst[o + 6] = m[i + 6];
    dst[o + 7] = m[i + 7];
    dst[o + 8] = m[i + 9];
    dst[o + 9] = m[i + 8];
    o += STRIDE;
  }
  out.length = o;
};

/** A number to a billionth. */
const tidy = (x: number) => Math.round(x * 1e9) / 1e9;

/** How many are kept: KEPT, and what keepHands() adds. */
let kept = KEPT;

/**
 * Keeps `more` hands than KEPT: what a mode builds at load, which its match must not forget
 * (survival/warm.ts). 0 as its scene goes (play/entry.ts): some 0.4 MB each, no other game holds them.
 */
export const keepHands = (more: number): void => {
  kept = KEPT + more;
  forget();
};

/**
 * Forgets the hands used least lately until `room` more fit in `kept`: a Map goes in the order its
 * keys were set, and built() sets a hand again each time it is used. Forgotten all at once, as they
 * were, the own hands easing their grip (a new one a frame) took every runner's along, and the next
 * frame built them all again (2026-12-18).
 */
const forget = (room = 0) => {
  for (const key of BUILT.keys()) {
    if (BUILT.size + room <= kept) {
      return;
    }
    BUILT.delete(key);
  }
};

/** The hands built so far: a frame where only time moved builds none (the tests' eyes). */
export let shaped = 0;

/** The hand `key` in its own space, made by `make` the first time. */
const built = (key: string, make: () => Built): Built => {
  let m = BUILT.get(key);
  if (m) {
    // Last in the order: the latest used.
    BUILT.delete(key);
  } else {
    m = make();
    shaped++;
    forget(1);
  }
  BUILT.set(key, m);
  return m;
};

/** A copy of the hand `from` grown `k` times about the wrist, the origin here: with `claws`, from the wrist's cuff on. */
export const grown = (from: Built, k: number, claws: boolean): Built => {
  const v = from.v.slice();
  for (let i = 0; i < v.length; i += 10) {
    const t = claws ? Math.min(Math.hypot(v[i], v[i + 1], v[i + 2]) / GROW_REACH, 1) : 1;
    const g = 1 + (k - 1) * t * t * (3 - 2 * t);
    v[i] *= g;
    v[i + 1] *= g;
    v[i + 2] *= g;
  }
  // The claws' roots with them (a man's hand is grown all over).
  return { v, claws: from.claws.map(c => ({ ...c, at: c.at.map(x => x * k) as Vec3 })) };
};

/** The hands built in their own space, by what they are made of, the latest used last; the least used lately forgotten past `kept` (forget()). */
const BUILT = new Map<string, Built>();
