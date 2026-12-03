// The ninja's weapon in his hand (the user, 2026-11-30), in the gun's grip as the hand holds it:
// the yumi upright, drawn as he holds FIRE, an arrow on its string while one is nocked; the
// bo-shuriken of the volley fanned in the fingers; a kunai point forward; a shuriken lying in
// the fingers.
import { CHARGE_TICKS } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { place } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { arrow, bowSight, kunai, shuriken, smokeBomb, spikes, yumi } from './arms';
import type { Lod } from './arms';
import type { Hold } from './pose';
import { THROWN } from './throw';
import type { Throw } from './throw';

/**
 * How much larger the weapons to throw are in the own hand than in another's (the user, 2026-12-03:
 * the kunai a third of the view's width, as the knife of the video), by heldNinja()'s kind: 2 the
 * bo-shuriken, 3 the kunai, 4 the shuriken. Seen from the eye at arm's length their true size read
 * as toys; the thrown ones keep theirs.
 */
export const OWN_SIZE: Record<number, number> = { 2: 1.6, 3: 1.6, 4: 1.4 };

/** The own arrow's thickness in the first-person view, against its length. */
const THIN: Vec3 = [0.5, 0.5, 1];

/**
 * The yumi's frame in a hand along `axes`: a bow is held upright whatever the hand's roll (the gun
 * hangs muzzle down at rest), facing where the hand points over the ground, or its up when it
 * points at the ground.
 */
const upright = ([, u, f]: [Vec3, Vec3, Vec3]): [Vec3, Vec3, Vec3] => {
  const level = Math.hypot(f[0], f[2]) > 0.3 ? f : u;
  const n = Math.hypot(level[0], level[2]) || 1;
  const h: Vec3 = [level[0] / n, 0, level[2] / n];
  return [[-h[2], 0, h[0]], [0, 1, 0], h];
};

/**
 * Appends the weapon of `kind` (the gun's kinds: 0 the yumi, 2 the bo-shuriken, 3 the kunai; 4 the
 * shuriken, the pistol's slot) held at `at` along `axes` [right, up, forward], as `p` has it.
 */
export const heldNinja = (
  out: Out,
  at: Vec3,
  axes: [Vec3, Vec3, Vec3],
  kind: number,
  p?: PlayerState,
  /** 2 in the own hand, 1 or 0 in another's (soldier.ts). */
  lod: Lod = 2,
  /** The yumi where his hands hold it (ninja/pose.ts), seen by the others. */
  hold?: Hold,
  /** The throw under way (throw.ts): the weapon leaves the hand at its release, the end of the wind-up. */
  th?: Throw,
) => {
  const gone = !!th?.gone;
  const size = lod == 2 ? (OWN_SIZE[kind] ?? 1) : 1;
  // Ammunition is spent at the release (shared/ninja/throw.ts): until then the count has it.
  const still = th?.before ? 1 : 0;
  if (kind == 0) {
    // Drawn with the charge, an arrow on the string while one is nocked.
    const draw = Math.min(1, (p?.charge ?? 0) / CHARGE_TICKS);
    place(
      out,
      yumi(lod, draw, !!p?.mag && hold?.arrow === undefined),
      hold?.at ?? at,
      hold?.axes ?? upright(axes),
      [0, 0, 0],
      1,
    );
    if (hold?.arrow) {
      // Seen from the eye, its shaft thinner: near the cheek it would fill the view.
      place(out, arrow(lod), hold.arrow.at, hold.arrow.axes, [0, 0, 0], THIN);
    }
    if (hold?.sight) {
      place(out, bowSight(lod, hold.sight), hold.at, hold.axes, [0, 0, 0], 1);
    }
  } else if (kind == 2 && (p?.cap ?? 1) > 0) {
    // The volley in hand (`cap`), fanned between the thumb and the fingers, points forward.
    place(out, spikes(lod, Math.min(p?.cap ?? 3, 3)), at, axes, [0, 0.012, 0], size);
  } else if (kind == 3 && th?.kind == THROWN.SMOKE && (still || gone)) {
    // The smoke bomb in place of the kunai until it leaves, then the hand empty until it is back.
    if (still) {
      // Larger in another's hand, where it would not read at its size.
      place(out, smokeBomb(lod), at, axes, [0, 0.02, 0.03], lod < 2 ? 1.6 : 1);
    }
  } else if (kind == 3 && !gone) {
    place(out, kunai(lod), at, axes, [0, 0.005, 0], size);
  } else if (kind == 4 && (p?.sideMag ?? 1) > 0 && !gone) {
    // Between the thumb and the fingers, its face toward the look.
    place(out, shuriken(lod), at, axes, [0, 0.03, 0.05], size);
  }
};
