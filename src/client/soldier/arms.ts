import { HEAT_MAX } from '../../shared/constants/guns';
import { stowed } from '../body/motion';
import { axes, grip, handOf, span, swapOf } from '../gun/reload';
import { cellsOf, held, tip } from '../gun/held';
import { kindOf } from '../gun/kinds';
import { cycleOf } from '../gun/rocket/cycle';
import { discOpen, drawDisc } from '../hunter/disc';
import { drawHarpoon, harpoonFeed } from '../hunter/harpoon/draw';
import { PARRY_IN } from '../katana/poses';
import { cutting } from '../katana/progress';
import { ends as swordEnds, held as sword } from '../katana/sword';
import { add } from '../mesh';
import { gripOf } from '../ninja/grip';
import { heldNinja } from '../ninja/held';
import { drawHook } from '../ninja/kusarigama/draw';
import { letGo, throwOf } from '../ninja/throw';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';

import { ease } from './carry';
import { driving } from './grasp';
import { hunterAt } from './hunter';
import type { HunterLod } from './hunter';
import type { Dress } from './types';
import { THROWN } from '../ninja/wind';
import { DISC_DRAW, DISC_HOLD } from '../hunter/data/disc';

/** The katana or the gun in his right hand, and where its shots leave from (r.tip). */
export const armed = (d: Dress) => {
  const { out, r, s, lod, gpu, isHunter, ninja, blade, carry } = d;
  const { p } = r;
  if (blade) {
    if (!isHunter) {
      sword(out, s.pos[J.HAND_R], s.rot[J.HAND_R], Math.min(lod, 1), r.t, 1, 1, 0, gpu);
      const [base, tip] = swordEnds(s.pos[J.HAND_R], s.rot[J.HAND_R]);
      r.trail.mark(base, tip, cutting(r.prog) || (r.parry >= 0 && r.parry < 2 * PARRY_IN));
    }
  } else if (
    !p.fists &&
    (p.railed
      ? !stowed(p)
      : p.ammo >= 0 || p.rifled || p.flaked || p.rocketed || (ninja && !!p.sided)) &&
    !p.down &&
    !driving(r) &&
    r.pum === undefined
  ) {
    // A swap shows: the battery or the capsule out and in, the glow off until it is.
    const sp = swapOf(p);
    if (r.hook) {
      drawHook(out, s, r.hook.beat, Math.min(lod, 1) as 0 | 1, r.hook.turn, r.hook.lean);
    } else if (ninja && !p.railed) {
      // The ninja's own weapons (the user, 2026-11-30), in the gun's grip.
      const q = s.rot[J.HAND_R];
      // A bomb lies in the palm (ninja/grip.ts).
      const [at, ax] = p.rifled
        ? gripOf(THROWN.BOMB, s.pos[J.HAND_R], q)
        : [grip(s.pos[J.HAND_R], q), axes(q) as [Vec3, Vec3, Vec3]];
      heldNinja(
        out,
        at,
        ax,
        p.sided ? 4 : kindOf(p),
        p,
        Math.min(lod, 1) as 0 | 1,
        r.hold,
        throwOf(p, r.wind),
        r.t,
      );
    } else if (isHunter && p.rifled && (p.clip || r.disc < DISC_DRAW.grab)) {
      // His disc is out: the hand is empty until it comes back (gun.ts DISK_LOST). Or still on
      // his belt, the hand going to it (DISC_DRAW).
    } else if (isHunter && p.rifled) {
      // The disc held by its hub (the user, 2026-11-23): the palm on the hub, the disc beyond the
      // palm, its face along the back of the hand (axes()' right).
      const q = s.rot[J.HAND_R];
      const [ax, up, fwd] = axes(q);
      const at = grip(s.pos[J.HAND_R], q);
      const hold = [0, 1, 2].map(i => fwd[i] * DISC_HOLD[0] - ax[i] * DISC_HOLD[1]) as Vec3;
      drawDisc(out, add(at, hold), fwd, up, ax, 1, discOpen(r.disc));
    } else if (isHunter && handOf(p) === 0 && !p.sided) {
      // In his own hand (hunterPose()), which is not where the runner's smaller arm ends.
      const q = s.rot[J.HAND_R];
      drawHarpoon(
        out,
        Math.min(lod, 1) as HunterLod,
        grip(hunterAt[J.HAND_R] ?? s.pos[J.HAND_R], q),
        axes(q),
        0.82,
        1,
        !!p.mag || sp >= 0,
        harpoonFeed(sp),
        gpu,
      );
    } else {
      held(
        out,
        s.pos[J.HAND_R],
        s.rot[J.HAND_R],
        Math.min(lod, 1),
        1,
        undefined,
        0,
        kindOf(p),
        r.t,
        {
          swap: sp,
          // The flak shotgun has no light to put out through a reload.
          light: sp < 0 || p.flaked ? 1 : 1 - ease(span(sp, 0.1, 0.2)),
          cells: cellsOf(p),
          heat: (p.heat ?? 0) / HEAT_MAX,
          hot: p.hot,
          id: p.id,
          floor: p.ground ? p.y : undefined,
          vel: [p.vx, p.vy, p.vz],
          carry,
          flak: p.flak,
          drum: lod && p.rocketed ? cycleOf(p) : undefined,
          list: gpu,
          skin: isHunter && !!p.sided,
          shots: p.mag,
        },
      );
    }
    if (p.railed || p.rifled || p.flaked || p.rocketed) {
      const q = s.rot[J.HAND_R];
      const m = tip(grip(s.pos[J.HAND_R], q, kindOf(p)), axes(q, kindOf(p)), kindOf(p));
      // The kusarigama's chain leaves from his left fist, a bomb from where his hand will let it go.
      const from = r.hook?.fist ?? (ninja && p.rifled ? letGo(p, s.pos[J.HEAD], r.wind.kind) : m);
      r.tip = [from[0] - p.x, from[1] - p.y, from[2] - p.z];
    }
  }
};
