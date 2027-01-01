// The Hunter's body drawn on the runner's skeleton: his own pieces, bands, locks, cannon and wrist laser, whole or cut
// (soldier() in draw.ts).
import { KIND } from '../../shared/survival/crawler/data';
import { kit } from '../classes/kit';
import { glory } from '../glory/kit';
import { handOf } from '../gun/reload';
import { CANNON_MUZZLE } from '../hunter/constants';
import { DISC_DRAW } from '../hunter/data/disc';
import { repaint } from '../hunter/paint';
import type { Run } from '../hunter/paint';
import type { Blade } from '../katana/trail';
import { STRIDE, add } from '../mesh';
import { placed } from '../ragdoll/limbs';
import { seedOf } from '../ready/trunk';
import { JOINT as J, turn } from '../rig';
import { ease } from '../shape/ease';
import { REGION } from '../skin/head';
import { kindOf } from '../survival/crawler/kin';
import { strewn } from './arms';
import { RAW } from './common';
import {
  cannonOf,
  growing,
  hunterAt,
  hunterKey,
  hunterPieces,
  hunterTrail,
  placeHunterPart,
} from './hunter';
import type { HunterLod } from './hunter';
import { face, ofLimb } from './maimed';
import { streak } from './streak';
import { talonsOf } from './talons';
import type { Dress, Runner } from './types';

