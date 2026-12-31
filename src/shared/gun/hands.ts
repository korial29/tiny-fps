// What is in hand on a step: the weapon the keys ask for when he has it, else the first he has. The part
// of a step's weapons between the racks (racks.ts) and the triggers (trigger.ts), moved out of gun.ts
// as it was (a pure move). No DOM, no Node API.
import type { Kit } from '../kit';
import { unhook } from '../ninja/grapple';
import { dropThrow } from '../ninja/throw';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';

/** Puts in `p`'s hand the weapon the keys want, dropping what a switch drops, and tells which: the hands below. */
export const inHand = (p: PlayerState, i: Input, kit: Kit): number => {
  const gear = kit.gear;
  const ninja = !!kit.ninja;
  const own = kit.hunter || ninja;
  // The hands: 0 the gun (the Hunter's harpoon), 1 the katana (his blades), 2 the rail gun (his
  // cannon), 3 the laser rifle (his disc), 4 the Hunter's pistol, 5 the flak shotgun (his wrist laser),
  // 6 the rocket launcher (the ninja's crossbow), -1 the fists.
  const has = [
    p.ammo >= 0,
    !!p.blade,
    (p.rail ?? -1) >= 0,
    (p.rifle ?? -1) >= 0,
    // restock() has set both.
    p.side! >= 0,
    // The ninja's `flak` is his crossbow's bolts (crossbow/constants.ts), never a gun of its own.
    !ninja && p.flak! >= 0,
    p.rockets! >= 0,
  ];
  // The Hunter has no fists (the user, 2026-11-23; bare he strikes with them, in the caves alone, `hand` -1): KEY.FISTS picks his pistol instead
  // (the user, 2026-11-26), and his blades come first when the choice is not his. RAIL and RIFLE
  // together ask for the flak shotgun (KEY.RAIL), BLADE and RAIL without RIFLE for the rocket launcher.
  const want =
    own && i.keys & KEY.FISTS
      ? 4
      : (i.keys & (KEY.BLADE | KEY.RAIL | KEY.RIFLE)) === (KEY.BLADE | KEY.RAIL)
        ? 6
        : i.keys & KEY.BLADE
          ? 1
          : (i.keys & (KEY.RAIL | KEY.RIFLE)) === (KEY.RAIL | KEY.RIFLE)
            ? 5
            : i.keys & KEY.RAIL
              ? 2
              : i.keys & KEY.RIFLE
                ? 3
                : 0;
  const fists = gear && !own && !kit.halberd && !!(i.keys & KEY.FISTS) && !(p.swing && p.wield);
  const first = own && has[1] ? 1 : has.indexOf(true);
  const hand = p.swing && p.wield ? 1 : fists ? -1 : has[want] ? want : first;
  // A switch of weapon drops the swap under way.
  const held = p.fists
    ? -1
    : p.rocketed
      ? 6
      : p.flaked
        ? 5
        : p.sided
          ? 4
          : p.rifled
            ? 3
            : p.railed
              ? 2
              : +!!p.wield;
  if (hand != held) {
    p.reload = 0;
    // And the salvo of the Hunter's wrist laser: his pistol would fire the rest of it.
    if (held == 5) {
      p.burst = 0;
    }
    // And the ninja's wind-up, or his bow's draw (ninja/throw.ts).
    if (ninja) {
      dropThrow(p);
      unhook(p);
    }
  }
  // A punch under way ends when a weapon comes to hand.
  if (p.swing && hand >= 0 && !p.wield) {
    p.swing = 0;
  }
  [p.wield, p.railed, p.rifled, p.fists, p.sided, p.flaked, p.rocketed] = [
    hand == 1,
    hand == 2,
    hand == 3,
    fists,
    hand == 4,
    hand == 5,
    hand == 6,
  ];
  return hand;
};
