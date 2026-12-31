// The racks and what a class carries, the first part of a step's weapons (gun.ts act()): the
// racks fill the weapons on arrival, and nothing is ever carried past the class's kit. Moved out
// of gun.ts as it was (a pure move). No DOM, no Node API.
import { AMMO_MAX, GUN_MAG, HUNTER_CELL_TICKS, NADE, NADE_MAX, RACK_R } from '../constants/guns';
import { CROSSBOW_MAG } from '../crossbow/constants';
import { FLAK_LOAD } from '../flak/constants';
import type { Kit } from '../kit';
import { SHURIKEN_HAND, SHURIKEN_MAX, SMOKES } from '../ninja/constants';
import { rearm } from '../ninja/hook';
import { ROCKET_TUBES } from '../rocket/constants';
import type { PlayerState } from '../types';
import { racksOf } from '../world';
import type { World } from '../world';
import { within } from './maths';

/** Fills `p`'s weapons at the racks of `w` he arrives at, and keeps what he carries within `kit`. */
export const restock = (p: PlayerState, w: World, kit: Kit, armed: boolean) => {
  // The rack fills the gun on arrival, not on every step spent in its circle.
  // Every rack serves both teams (the user, 2026-11-24): red takes from blue's and blue from
  // red's. The xeno (no gear) takes nothing from them. A ranked room has none (racksOf());
  // a tactics fighter not played by hand takes nothing (Kit.racks).
  const near = (key: 'rack' | 'blade' | 'rail' | 'rifle' | 'flak' | 'rocket') =>
    kit.racks !== false && racksOf(w).some(t => !!t[key] && within(p, t[key], RACK_R));
  // A class with no gear takes nothing from the racks, and carries nothing.
  const gear = kit.gear;
  if (!gear) {
    [p.ammo, p.rail, p.rifle, p.blade, p.nades, p.flak, p.rockets] = [-1, -1, -1, false, 0, -1, -1];
  }
  // The Hunter starts with his wrist blades alone and finds his other weapons on the racks (the
  // user, 2026-11-26), which show him his own: the katana rack gives the harpoon (the gun's slot:
  // `ammo`, `mag`), the rail gun rack the shoulder cannon (the rail gun's: `cap` its battery,
  // `rail` the countdown to its next charge) and the laser rifle rack the disc (the rifle's:
  // `rifle` 0 while carried). He takes no standard weapon. A weapon he has not found reads -1.
  // The ninja finds his own weapons on the same racks as the Hunter's (the user, 2026-11-30):
  // the katana rack his yumi (the gun's slot), the gun rack his shuriken (the pistol's), the rail
  // gun rack his kusarigama, the laser rifle rack his bombs and smoke bombs (ninja/constants.ts) and
  // the rocket launcher rack his crossbow (the user, 2026-12-31; crossbow/).
  const ninja = !!kit.ninja;
  const own = kit.hunter || ninja;
  // A projectile kind of the ninja's (a bomb's NADE the lowest: a shot's strength stays under it) is
  // never left in another class's `power` (a change of class).
  if (!ninja && (p.power ?? 1) >= NADE) {
    p.power = 1;
  }
  // His `rack`: inside the circle of a rack that fills one of his guns: the katana's, his harpoon,
  // or the gun's, his pistol (the user, 2026-11-26). The two never overlap.
  const inside = near('rack') || (!!own && near('blade'));
  if (kit.hunter) {
    p.nades = 0;
    // His `clip`: the ticks before his thrown disc is in his hand again (DISK_LOST), 0 when it is;
    // the room sets it to 0 as he catches it (Room.fly()).
    p.clip = Math.max(0, (p.clip ?? 0) - 1);
    // A class taken after the spawn (it changes at the next step, not at a respawn) keeps none of a
    // marine's rifle rounds or rail gun capsule: the disc is carried empty (0), and the cannon's
    // countdown never runs past a charge.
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
  if (armed && gear && inside && !p.rack) {
    if (!own || !near('rack')) {
      [p.ammo, p.mag] = [kit.ammo, kit.mag];
    } else {
      // The Hunter's pistol is the marine's gun: as many shots, as big a battery. The ninja's
      // shuriken: a pouch and a handful.
      [p.side, p.sideMag] = ninja ? [SHURIKEN_MAX, SHURIKEN_HAND] : [AMMO_MAX, GUN_MAG];
    }
  }
  p.rack = inside;
  p.blade = !!kit.katana || !!p.blade || (armed && gear && near('blade'));
  const inRail = near('rail');
  // A ninja who has his kusarigama takes no second one while its chain is out.
  if (armed && gear && inRail && !p.inRail && !(ninja && (p.rail ?? -1) >= 0)) {
    // The Hunter's cannon comes with a full battery, its countdown stopped; the kusarigama ready.
    [p.rail, p.cap] = [own ? 0 : kit.rail, kit.cap];
  }
  p.inRail = inRail;
  const inRifle = near('rifle');
  if (armed && gear && inRifle && !p.inRifle) {
    // The Hunter's disc: one, in his hand; a rack gives no second while the first is out.
    if (kit.hunter) {
      [p.rifle, p.clip] = p.rifle! < 0 ? [0, 0] : [p.rifle!, p.clip];
    } else {
      // The ninja's bombs come with smoke bombs in the grenades' place.
      [p.rifle, p.clip, p.nades] = [kit.rifle, kit.clip, ninja ? SMOKES : NADE_MAX];
    }
  }
  p.inRifle = inRifle;
  // The flak rack loads the shotgun's two barrels with the shells, on arrival, for a class that
  // takes it (Kit.flak: the marine's). The Hunter's wrist laser, in the same fields, is on the rocket rack.
  const inFlak = near('flak');
  if (armed && gear && kit.flak && !kit.hunter && inFlak && !p.inFlak) {
    [p.flak, p.shells] = [kit.flak, FLAK_LOAD];
  }
  p.inFlak = inFlak;
  // The rocket launcher's, its barrels empty: they load as it fires (rocket/trigger.ts).
  const inRocket = near('rocket');
  if (armed && gear && kit.rocket && inRocket && !p.inRocket) {
    if (ninja) {
      // His crossbow comes with its magazine full, of the bolts he carries (`flak`).
      [p.rockets, p.flak] = [CROSSBOW_MAG, kit.rocket];
    } else {
      p.rockets = kit.rocket;
    }
  }
  // The Hunter's wrist laser: every map has this rack, not the flak shotgun's.
  if (armed && kit.hunter && inRocket && !p.inRocket) {
    [p.flak, p.shells] = [kit.flak, kit.laserRockets];
  }
  p.inRocket = inRocket;
  // Never more than the class carries: a change of class keeps no marine's ammo on a ninja, and
  // none but the Hunter has his pistol.
  p.ammo = Math.min(p.ammo, kit.ammo);
  const [sideMax, sideMag] = ninja ? [SHURIKEN_MAX, SHURIKEN_HAND] : [AMMO_MAX, GUN_MAG];
  p.side = own ? Math.min(p.side ?? -1, sideMax) : -1;
  p.sideMag = Math.min(p.sideMag ?? 0, Math.max(p.side, 0), sideMag);
  p.nades = ninja ? Math.min(p.nades ?? 0, SMOKES) : p.nades;
  p.rail = p.rail === undefined ? p.rail : Math.min(p.rail, kit.rail);
  p.rifle = p.rifle === undefined ? p.rifle : Math.min(p.rifle, kit.rifle);
  if (ninja) {
    // His crossbow: `rockets` its magazine, which says he has it, `flak` the bolts carried.
    const has = (p.rockets ?? -1) >= 0;
    p.flak = has ? Math.min(Math.max(p.flak ?? 0, 0), kit.rocket ?? 0) : -1;
    p.rockets = has ? Math.min(p.rockets!, CROSSBOW_MAG, p.flak) : -1;
    [p.shells, p.tubes] = [0, 0];
  } else {
    p.flak = kit.flak ? Math.min(p.flak ?? -1, kit.flak) : -1;
    p.shells = kit.hunter
      ? Math.min(p.shells ?? 0, p.flak < 0 ? 0 : (kit.laserRockets ?? 0))
      : Math.min(p.shells ?? 0, Math.max(p.flak, 0), FLAK_LOAD);
    p.rockets = kit.rocket ? Math.min(p.rockets ?? -1, kit.rocket) : -1;
    p.tubes = Math.min(p.tubes ?? 0, Math.max(p.rockets, 0), ROCKET_TUBES);
  }
  [p.mag, p.cap, p.clip] = [
    Math.min(p.mag ?? 0, kit.mag),
    Math.min(p.cap ?? 0, kit.cap),
    kit.hunter ? p.clip! : Math.min(p.clip ?? 0, kit.clip),
  ];
};
