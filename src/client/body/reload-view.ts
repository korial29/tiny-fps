// A gun held through a reload in first person: where its grip goes in the view from where it is held
// at rest, and how the gun turns about it. The flak shotgun as the super shotgun of the reference
// video moves (the user, 2026-12-04), the pistol and the rifle after their own (the user, 2026-12-12). No DOM.
import type { Vec3 } from '../mesh';
import { kindOf } from '../gun/kinds';
import { keyed } from './keyed';
import type { BodyState } from './state';
import { KEYS } from './data/flak';
import { PISTOL_KEYS } from './data/pistol';
import { RIFLE_KEYS } from './data/rifle';
import { VIEW_KEYS } from '../ninja/crossbow/swap/data';

/** The last gun in hand (BodyState.gunKind) when it was the ninja's crossbow: held as the rifle's 3, which is his bombs'. */
export const CROSSBOW_KIND = 5;

/** The keys of the weapons that have their own way through a reload, by kind (kindOf(), CROSSBOW_KIND). */
const WAYS: Record<number, number[][]> = {
  0: PISTOL_KEYS,
  3: RIFLE_KEYS,
  4: KEYS,
  [CROSSBOW_KIND]: VIEW_KEYS,
};

/** Whether what is in the gun's place is not the gun: the Hunter's harpoon, the ninja's own (swapOf()). */
export const kin = (st: BodyState): boolean =>
  (st.ninja && !st.me?.crossbow) || (st.hunter && !st.me?.sided);

/** Whether the weapon in hand reloads as the pistol: the gun, the Hunter's pistol too; not his harpoon nor the ninja's. */
export const pistolSwaps = (st: BodyState): boolean =>
  !!st.me && !kindOf(st.me) && !st.ninja && !st.xeno && (!st.hunter || !!st.me.sided);

/** Whether the weapon in hand is the laser rifle, whose cell the left hand swaps, or the ninja's crossbow, held as it is: not the Hunter's disc nor the ninja's bombs, which borrow its flag. */
export const rifleSwaps = (st: BodyState): boolean =>
  !!st.me?.crossbow || (!!st.me?.rifled && !st.ninja && !st.xeno && !st.hunter);

/** Where the gun of `kind` is at `s` of a reload: its keys' six channels, smoothly through them; none for a kind without keys. */
export const reloadMove = (kind: number, s: number): number[] | undefined =>
  WAYS[kind] && keyed(WAYS[kind], s);

/** How far the right elbow is tucked at `s` of the rifle's reload (RIFLE_TUCK), 0 to 1. */
export const tucked = (s: number): number =>
  s < 0 ? 0 : Math.min(Math.max(keyed(RIFLE_KEYS, s)[6], 0), 1);

/** The gun's axes `ax` [right, up, forward] in the view (x right, y up, z ahead), turned as reloadMove() says. */
export const reloadTurned = ([r, u, f]: Vec3[], [, , , yaw, pitch, roll]: number[]): Vec3[] => {
  const [ca, sa, cb, sb, cc, sc] = [yaw, pitch, roll].flatMap(d => {
    const a = (d * Math.PI) / 180;
    return [Math.cos(a), Math.sin(a)];
  });
  // The lean in the gun's own frame, then its nose up, then to the side.
  const lean: Vec3[] = [
    [0, 1, 2].map(i => r[i] * cc - u[i] * sc) as Vec3,
    [0, 1, 2].map(i => u[i] * cc + r[i] * sc) as Vec3,
    f,
  ];
  return lean.map(([x, y, z]): Vec3 => {
    const [y1, z1] = [y * cb + z * sb, z * cb - y * sb];
    return [x * ca + z1 * sa, y1, z1 * ca - x * sa];
  });
};
