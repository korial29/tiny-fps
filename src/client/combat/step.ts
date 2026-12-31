// One live step of the own player: the recoil and the kick of each shot, the swish and the punch of a cut.
import { MAX_PITCH } from '../../shared/constants/core';
import { RECOIL } from '../../shared/constants/guns';
import { lobbed } from '../../shared/plasma';
import { rocketed } from '../../shared/repeater/rounds';
import { ARROW, ARROW_FULL, SMOKE } from '../../shared/ninja/constants';
import { smoking } from '../../shared/ninja/throw';
import { holstered } from '../../shared/gun/stow';
import { CUT, KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { BLOW } from '../../shared/constants/health';
import { SOUND } from '../sfx/sounds';
import { blowOf, clawSide } from '../gait/fists';
import { bombIn } from '../ninja/wind';
import { HEAVY_CUE, FIST_CUE } from './constants';
import { fired, struck, swept, swung } from './events';
import { FLAK_SHAKE, bucked, kickOf } from './flak';
import { CROSSBOW_KICK, CROSSBOW_SHAKE } from './crossbow';
import { ROCKET_KICK, ROCKET_SHAKE } from './rocket';
import { PUNCH, climbed, pistolIn, settle } from './pistol';
import { fists } from './state';
import type { CombatState } from './state';

/** How far a shot of the Hunter's wrist laser kicks the look up, four in a salvo, and shakes the view (Effects.fire()). */
const [PULSE_KICK, PULSE_SHAKE] = [0.45 * RECOIL, 1.4];

/** The step's shots: kept for the next frame, and the look kicked up and the view shaken by each. */
const recoil = (s: CombatState, n: number, a?: PlayerState, b?: PlayerState) => {
  const { ctl, fx, hunter, ninja } = s;
  if (n && b) {
    // What a volley of the rocket launcher was of is told by the state before its launch.
    s.pending.push(b.rocketed ? { ...b, volley: a?.volley } : { ...b });
    s.thrown.push(n);
  }
  // The Hunter's wrist laser: each shot of a salvo climbs, its rocket throws the look up.
  if (b?.flaked && hunter(b.id)) {
    if (n) {
      const rocket = rocketed(b);
      ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + (rocket ? ROCKET_KICK : PULSE_KICK * n));
      fx.fire(rocket ? ROCKET_SHAKE : PULSE_SHAKE);
    }
    return;
  }
  // The flak shotgun's shot throws its balls at once: one kick.
  if (n && b?.flaked) {
    ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + kickOf(bucked(n)));
    fx.fire(FLAK_SHAKE[+bucked(n)], true);
  }
  // The ninja's crossbow, in the launcher's fields: each bolt a small kick.
  if (b?.rocketed && ninja(b.id)) {
    if (n) {
      ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + CROSSBOW_KICK * n);
      fx.fire(CROSSBOW_SHAKE);
    }
    return;
  }
  // So does a volley of the rocket launcher.
  if (n && b?.rocketed) {
    ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + ROCKET_KICK);
    fx.fire(ROCKET_SHAKE);
  }
  for (let i = 0; i < (b?.flaked || b?.rocketed ? 0 : n); i++) {
    // A charged shot kicks the look up to 3.4 times as far; the laser rifle's, 20 a second, a third as far.
    // A grenade bucks the rifle in the left hand as hard as a half charge.
    const nade = !!b && lobbed(b);
    // The rail gun's ring does not kick the look; it shakes the view as a grenade does.
    // The Hunter's pistol, a hand cannon (the user, 2026-11-28: a Desert Eagle), climbs 2.5 times
    // as far, and charged up to 17.5 times.
    const heavy = !!b?.sided && hunter(b.id) && !b.railed && !b.rifled;
    const power = b?.power ?? 1;
    // The ninja's throws and his bow barely move the look, and kick no gun in view.
    const thrown = !!b && ninja(b.id) && !b.wield;
    if (thrown) {
      if (bombIn(b)) {
        // A bomb's throw moves the eye, not the aim.
        fx.heave(effortOf(b), true);
        continue;
      }
      const bow = power >= ARROW && power <= ARROW_FULL;
      ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + RECOIL * (bow ? 0.8 : nade ? 0.5 : 0.25));
      continue;
    }
    const k = nade
      ? 2
      : b?.railed
        ? 0
        : b?.rifled
          ? 0.3
          : heavy
            ? 2.5 * (1 + 1.5 * (power - 1))
            : 1 + 0.6 * (power - 1);
    ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + RECOIL * k);
    const plasma = !!b && !nade && pistolIn(b, hunter(b.id), ninja(b.id));
    if (plasma) {
      climbed(s.climb, RECOIL * k);
    }
    // The Hunter's shoulder cannon jolts the view as a plain shot.
    const cannon = !!b?.railed && hunter(b.id);
    const shot =
      nade || (b?.railed && !cannon)
        ? 3
        : cannon
          ? 1
          : plasma && !heavy
            ? Math.max(PUNCH, power)
            : b?.power;
    if (heavy && !nade) {
      fx.fire(shot, true);
    } else {
      fx.fire(shot);
    }
  }
};

/** How hard a ninja's bomb is thrown: the smoke bomb's toss takes less. */
const effortOf = (p: PlayerState) => ((p.charge ? smoking(p) : p.power === SMOKE) ? 0.6 : 1);

/** The step's cut or blow: its swish kept for the next frame, its punch when it strikes. */
const cutOf = (s: CombatState, a?: PlayerState, b?: PlayerState) => {
  const { fx } = s;
  const xeno = !!b && s.beast(b.id);
  // The katana is heard as its blade is at its fastest; the Hunter's blades, the claws and the fists as they start.
  const steel = !!b?.wield && !xeno && !s.hunter(b.id) && !fists(b);
  const c = steel ? swept(a, b) : swung(a, b, xeno);
  if (c >= 0) {
    s.cuts.push(fists(b) ? FIST_CUE + blowOf(b!, xeno) : c + (b?.heavy ? HEAVY_CUE : 0));
  }
  if (b && struck(a, b, xeno) && fists(b)) {
    // The own claws' blow kicks the view to the side of the arm that gives it.
    const claw = xeno ? clawSide(b) : 0;
    fx.blow(claw ? (claw < 0 ? BLOW.CLAW_L : BLOW.CLAW_R) : blowOf(b, xeno));
  } else if (b && struck(a, b)) {
    fx.cut(b.cut ?? 0);
    // The ARC cut throws its arc of energy at its strike. Not a xeno's: its right claw and its spin
    // have the same numbers in `cut` (BLOW, STING), and a charged swipe fired a laser's sound and flash.
    if (!xeno && (b.cut == CUT.ARC_L || b.cut == CUT.ARC_R)) {
      s.pending.push({ ...b });
    }
  }
};

/** One live step of the own player, its state before and after (Combat.step()). */
export const stepCombat = (s: CombatState, a?: PlayerState, b?: PlayerState, keys = 0) => {
  // G with the wrist laser whose rockets his rank locks (the user, 2026-12-30): the dry click.
  if (b && keys & KEY.SPECIAL && s.ctl.rocketless && b.flaked && !b.down && !holstered(b)) {
    s.audio.play(SOUND.DRY);
  }
  const n = fired(a, b);
  if (b && s.ninja(b.id) && bombIn(b) && b.charge) {
    s.fx.heave(effortOf(b));
  }
  recoil(s, n, a, b);
  settle(s.climb, s.ctl, n > 0);
  cutOf(s, a, b);
};
