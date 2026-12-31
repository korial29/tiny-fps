// The weapon a projectile in flight was fired from (protocol/arm.ts), from its kind and its owner's
// class, which a player keeps all match: a ball credits what fired it, whatever its owner holds when
// it lands. No DOM, no Node API.
import { DISK, DISK_RETURN, HARPOON, NADE, boltKind } from '../constants/guns';
import { QUARREL } from '../crossbow/constants';
import { flakOf } from '../flak/shells';
import type { Kit } from '../kit';
import { SHURIKEN, arrowKind, chainKind } from '../ninja/constants';
import type { Flying } from '../plasma';
import { ARM, bladeOf } from '../protocol/arm';
import { rocketOf } from '../rocket/shells';

/** The ARM of the ball `b` of a player of `kit` (undefined: a ball of nobody's, the pistol's then). */
export const armOfBall = (b: Flying, kit?: Pick<Kit, 'hunter' | 'ninja' | 'sabre'>): number => {
  const hunter = !!kit?.hunter;
  // A ball a katana or a sabre's shield sent back is the parrier's: his blade made the frag.
  if (b.back || b.arc) {
    return bladeOf(kit);
  }
  if (b.power === NADE) {
    return b.missile ? ARM.MISSILE : kit?.ninja ? ARM.BOMB : ARM.GRENADE;
  }
  if (rocketOf(b)) {
    return hunter ? ARM.WRIST : ARM.ROCKET;
  }
  if (flakOf(b)) {
    return ARM.FLAK;
  }
  if (boltKind(b.power)) {
    return ARM.TURRET;
  }
  if (b.power === HARPOON) {
    return ARM.HARPOON;
  }
  if (b.power === DISK || b.power === DISK_RETURN) {
    return ARM.DISC;
  }
  if (b.power === SHURIKEN) {
    return ARM.SHURIKEN;
  }
  if (arrowKind(b.power)) {
    return ARM.BOW;
  }
  if (b.power === QUARREL) {
    return ARM.CROSSBOW;
  }
  if (chainKind(b.power)) {
    return ARM.KUSARIGAMA;
  }
  // Power 0: the laser rifle's round, or the wrist laser's, which fires the same.
  if (b.power === 0) {
    return hunter ? ARM.WRIST : ARM.RIFLE;
  }
  return hunter ? ARM.HUNTER_PISTOL : ARM.PISTOL;
};
