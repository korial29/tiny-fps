// The ninja's own arsenal (the user, 2026-11-30): as the Hunter, he finds his weapons on the racks
// and takes none of the marine's. Each sits in the fields of the marine weapon whose rack gives it,
// so the wire is unchanged:
// - the gun rack: the shuriken, in the Hunter pistol's fields (`side`, `sideMag`, `sided`, KEY.FISTS);
// - the katana rack: the yumi bow, in the gun's (`ammo`, `mag`; no weapon key);
// - the rail gun rack: the blowgun, in the rail gun's (`rail`, `cap`, `railed`, KEY.RAIL);
// - the laser rifle rack: the kunai, in the rifle's (`rifle`, `clip`, `rifled`, KEY.RIFLE), and
//   smoke bombs in its grenades (`nades`, `lob`) on G.
// A projectile's kind is its Ball.power, past the Hunter's (DISK_RETURN) and under bit 6 (a
// grenade's flag on the wire). No DOM, no Node API.
import { HP_MAX } from '../constants';

/** Ball.power of a shuriken. */
export const SHURIKEN = 11;
/** Ball.power of an arrow loosed at a tap, half drawn and fully drawn: ARROW + its draw (0 to 2). */
export const ARROW = 12;
export const ARROW_FULL = ARROW + 2;
/** Ball.power of a blowgun's dart. */
export const DART = 15;
/** Ball.power of a kunai. */
export const KUNAI = 16;

/** Whether the flight's power names one of the ninja's projectiles. */
export const ninjaKind = (power: number | undefined): boolean =>
  power !== undefined && power >= SHURIKEN && power <= KUNAI;

/**
 * The shuriken: SHURIKEN_MAX carried, SHURIKEN_HAND in the hand at a time (a reload takes the next
 * from the pouch), one thrown each SHURIKEN_COOL ticks while FIRE is held; G throws SHURIKEN_FAN of
 * them half as far apart (the pistol's burst). Each takes SHURIKEN_HP.
 */
export const SHURIKEN_MAX = 30;
export const SHURIKEN_HAND = 10;
export const SHURIKEN_COOL = 6;
export const SHURIKEN_FAN = 3;
export const SHURIKEN_RELOAD = 40;
export const SHURIKEN_HP = 1;

/**
 * The yumi: ARROWS carried, one nocked. FIRE held draws it (the gun's `charge`, slowing him to his
 * kit's `slow`), let go looses it: a tap's arrow, a half draw's from CHARGE_TAP, a full draw's at
 * CHARGE_TICKS, each faster and harder (ARROW_HP, ARROW_SPEED). Nocking the next takes NOCK_TICKS.
 */
export const ARROWS = 12;
export const NOCK_TICKS = 30;
export const ARROW_HP: readonly number[] = [2, 4, HP_MAX];
export const ARROW_SPEED: readonly number[] = [70, 110, 160];
export const ARROW_RANGE = 120;

/**
 * The blowgun: DARTS carried, one in the tube, blown on a click, the next loaded in DART_RELOAD
 * ticks. A dart takes DART_HP and poisons: the foe it reaches is dazed VENOM_TICKS (`daze`, past a
 * blow's DAZE_TICKS: held at DAZE_SPEED until the last DAZE_TICKS), his view dimmed meanwhile.
 */
export const DARTS = 12;
export const DART_RELOAD = 36;
export const DART_HP = 1;
export const VENOM_TICKS = 150;

/**
 * The kunai: KUNAIS carried, KUNAI_HAND in the hand, one thrown each KUNAI_COOL ticks (`cool` has 4
 * bits), KUNAI_HP each. SMOKES smoke bombs come with them (the rifle's grenades, `nades`): a burst
 * of smoke SMOKE_R metres wide for SMOKE_TICKS, which hurts no one.
 */
export const KUNAIS = 8;
export const KUNAI_HAND = 4;
export const KUNAI_COOL = 15;
export const KUNAI_RELOAD = 54;
export const KUNAI_HP = 3;
export const SMOKES = 2;
export const SMOKE_R = 5;
export const SMOKE_TICKS = 8 * 60;

/** Each projectile's speed (m/s), its radius against the map and bodies, and its range (m). */
export const FLIGHT: Readonly<Record<number, readonly [number, number, number]>> = {
  [SHURIKEN]: [90, 0.12, 45],
  [ARROW]: [ARROW_SPEED[0], 0.06, ARROW_RANGE],
  [ARROW + 1]: [ARROW_SPEED[1], 0.06, ARROW_RANGE],
  [ARROW_FULL]: [ARROW_SPEED[2], 0.06, ARROW_RANGE],
  [DART]: [60, 0.05, 40],
  [KUNAI]: [55, 0.1, 40],
};

/** What a hit of the projectile `power` takes. */
export const hpOf = (power: number): number =>
  power === SHURIKEN
    ? SHURIKEN_HP
    : power === DART
      ? DART_HP
      : power === KUNAI
        ? KUNAI_HP
        : ARROW_HP[power - ARROW];
