// The ninja's weapon in his hand (the user, 2026-11-30), in the gun's grip as the hand holds it:
// the yumi upright, drawn as he holds FIRE, an arrow on its string while one is nocked; a bomb in
// the palm, its fuse burning; a shuriken lying in the fingers. The kusarigama is kusarigama/draw.ts's.
import { CHARGE_TICKS } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { place } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { arrow, bowSight, shuriken, yumi } from './arms';
import type { Lod } from '../shape/cache';
import { burning, fuseOf } from './bomb/fuse';
import { bomb, smokeBomb } from './bomb/model';
import { SWITCH } from './bomb/motions';
import { chargeOf } from './eased';
import type { Hold } from './pose';
import { THROWN } from './throw';
import type { Throw } from './throw';

/**
 * How much larger the shuriken is in the own hand than in another's (the user, 2026-12-03): seen
 * from the eye at arm's length its true size read as a toy; the thrown ones keep theirs.
 */
const OWN_SIZE = 1.4;
/** How much larger the bomb is in the hand of a runner seen from afar. */
const FAR_SIZE = 1.35;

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
 * Appends the weapon of `kind` (the gun's kinds: 0 the yumi, 3 the bombs; 4 the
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
  /** The body's clock (s): the fuse's sparks. */
  clock = 0,
) => {
  const gone = !!th?.gone;
  if (kind == 0) {
    // Drawn with the charge, an arrow on the string while one is nocked.
    const draw = hold?.draw ?? Math.min(1, (p ? chargeOf(p) : 0) / CHARGE_TICKS);
    place(
      out,
      yumi(lod, draw, !!p?.mag && hold?.arrow === undefined),
      hold?.at ?? at,
      hold?.axes ?? upright(axes),
      [0, 0, 0],
      hold?.size ?? 1,
    );
    if (hold?.arrow) {
      // Seen from the eye, its shaft thinner: near the cheek it would fill the view.
      // Thinner and shorter in the own view (view.ts VIEW.thin, SHAFT): its head just past the riser.
      const [wide, long] = [hold.arrow.width ?? 1, hold.arrow.size ?? 1];
      place(out, arrow(lod), hold.arrow.at, hold.arrow.axes, [0, 0, 0], [wide, wide, long]);
    }
    if (hold?.sight) {
      place(out, bowSight(lod, hold.sight, hold.size ?? 1), hold.at, hold.axes, [0, 0, 0], 1);
    }
  } else if (kind == 3 && !gone) {
    const size = lod ? 1 : FAR_SIZE;
    if (th?.kind == THROWN.SMOKE && th.before && th.since > SWITCH) {
      place(out, smokeBomb(lod), at, axes, [0, 0, 0], size);
    } else if (!p || p.clip || p.reload) {
      // With none left the hand comes up empty.
      place(out, bomb(lod), at, axes, [0, 0, 0], size);
      burning(out, fuseOf(at, axes, size), clock, lod, size);
    }
  } else if (kind == 4 && (p?.sideMag ?? 1) > 0 && !gone) {
    // Between the thumb and the fingers, its face toward the look.
    place(out, shuriken(lod), at, axes, [0, 0.03, 0.05], lod == 2 ? OWN_SIZE : 1);
  }
};
