import { HEAT_MAX } from '../../shared/constants/guns';
import { GROW, GROW_LATE } from '../body/data/draw';
import { clamp } from '../../shared/maths/clamp';
import { axes, grip, handOf, span, swapOf } from '../gun/reload';
import { cellsOf, held, tip } from '../gun/held';
import { kindOf } from '../gun/kinds';
import { COVER } from '../armor/regions/types';
import { glory } from '../glory/kit';
import { sabred } from '../gladius/bearer';
import { wornBracelet } from '../gladius/bracelet';
import { dying, lodAt, sabre, shieldOut } from '../gladius/worn';
import { cycleOf } from '../gun/rocket/cycle';
import type { Blade } from '../katana/trail';
import { streak } from './streak';
import { ends as swordEnds, held as sword } from '../katana/sword';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';

import { ease } from './carry';
import { fallen } from './loose';
import { driving } from './grasp';
import { hunterAt } from './hunter';
import type { HunterLod } from './hunter';
import type { Dress } from './types';
import { THROWN } from '../ninja/wind';
import { DISC_DRAW, DISC_HOLD } from '../hunter/data/disc';
import { kit } from '../classes/kit';

/** The gun's size in the hand as it is put away (`stow` 0 to 1): whole until half way, then none. */
const grown = (stow: number) => clamp((1 - stow) * GROW - GROW_LATE);

/** Whether his gun, fallen as the twist took him, still lies there once he is down (handOf() has none then): a Hunter's harpoon, not back on his shoulders. */
export const strewn = ({ p, whole, loose }: Dress['r']) =>
  !!whole && !!loose && handOf({ ...p, down: 0 }) === 0;

/** Metres off a runner is taken to be by his level of detail (soldier()'s 0, 1, 3), told no distance. */
const OFF = [15, 7, 7, 2];

/** The marine's sabre in the hand of `s`, the shield's bracelet on his arm and the shield (gladius/): for as long as he has them. */
const sabreman = (
  { out, r, s: own, lod, k, plated, cover, blade, rigid }: Dress,
  s: Dress['s'],
) => {
  const { p, bout, loose } = r;
  const away = r.away ?? OFF[lod];
  if (p.blade && !k) {
    const over = plated && cover & COVER.ARMS ? 'plate' : 'sleeve';
    const near = lodAt(away);
    rigid(`gladius bracelet ${near} ${over}`, own.pos[J.HAND_L], own.rot[J.FOREARM_L], (o, at, q) =>
      wornBracelet(o, at, q, near, over),
    );
    if (!p.down) {
      shieldOut(out, own, bout, away, over);
    }
  }
  if (blade && loose) {
    sabre(out, s, dying(loose.t), away);
  } else if (bout?.hilt && !p.down && !driving(r)) {
    sabre(out, s, bout.blade, away, glory.leaning?.(r.glory));
  }
};

/** The blade or the gun in his right hand, and where its shots leave from (r.tip). */
export const armed = (d: Dress) => {
  const { out, r, lod, gpu, isHunter, ninja, blade, carry } = d;
  const { p, loose } = r;
  // Fallen out of the hand (loose.ts): drawn whole where it is, even past his death.
  const s = loose ? fallen(d.s, loose, p.y) : d.s;
  const size = loose ? 1 : grown(r.stow);
  if (sabred(p, d.picked?.role) && !d.xeno) {
    sabreman(d, s);
    if (blade || r.bout?.hilt) {
      return;
    }
  }
  if (blade) {
    if (!isHunter) {
      sword(out, s.pos[J.HAND_R], s.rot[J.HAND_R], Math.min(lod, 1), r.t, 1, 1, 0, gpu);
      const at = (by: typeof s): Blade => {
        const [base, tip] = swordEnds(by.pos[J.HAND_R], by.rot[J.HAND_R]);
        return [base, tip];
      };
      if (!loose) {
        streak(r, s, at, !!r.halt);
      }
    }
  } else if (
    !p.fists &&
    (p.railed || p.ammo >= 0 || p.rifled || p.flaked || p.rocketed || (ninja && !!p.sided)) &&
    // Put away through a parkour move (stowed()): it shrinks into the hand as the first
    // person's does (body/draw.ts), and grows back out of it.
    size > 0 &&
    (!p.down || !!loose) &&
    !driving(r) &&
    r.pum === undefined
  ) {
    // A swap shows: the battery or the capsule out and in, the glow off until it is.
    const sp = swapOf(p, (isHunter && !p.sided) || !!ninja);
    if (r.hook) {
      kit.ninja.drawHook(out, s, r.hook.beat, Math.min(lod, 1) as 0 | 1, r.hook.turn, r.hook.lean);
    } else if (ninja && p.rocketed) {
      kit.ninja.heldCrossbow(
        out,
        s.pos[J.HAND_R],
        s.rot[J.HAND_R],
        Math.min(lod, 1) as 0 | 1,
        p,
        size,
        {
          swap: sp,
          carry,
          list: gpu,
          from: { id: p.id, vel: [p.vx, p.vy, p.vz], floor: p.ground ? p.y : p.y - 1 },
        },
      );
    } else if (ninja && !p.railed) {
      // The ninja's own weapons (the user, 2026-11-30), in the gun's grip.
      const q = s.rot[J.HAND_R];
      // A bomb lies in the palm (ninja/grip.ts).
      const [at, ax] = p.rifled
        ? kit.ninja.gripOf(THROWN.BOMB, s.pos[J.HAND_R], q)
        : [grip(s.pos[J.HAND_R], q), axes(q) as [Vec3, Vec3, Vec3]];
      kit.ninja.heldNinja(
        out,
        at,
        ax,
        p.sided ? 4 : kindOf(p),
        p,
        Math.min(lod, 1) as 0 | 1,
        r.hold,
        kit.ninja.throwOf(p, r.wind),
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
      kit.hunter.drawDisc(out, add(at, hold), fwd, up, ax, 1, kit.hunter.discOpen(r.disc));
    } else if (isHunter && !p.sided && (handOf(p) === 0 || strewn(r))) {
      // In his own hand (hunterPose()), which is not where the runner's smaller arm ends.
      const q = s.rot[J.HAND_R];
      kit.hunter.drawHarpoon(
        out,
        Math.min(lod, 1) as HunterLod,
        grip((!loose && hunterAt[J.HAND_R]) || s.pos[J.HAND_R], q),
        axes(q),
        0.82,
        1,
        !!p.mag || sp >= 0,
        kit.hunter.harpoonFeed(sp),
        gpu,
      );
    } else {
      held(
        out,
        // The Hunter's pistol in his own hand too, as his harpoon.
        (isHunter && p.sided && !loose && hunterAt[J.HAND_R]) || s.pos[J.HAND_R],
        s.rot[J.HAND_R],
        Math.min(lod, 1),
        size,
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
      const [at, ax] = [grip(s.pos[J.HAND_R], q, kindOf(p)), axes(q, kindOf(p))];
      const m = ninja && p.rocketed ? kit.ninja.crossbowMouth(at, ax) : tip(at, ax, kindOf(p));
      // The kusarigama's chain leaves from his left fist, a bomb from where his hand will let it go.
      const from =
        r.hook?.fist ?? (ninja && p.rifled ? kit.ninja.letGo(p, s.pos[J.HEAD], r.wind.kind) : m);
      r.tip = [from[0] - p.x, from[1] - p.y, from[2] - p.z];
    }
  }
};
