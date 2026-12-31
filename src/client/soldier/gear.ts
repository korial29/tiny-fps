import { KIND } from '../../shared/survival/crawler/data';
import { crawled, kindOf } from '../survival/crawler/kin';
import { PAD } from '../armor/regions/colours';
import { COVER } from '../armor/regions/types';
import { kindOf as kindGun } from '../gun/kinds';
import { WHITE } from '../armor/regions/table';
import { helmetOn } from '../armor/rank/helmet';
import { hachiganeOn } from '../armor/rank/hachigane';
import { cigar, smokes } from './cigar';
import { HEAD_SCALE, cutOf, styleOf } from '../hair/constants';
import { hair, sway } from '../hair/assemble';
import { helm } from '../helmet/helm';
import { helmet } from '../helmet/assembly';
import { CUP_F, crotch, hose, pack } from './pack';
import { JOINT as J } from '../rig';
import { tressOf } from '../skin/head';
import { dissolve } from './grasp';
import type { Dress } from './types';
import { kit } from '../classes/kit';
import { glory } from '../glory/kit';

/** What is worn on the body: the hair, the cigar, the pads, the mask, the helmet, the pack and the crotch plate. */
export const gear = (d: Dress) => {
  const {
    out,
    r,
    s,
    top,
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
    ranked,
    cover,
    dictator,
    guarded,
  } = d;
  // A ranked marine's combat helmet (armor/rank/): not under a space helmet, which wins.
  const helmed = !!top && !!ranked?.helmet && !helmets && !ninja && !isHunter;
  // The ninja's is a steel plate on a band over his brow (armor/rank/hachigane.ts).
  const banded = !!top && !!ranked?.helmet && !helmets && ninja;
  const { p } = r;
  /** The piece just placed is of the rank's armour: gilt on a champion (Draw.g). */
  const gilt = () => {
    if (gpu?.length) {
      gpu[gpu.length - 1].g = true;
    }
  };
  // The hair, hers or the cut a man picked, on the head while it is on them; tucked in under a
  // helmet or the ninja's hood. Not the Dictator's nor his guards', who share the man's body.
  const style = build
    ? styleOf(p.id, picked)
    : dictator || guarded
      ? undefined
      : cutOf(picked);
  if (top && style !== undefined && !helmets && !helmed && !ninja && !xeno && !isHunter) {
    const from = out.length;
    hair(
      out,
      top.pos[J.HEAD],
      top.rot[J.HEAD],
      style,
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
  const masked = kindOf(p.id) === KIND.ZOMBIE || crawled(p);
  const tossed = glory.falling?.(r.glory, s.pos[J.HEAD], s.rot[J.HEAD]);
  if (
    smokes({
      ...{ lod, build, helmets, ninja, xeno, isHunter, down: p.down > 0 || masked, dictator },
      noCigar: r.noCigar || guarded || (!!glory.spat?.(r.glory) && !tossed),
    })
  ) {
    const from = out.length;
    const fine = lod > 2;
    const [at, q] = tossed ?? [s.pos[J.HEAD], s.rot[J.HEAD]];
    rigid(`cigar ${fine}`, at, q, (o, a, q) => cigar(o, a, q, fine));
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  // The ninja's pads; the marine's shoulder bells, which come with his shoulder pads.
  // Not on a guard, whose pauldrons are his own (guards/).
  if (plated && cover & COVER.ARMS && !guarded) {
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
      // No collar on the ninja: the cloth round his neck (shinobi.ts; the user, 2026-12-25).
      true,
      lod > 2,
      kindGun(p) == 3,
    );
    // And so are the bells and the pads, gilt on a champion too.
    gpu?.forEach((d, i) => i >= n0 && (d.w = d.g = true));
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  if (top && ninja && !helmets) {
    const from = out.length;
    if (gpu) {
      // Hers is his, smaller.
      rigid(
        `mask ${livery.sign} ${!lod} ${lod > 2}`,
        top.pos[J.HEAD],
        top.rot[J.HEAD],
        (o, a, q) => kit.ninja.mask(o, a, q, 0, livery.sign, !lod, PAD, lod > 2),
        build ? HEAD_SCALE : 1,
      );
    } else {
      kit.ninja.mask(out, top.pos[J.HEAD], top.rot[J.HEAD], build, livery.sign, !lod, PAD, lod > 2);
    }
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  // The helmet is on the head: not on one a katana cut has taken off.
  if (top && helmets) {
    if (build) {
      // Hers is another helmet, with no hose: told from his at a glance.
      rigid(
        `helm ${color} ${lod}`,
        top.pos[J.HEAD],
        top.rot[J.HEAD],
        (o, a, q) => helm(o, a, q, color, lod),
        1,
        true,
      );
    } else {
      rigid(
        `helmet ${color} ${lod}`,
        top.pos[J.HEAD],
        top.rot[J.HEAD],
        (o, a, q) => helmet(o, a, q, color, lod),
        1,
        true,
      );
      // It hangs from the chest: cut with the neck.
      if (top === s) {
        hose(out, top.pos[J.HEAD], top.rot[J.HEAD], s.pos[J.CHEST], s.rot[J.CHEST], lod);
      }
    }
  }
  if (banded) {
    const fine = Math.min(lod, 2);
    rigid(
      `hachigane ${fine}`,
      top.pos[J.HEAD],
      top.rot[J.HEAD],
      (o, a, q) => hachiganeOn(o, a, q, fine),
      build ? HEAD_SCALE : 1,
      true,
    );
    gilt();
  }
  if (helmed) {
    const fine = Math.min(lod, 2);
    rigid(
      `combat ${fine} ${plate ?? WHITE} ${build ? 1 : 0}`,
      top.pos[J.HEAD],
      top.rot[J.HEAD],
      (o, a, q) => helmetOn(o, a, q, plate ?? WHITE, fine, build),
      build ? HEAD_SCALE : 1,
      true,
    );
    gilt();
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
  if (armored && cover & COVER.LEGS) {
    rigid(
      `crotch ${plate} ${build}`,
      s.pos[J.PELVIS],
      s.rot[J.PELVIS],
      (o, a, q) => crotch(o, a, q, plate, build ? CUP_F : 1),
      1,
      true,
    );
    gilt();
  }
};
