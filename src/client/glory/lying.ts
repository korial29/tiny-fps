// How a foe lies once a kill has put him down, as the others draw him (soldier/), for the moves' tests:
// how far his skin and his armour are over the floor.
import { DOWN_TICKS } from '../../shared/constants/guns';
import { EXEC } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { LIMB } from '../../shared/types';
import { kit } from '../classes/kit';
import { STRIDE } from '../mesh';
import { JOINT as J } from '../rig';
import { state } from '../ragdoll/footing.setup';
import { beast, body, skin } from '../skin/pose';
import type { Skin } from '../skin/lofts';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { hunterPieces, placeHunterPart } from '../soldier/hunter';
import type { Runner } from '../soldier/types';
import { LED } from './data';
import { force } from './moves';
import type { Move } from './types';

/** The foes: a man and a woman in armour, a ninja, a Hunter, a xeno. */
export const LYING = {
  man: [ROLE.MARINE, 0],
  woman: [ROLE.MARINE, 1],
  ninja: [ROLE.NINJA, 0],
  hunter: [ROLE.HUNTER, 0],
  xeno: [ROLE.XENO, 0],
} as const;
export type Lying = keyof typeof LYING;

const WHITE = Array.from({ length: 256 }, () => [1, 1, 1]);
/** The heights over the floor of what hangs on the joints `of` takes. */
const heights = (r: Runner, who: Lying, of: (joint: number) => boolean): number[] => {
  const s = r.s!;
  const out: number[] = [];
  const up = () => out.filter((_, i) => i % STRIDE === 1);
  if (who === 'hunter') {
    const pos = kit.hunter.hunterPose(s.pos, s.rot, [r.p.x, r.p.y, r.p.z], r.laid!.yaw);
    const { pieces, bands } = hunterPieces(1, false);
    // Not the strips of cloth under his belt, nor the weapons he has let fall or not found.
    const his = pieces.filter(q => !q.strip && !q.harpoon && !q.disc && !q.cannon);
    for (const p of his.filter(q => of(q.joint))) {
      placeHunterPart(out, p.vertices, pos[p.joint], s.rot[p.joint]);
    }
    for (const b of bands.filter(q => of(q.a) && of(q.b))) {
      kit.hunter.blendHunter(out, b, pos, s.rot);
    }
    return up();
  }
  const sk: Skin = who === 'xeno' ? beast(1) : body(1, LYING[who][1]);
  skin(out, sk, s, WHITE);
  const on = (i: number) => of(sk.j[2 * i + (sk.w[i] < 0.5 ? 0 : 1)]);
  const y = up().filter((_, t) => on(sk.t[t]));
  return y;
};
const trunk = (joint: number) => joint <= J.CHEST;

/** The foe `who` killed by `move`, past his fall's end: his lowest point and his trunk's, metres over the floor. */
export const laidBy = (move: Move, who: Lying, hits = 0, until = LED.LIES + 20) => {
  force(move.name);
  try {
    const [role, build] = LYING[who];
    const by = move.with?.includes('katana') ? ROLE.NINJA : ROLE.MARINE;
    const looks = new Map([
      [1, { role: by }],
      [2, { role }],
    ]);
    const builds = new Map([[2, build]]);
    const book = new Map<number, Runner>();
    for (let e = 0; e <= until; e++) {
      const lock = Math.max(EXEC.TICKS - e, 0);
      const dead = !lock && { down: DOWN_TICKS - (e - EXEC.TICKS), hp: 0, lost: LIMB.HEAD };
      const killer = { z: EXEC.REACH, hits, wield: true, exec: lock ? EXEC.KILLER : 0 };
      const two = [
        state(1, { lock, foe: 2, ...killer }),
        state(2, { yaw: Math.PI, lock, foe: 1, ammo: -1, exec: lock ? EXEC.VICTIM : 0, ...dead }),
      ];
      animate(book, two, 1 / 60, undefined, undefined, undefined, builds, looks);
      if (!lock) {
        // As a match has him: he burns, he never sinks (soldier/ember/).
        book.get(2)!.unsunk = true;
      }
    }
    const r = book.get(2)!;
    // The head cut off him rolls by itself (ragdoll/limbs.ts).
    r.cut = r.cut && { ...r.cut, eaten: true };
    const out: number[] = [];
    soldier(out as never, r, [0, 0, 1], 2, false, true);
    const all = heights(r, who, j => j !== J.HEAD && j !== J.NECK);
    if (who === 'man' || who === 'woman') {
      // His pads too.
      all.push(...out.filter((_, i) => i % STRIDE === 1));
    }
    const least = (ys: number[]) => ys.reduce((a, b) => Math.min(a, b), Infinity);
    return { low: least(all), trunk: least(heights(r, who, trunk)) };
  } finally {
    force();
  }
};
