// What a class carries, the first part of a step's weapons (gun.ts act()): nothing past the
// class's kit, and the Hunter's and the ninja's weapons kept up each step. The weapons themselves
// come with each spawn, as the player's rank gives them (rank/; the user, 2026-12-16: no more
// racks on the maps). No DOM, no Node API.
import { AMMO_MAX, GUN_MAG, HUNTER_CELL_TICKS, NADE } from '../constants/guns';
import { FLAK_LOAD } from '../flak/constants';
import { REPEATER_ROCKETS } from '../repeater/constants';
import type { Kit } from '../kit';
import { SHURIKEN_HAND, SHURIKEN_MAX, SMOKES } from '../ninja/constants';
import { rearm } from '../ninja/hook';
import { ROCKET_TUBES } from '../rocket/constants';
import type { PlayerState } from '../types';

/** Keeps what `p` carries within `kit`, and runs the Hunter's and the ninja's weapons' upkeep. */
export const restock = (p: PlayerState, kit: Kit) => {
  // A class with no gear carries nothing.
  if (!kit.gear) {
    [p.ammo, p.rail, p.rifle, p.blade, p.nades, p.flak, p.rockets] = [-1, -1, -1, false, 0, -1, -1];
  }
  // The Hunter's and the ninja's weapons sit in the marine's fields (Kit, rank/index.ts): the
  // harpoon or the yumi in the gun's (`ammo`, `mag`), the cannon or the kusarigama in the rail
  // gun's (`cap`, `rail`), the disc or the bombs in the rifle's, the pistol or the shuriken in
  // `side`, `sideMag`. A weapon he has not reads -1.
  const ninja = !!kit.ninja;
  const own = kit.hunter || ninja;
  // A projectile kind of the ninja's (a bomb's NADE the lowest: a shot's strength stays under it) is
  // never left in another class's `power` (a change of class).
  if (!ninja && (p.power ?? 1) >= NADE) {
    p.power = 1;
  }
  if (kit.hunter) {
    p.nades = 0;
    // His `clip`: the ticks before his thrown disc is in his hand again (DISK_LOST), 0 when it is;
    // the room sets it to 0 as he catches it (Room.fly()).
    p.clip = Math.max(0, (p.clip ?? 0) - 1);
    // A class taken after the spawn keeps none of a marine's rifle rounds or rail gun capsule: the
    // disc is carried empty (0), and the cannon's countdown never runs past a charge.
    p.rifle = (p.rifle ?? -1) >= 0 ? 0 : -1;
    // The cannon's battery (`cap`, HUNTER_CELLS when full) gets a shot back each HUNTER_CELL_TICKS
    // without firing, counted down in `rail` (the user, 2026-11-23).
    if ((p.rail ?? -1) >= 0) {
      p.cap = Math.min(p.cap ?? kit.cap, kit.cap);
      p.rail = Math.min(p.rail!, HUNTER_CELL_TICKS);
      if (p.cap >= kit.cap) {
        p.rail = 0;
      } else if (p.rail > 1) {
        p.rail--;
      } else {
        p.cap++;
        p.rail = p.cap < kit.cap ? HUNTER_CELL_TICKS : 0;
      }
    }
  }
  if (ninja && (p.rail ?? -1) >= 0) {
    rearm(p);
  }
  p.blade = !!kit.katana || !!p.blade;
  // Never more than the class carries: a change of class keeps no marine's ammo on a ninja, and
  // none but the Hunter has his pistol.
  p.ammo = Math.min(p.ammo, kit.ammo);
  const [sideMax, sideMag] = ninja ? [SHURIKEN_MAX, SHURIKEN_HAND] : [AMMO_MAX, GUN_MAG];
  p.side = own ? Math.min(p.side ?? -1, sideMax) : -1;
  p.sideMag = Math.min(p.sideMag ?? 0, Math.max(p.side, 0), sideMag);
  p.nades = ninja ? Math.min(p.nades ?? 0, SMOKES) : p.nades;
  p.rail = p.rail === undefined ? p.rail : Math.min(p.rail, kit.rail);
  p.rifle = p.rifle === undefined ? p.rifle : Math.min(p.rifle, kit.rifle);
  p.flak = kit.flak ? Math.min(p.flak ?? -1, kit.flak) : -1;
  p.shells = kit.hunter
    ? Math.min(p.shells ?? 0, p.flak < 0 ? 0 : REPEATER_ROCKETS)
    : Math.min(p.shells ?? 0, Math.max(p.flak, 0), FLAK_LOAD);
  p.rockets = kit.rocket ? Math.min(p.rockets ?? -1, kit.rocket) : -1;
  p.tubes = Math.min(p.tubes ?? 0, Math.max(p.rockets, 0), ROCKET_TUBES);
  [p.mag, p.cap, p.clip] = [
    Math.min(p.mag ?? 0, kit.mag),
    Math.min(p.cap ?? 0, kit.cap),
    kit.hunter ? p.clip! : Math.min(p.clip ?? 0, kit.clip),
  ];
};