/** The Hunter of `d`, his body turned `yaw`, less the limbs `cuts`, which lie sunk by `sink`. */
export const huntsman = (
  d: Dress,
  yaw: number,
  sink: number,
  cuts?: NonNullable<Runner['cut']>[],
): void => {
  const { out, r, s, lod, gpu, rigid, colors, livery, picked, cover, blade } = d;
  const { p } = r;
  // His own bones carried by the runner's animated skeleton (hunterPose()), one rigid piece
  // on each: the gait, the blade's cuts and the falls move him as they move the marine.
  const detail = Math.min(lod, 1) as HunterLod;
  const joints = kit.hunter.hunterPose(s.pos, s.rot, [p.x, p.y, p.z], yaw, hunterAt);
  // The conquest's character picture alone shows him without his helmet (Look.bare).
  const bare = !!picked?.bare;
  // A zombie's talons on his own hands (hunter(), body/glove.ts 'hide-talon').
  const rig = hunterPieces(detail, kindOf(p.id) === KIND.ZOMBIE, cover, bare);
  r.gilt ??= [];
  // The uprising's leader: all his armour and the strips under his belt are painted, not two plates.
  const gold = !!picked?.gold;
  const own = { ...s, pos: joints };
  /** His pieces and bands on the joints that `has` takes, in the pose `at`. */
  const put = (at: Pick<typeof s, 'pos' | 'rot'>, has: (joint: number) => boolean) => {
    for (const band of rig.bands) {
      if (!has(band.a)) {
        continue;
      }
      const start = out.length;
      kit.hunter.blendHunter(out, band, at.pos, at.rot);
      const coat = gold && band.gilt ? ([0, (out.length - start) / STRIDE] as Run) : band.painted;
      if (livery.hunter && coat) {
        repaint(out, start, coat, livery.hunter);
      }
      if (band.gilt) {
        r.gilt!.push(start, out.length);
      }
    }
    if (rig.life && has(J.HEAD)) {
      // The locks hung, and the bare head's lids.
      const { hair, eyes, shut } = rig.life;
      const seed = seedOf(p.id);
      if (hair && at !== own) {
        // A head off its body: as sculpted.
        placeHunterPart(out, hair.vertices, at.pos[J.HEAD], at.rot[J.HEAD]);
      } else if (hair) {
        r.hair = kit.hunter.swung(hair, at.rot, r.hair, r.t, seed, [p.vx, p.vy, p.vz]);
        kit.hunter.drawHair(out, hair, at.pos, at.rot, r.hair);
      }
      if (eyes && shut) {
        const open = growing(eyes, shut, kit.hunter.lids(r.t, seed));
        placeHunterPart(out, open, at.pos[J.HEAD], at.rot[J.HEAD]);
      }
    }
    const hung =
      rig.skirt && has(J.PELVIS)
        ? kit.hunter.stripTurns(
            rig.skirt.strips,
            rig.skirt.thighs,
            at.rot,
            r.t,
            at === own ? r.skirt : undefined,
          )
        : undefined;
    if (at === own) {
      r.skirt = hung;
    }
    for (const piece of rig.pieces) {
      // A weapon in hand is drawn there, not where it is carried; one he has not found on a rack
      // is not on him at all (the user, 2026-11-26): the harpoon, the disc, the shoulder cannon.
      // Fallen out of a hand the twist left whole, the harpoon stays at his feet (loose.ts).
      if (
        !has(piece.joint) ||
        (piece.harpoon && (p.ammo < 0 || (!p.sided && (handOf(p) === 0 || strewn(r))))) ||
        (piece.disc &&
          ((p.rifle ?? -1) < 0 || (p.rifled && r.disc >= DISC_DRAW.grab) || !!p.clip)) ||
        (piece.cannon && (p.rail ?? -1) < 0)
      ) {
        continue;
      }
      if (piece.cannon) {
        const [hinge, q] = cannonOf(at.pos[J.CHEST], at.rot[J.CHEST], p, r.cannon);
        rigid(
          hunterKey(detail, piece, cover, bare),
          hinge,
          q,
          (o, position, rotation) => placeHunterPart(o, piece.vertices, position, rotation),
          1,
          true,
        );
        // Its shots are seen to leave from its muzzle (combat.ts gun()).
        if (r.cannon > 0) {
          const m = add(hinge, turn(q, CANNON_MUZZLE));
          r.tip = [m[0] - p.x, m[1] - p.y, m[2] - p.z];
        }
        continue;
      }
      if (piece.blades && r.sheath) {
        // On their way into the bracer or out of it; in it, there is nothing to see.
        if (r.sheath < 1) {
          kit.hunter.slideBlades(out, at.pos, at.rot, detail, 1 - 0.92 * ease(r.sheath));
        }
        continue;
      }
      // A strip under the belt hangs on its hinge, swung out of a thigh's way (stripTurns());
      // a knee cap rides on the bent knee.
      const [on, q] =
        piece.strip && hung
          ? kit.hunter.stripSwing(piece.strip, at.pos[J.PELVIS], at.rot[J.PELVIS], hung)
          : piece.knee
            ? kit.hunter.kneeCap(piece.joint, at.pos, at.rot)
            : [at.pos[piece.joint], at.rot[piece.joint]];
      const start = out.length;
      const long = talonsOf(r);
      if (piece.stub && long < 1) {
        // A rising zombie's talons: grown frame by frame, no mesh made for it.
        placeHunterPart(out, growing(piece.stub, piece.vertices, long), on, q);
        continue;
      }
      rigid(
        hunterKey(detail, piece, cover, bare),
        on,
        q,
        (o, position, rotation) => placeHunterPart(o, piece.vertices, position, rotation),
        1,
        true,
        piece.thin,
        piece.gilt,
      );
      const coat =
        gold && (piece.gilt || piece.strip)
          ? ([0, piece.vertices.length / STRIDE] as Run)
          : piece.painted;
      if (livery.hunter && coat) {
        if (gpu) {
          gpu[gpu.length - 1].c = { rgb: livery.hunter, run: coat };
        } else {
          repaint(out, start, coat, livery.hunter);
        }
      }
    }
  };
  // His wrist laser on the right forearm, once found on a rack.
  if ((p.flak ?? -1) >= 0 && !cuts?.some(c => ofLimb(J.FOREARM_R, c.limb))) {
    const [hand, q] = [joints[J.HAND_R], s.rot[J.FOREARM_R]];
    for (const [key, vertices, at, turned] of kit.hunter.repeaterPieces(
      hand,
      q,
      lod > 2 ? 2 : detail,
      r.laser,
      r.repeating ? r.since : Infinity,
    )) {
      rigid(
        key,
        at,
        turned,
        (o, position, rotation) => placeHunterPart(o, vertices, position, rotation),
        1,
        true,
      );
    }
    if (r.repeating) {
      const up = r.fired;
      const [at, by] = up
        ? [kit.hunter.hunterPose(up[0], up[1], [p.x, p.y, p.z], yaw)[J.HAND_R], up[1][J.FOREARM_R]]
        : [hand, q];
      const m = kit.hunter.repeaterMuzzle(at, by, r.laser);
      r.tip = [m[0] - p.x, m[1] - p.y, m[2] - p.z];
    }
  }
  // Less the limbs cut off (limbs.ts), each cut closed by a face; the limbs lie where they fell.
  put(own, j => !cuts?.some(c => ofLimb(j, c.limb)));
  for (const c of cuts ?? []) {
    const color = c.eaten || c.raw || r.rest ? RAW : colors[REGION.CAP];
    c.at = face(out, c.limb, own, color);
    if (!c.eaten) {
      const lying = placed(c, sink);
      put(lying, j => ofLimb(j, c.limb));
      face(out, c.limb, lying, color, true);
    }
  }
  const slid = (r.glory?.killer && glory.slid?.(r.glory)) || 1;
  if (slid > 1) {
    // A glory kill's blades slide out farther than a fight's, which are part of his arm.
    kit.hunter.slideBlades(out, joints, s.rot, detail, slid);
  }
  if (blade && !p.down) {
    const at = (by: typeof s) => {
      const own = by === s ? joints : kit.hunter.hunterPose(by.pos, by.rot, [p.x, p.y, p.z], yaw);
      return hunterTrail.map(e => add(own[J.FOREARM_R], turn(by.rot[J.FOREARM_R], e))) as Blade;
    };
    streak(r, s, at, !!r.halt);
  }
};
