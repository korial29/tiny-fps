import { LIMB } from '../../shared/types';
import { KIND } from '../../shared/survival/crawler/data';
import { kindOf } from '../survival/crawler/kin';
import { PAD } from '../armor/regions/colours';
import { cigar, smokes } from './cigar';
import { HEAD_SCALE, styleOf } from '../hair/constants';
import { hair, sway } from '../hair/assemble';
import { helm } from '../helmet/helm';
import { helmet } from '../helmet/assembly';
import { CUP_F, crotch, hose, pack } from './pack';
import { JOINT as J } from '../rig';
import { tressOf } from '../skin/head';
import { dissolve } from './grasp';
import type { Dress } from './types';
import { kit } from '../classes/kit';

/** What is worn on the body: her hair, the cigar, the pads, the mask, the helmet, the pack and the crotch plate. */
export const gear = (d: Dress) => {
  const {
    out,
    r,
    s,
    lod,
    gpu,
    rigid,
    k,
    color,
    build,
    picked,
    ninja,
    xeno,
    isHunter,
    helmets,
    plated,
    armored,
    plate,
    livery,
  } = d;
  const { p } = r;
  // Her hair, on her head while it is on her; tucked in under a helmet or the ninja's hood.
  if (build && !helmets && !ninja && !xeno && !isHunter && r.cut?.limb !== LIMB.HEAD) {
    const from = out.length;
    hair(
      out,
      s.pos[J.HEAD],
      s.rot[J.HEAD],
      styleOf(p.id, picked),
      tressOf(p.id, picked),
      lod,
      sway(r.gait.phase, Math.hypot(p.vx, p.vz), r.t),
      r.t,
      gpu,
    );
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  // The man's cigar, not on a far runner: not under a helmet or the ninja's guard, and it drops
  // when he goes down (lying face down, it would go through the roof) or a survival crawler wraps
  // his face or rides his zombie's head (it would go through its belly, survival/crawler/grip.ts).
  const masked =
    kindOf(p.id) === KIND.ZOMBIE ||
    (!!p.lock && p.foe !== undefined && kindOf(p.foe) === KIND.CRAWLER);
  if (smokes({ lod, build, helmets, ninja, xeno, isHunter, down: p.down > 0 || masked })) {
    const from = out.length;
    const fine = lod > 2;
    rigid(`cigar ${fine}`, s.pos[J.HEAD], s.rot[J.HEAD], (o, a, q) => cigar(o, a, q, fine));
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  // The ninja's pads and collar; the marine's shoulder bells.
  if (plated) {
    const from = out.length;
    const n0 = gpu?.length ?? 0;
    kit.ninja.pads(
      out,
      s,
      build,
      ninja ? PAD : (plate ?? [0.85, 0.86, 0.88]),
      !ninja,
      livery.accent,
      !lod,
      gpu,
      false,
      lod > 2,
    );
    // And so are the bells and the pads.
    gpu?.forEach((d, i) => i >= n0 && (d.w = true));
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  if (ninja && !helmets && r.cut?.limb !== LIMB.HEAD) {
    const from = out.length;
    if (gpu) {
      // Hers is his, smaller.
      rigid(
        `mask ${livery.sign} ${!lod} ${lod > 2}`,
        s.pos[J.HEAD],
        s.rot[J.HEAD],
        (o, a, q) => kit.ninja.mask(o, a, q, 0, livery.sign, !lod, PAD, lod > 2),
        build ? HEAD_SCALE : 1,
      );
    } else {
      kit.ninja.mask(out, s.pos[J.HEAD], s.rot[J.HEAD], build, livery.sign, !lod, PAD, lod > 2);
    }
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  // The helmet is on the head: not on one a katana cut has taken off.
  if (helmets && r.cut?.limb !== LIMB.HEAD) {
    if (build) {
      // Hers is another helmet, with no hose: told from his at a glance.
      rigid(
        `helm ${color} ${lod}`,
        s.pos[J.HEAD],
        s.rot[J.HEAD],
        (o, a, q) => helm(o, a, q, color, lod),
        1,
        true,
      );
    } else {
      rigid(
        `helmet ${color} ${lod}`,
        s.pos[J.HEAD],
        s.rot[J.HEAD],
        (o, a, q) => helmet(o, a, q, color, lod),
        1,
        true,
      );
      hose(out, s.pos[J.HEAD], s.rot[J.HEAD], s.pos[J.CHEST], s.rot[J.CHEST], lod);
    }
  }
  // The life support pack on the back of a space suit.
  if (helmets) {
    rigid(
      `pack ${color} ${lod}`,
      s.pos[J.CHEST],
      s.rot[J.CHEST],
      (o, a, q) => pack(o, a, q, color, lod),
      1,
      true,
    );
  }
  if (armored) {
    rigid(
      `crotch ${plate} ${build}`,
      s.pos[J.PELVIS],
      s.rot[J.PELVIS],
      (o, a, q) => crotch(o, a, q, plate, build ? CUP_F : 1),
      1,
      true,
    );
  }
};
