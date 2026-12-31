// The own player's frame: his hits and wounds, his pickups, his weapons' loops and the HUD.
import { clawing } from '../../../shared/blade';
import { guarding } from '../../../shared/gun/guard';
import { holstered } from '../../../shared/gun/stow';
import { ARMOR_MAX, BLOW } from '../../../shared/constants/health';
import { CHARGE_TAP, HEAT_MAX } from '../../../shared/constants/guns';
import { TICK_HZ } from '../../../shared/constants/core';
import { reaping } from '../../../shared/ninja/hook';
import { CUT, KEY } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { CAVES_DOWN } from '../../../shared/caves/data';
import { SURVIVAL_DOWN } from '../../../shared/survival';
import { db } from '../../sfx/audio';
import { DRY_CUE } from '../../hud/low';
import { blowOf } from '../../gait/fists';
import { bombIn, hookIn } from '../../ninja/wind';
import { SOUND } from '../../sfx/sounds';
import { isSurvival } from '../../survival/look';
import { CUT_HIT, FEND_DB, FIST_CUE, GROWL, RAGE, SNAPS, THUD, WAIL } from '../constants';
import { begun, filled } from '../cues';
import { life, dreadful } from '../events';
import { hitPitch, pistolIn } from '../pistol';
import { handled } from '../crossbow';
import { loads } from '../rocket';
import { fists } from '../state';
import type { CombatState } from '../state';
import { arms } from '../../weapons/kit';
import { lerp } from '../../shape/vec';

/** The own hits that landed, the xeno's hiss, and the weapon drawn or reloaded. */
const hitsAndHands = (
  s: CombatState,
  me: PlayerState,
  was: PlayerState | undefined,
  now: number,
) => {
  const { audio, hud, fx, beast, hunter } = s;
  const { rate, shing, reloads } = s.cues;
  if (was && me.hits != was.hits) {
    // His blade in a foe: not the arc of energy it throws, which is all current.
    const steel =
      me.wield && !hunter(me.id) && !beast(me.id) && me.cut != CUT.ARC_L && me.cut != CUT.ARC_R;
    // The pistol's hits rise in pitch as they follow each other (the user, 2026-12-12).
    if (pistolIn(me, hunter(me.id), s.ninja(me.id))) {
      audio.play(SOUND.HIT, undefined, 0, hitPitch(s.combo, now));
    } else {
      // Under the katana's own cut (melee/index.ts), which it covered.
      audio.play(SOUND.HIT, undefined, steel ? CUT_HIT.mark : 0);
    }
    s.mark(() => hud.hit());
    // A blow of the fists that landed: a thud, and a hook or a lunge kicks the look.
    if (fists(me)) {
      const b = blowOf(me, beast(me.id));
      audio.play(SOUND.TACKLE, undefined, db(THUD[0][b]), THUD[1]);
      if (b >= BLOW.HOOK) {
        fx.punch();
      }
    }
    if (reaping(me)) {
      s.cues.bite();
    }
    if (me.wield) {
      if (hunter(me.id)) {
        audio.play(SOUND.HUNTER_BLADE_HIT);
      } else if (!steel || !s.sabre?.of(me)) {
        audio.play(SOUND.ZAP, undefined, steel ? CUT_HIT.zap : 0, steel ? 1.4 : 1);
      }
    }
  }
  // The xeno hisses as it starts to charge its tail (its dash's shriek is foley.ts's), not at a swipe.
  if (
    was &&
    beast(me.id) &&
    !clawing(me) &&
    !(was.charge ?? 0) &&
    (me.charge ?? 0) > 0 &&
    !me.down
  ) {
    audio.play(SOUND.XENO_HISS, undefined, -5.2, rate());
  }
  const f = s.fresh(me) ? arms.handOf(me) : -1;
  if (was) {
    const crossbow = !!me.rocketed && s.ninja(me.id);
    if (crossbow) {
      handled(audio, was, me);
    } else {
      loads(audio, was, me);
    }
    // The Hunter's pistol (`sided`) sounds as the marine's gun.
    if (!s.sabre?.hands(me, was)) {
      shing(was, me, undefined, f, hunter(me.id));
      // The katana's guard going up, for him alone: once as it does, nothing while it is held.
      if (guarding(me) && !guarding(was)) {
        audio.play(SOUND.KATANA_GUARD, undefined, FEND_DB.raise, rate());
      }
    }
    // A ninja's bombs have no battery to swap nor boot; his crossbow has its own sounds (handled()).
    if (!crossbow && !(s.ninja(me.id) && bombIn(me))) {
      reloads(was, me, undefined, f, hunter(me.id) && !me.sided, s.ninja(me.id), s.marine(me.id));
    }
  } else if (me.wield) {
    // The first frame: a blade he spawns with (the Hunter's, the ninja's) is drawn by the own
    // body (body.ts), so it sounds too.
    const bare = { ...me, wield: false };
    if (!s.sabre?.hands(me, bare)) {
      shing(bare, me, undefined, f, hunter(me.id));
    }
  }
  s.sabre?.hum(me);
};

/** The own wounds and pickups: health, armour, double damage, guns and ammo. */
const lifeAndPickups = (s: CombatState, me: PlayerState, was: PlayerState | undefined) => {
  const { audio, hud, fx, hunter, ninja } = s;
  // A hit on the armour hurts as one on the health. Each pickup has its sound: an armour,
  // a health pack, an ammo pack (more rounds in a gun he had); a gun taken is the gun's.
  if (was && life(me) < life(was)) {
    const died = me.down > 0 && !was.down;
    audio.play(died ? SOUND.DOWN : SOUND.HURT);
    s.cues.cry(me.id, died, undefined, dreadful({ life: life(was), vy: was.vy }, me));
    fx.wound();
  } else if (was && life(me) > life(was) && !was.down) {
    // The super armour: past what a vest gives, its own sound and its name on the screen.
    const plated = (me.armor ?? 0) > ARMOR_MAX && (me.armor ?? 0) > (was.armor ?? 0);
    audio.play(
      plated ? SOUND.PLATE_TAKE : (me.armor ?? 0) > (was.armor ?? 0) ? SOUND.ARMOR : SOUND.PACK,
    );
    if (plated) {
      hud.banner('Super armour', undefined, '#ffc93a');
    }
  }
  // A double damage taken: its sound, and its name on the screen in its red.
  if (was && me.fury && !was.fury) {
    audio.play(SOUND.FURY_TAKE);
    hud.banner('Double damage', undefined, '#ff4a3a');
  }
  // The Hunter's `rail` is his shoulder cannon's countdown to a shot back (gun.ts), not a rail
  // gun picked up: it rises on each shot, silently (the user, 2026-11-24); the ninja's kusarigama's the same.
  if (
    was &&
    ((was.ammo < 0 && me.ammo >= 0) ||
      (!hunter(me.id) &&
        (me.rail ?? -1) > (was.rail ?? -1) &&
        (!ninja(me.id) || (was.rail ?? -1) < 0)))
  ) {
    audio.play(SOUND.GUN);
  } else if (
    was &&
    // The ninja's `rockets` is his crossbow's magazine, which a swap fills: his bolts are in `flak`.
    ((was.ammo >= 0 && me.ammo > was.ammo) ||
      ((was.rifle ?? -1) >= 0 && (me.rifle ?? -1) > (was.rifle ?? -1)) ||
      ((was.flak ?? -1) >= 0 && (me.flak ?? -1) > (was.flak ?? -1)) ||
      (!ninja(me.id) && (was.rockets ?? -1) >= 0 && (me.rockets ?? -1) > (was.rockets ?? -1)))
  ) {
    audio.play(SOUND.AMMO);
  } else if (
    was &&
    (((was.flak ?? -1) < 0 && (me.flak ?? -1) >= 0) ||
      ((was.rockets ?? -1) < 0 && (me.rockets ?? -1) >= 0))
  ) {
    // The flak shotgun, the rocket launcher or the crossbow taken at its rack.
    audio.play(SOUND.GUN);
  }
};

/** The own trigger pulled dry, the rail gun's hum and buzz, the plasma gun's whine, the bow's creak. */
const loops = (s: CombatState, me: PlayerState, keys: number, now: number) => {
  const { audio, beast, hunter, ninja } = s;
  const trigger = !!(keys & KEY.FIRE);
  if (
    trigger &&
    !s.held &&
    (me.rocketed
      ? ninja(me.id)
        ? me.flak
        : me.rockets
      : me.flaked
        ? me.flak
        : me.railed
          ? me.rail
          : me.ammo) == 0 &&
    !me.down &&
    // No click while the gun is put away for a parkour move (shared/gun/stow.ts).
    !holstered(me) &&
    // The kusarigama never runs dry: its `rail` is 0 when it is ready.
    !(me.railed && ninja(me.id))
  ) {
    audio.play(SOUND.DRY);
  }
  s.held = trigger;
  // A soft hum while the rail gun is in hand; while its bolt goes out, an electric buzz
  // over it, its pitch going up and down.
  if (me.railed || s.hum) {
    s.hum ??= audio.loop?.(SOUND.HUM);
    s.buzzing ??= audio.loop?.(SOUND.BUZZ);
    s.snarl ??= audio.loop?.(SOUND.TESLA_SNARL);
    // The Hunter's shoulder cannon takes the rail gun's slot but not its hum (the user,
    // 2026-11-24: no sound while it reloads).
    const on = me.railed && !me.down && !hunter(me.id) && !ninja(me.id);
    const zap = !!on && !!me.zapping;
    s.hum?.set(on ? 0.18 : 0, 1);
    // A thunder crack as the bolt goes out, a hiss and a rumble as it stops.
    s.cues.bolt(me.id, zap);
    // Louder, more saturated and a little higher as the bolt holds its target and the gun heats:
    // the snarl faded in over the growl, and the snaps thicker.
    const rage = zap
      ? Math.min(1, RAGE[0] * s.cues.grip(me.id) + (RAGE[1] * (me.heat ?? 0)) / HEAT_MAX)
      : 0;
    const wail = s.cues.wail(now);
    const pitch = wail * (1 + GROWL.rise * rage);
    // The level swells and ebbs with the pitch's swing: the undulation heard at any rage.
    const sway = 1 + (GROWL.sway * (wail - 1)) / WAIL[1];
    s.buzzing?.set(zap ? lerp(GROWL.buzz[0], GROWL.buzz[1], rage) * sway : 0, pitch);
    s.snarl?.set(zap ? GROWL.snarl * rage * sway : 0, pitch);
    if (!zap) {
      s.snapAt = 0;
    } else if (now >= s.snapAt) {
      // The first comes a moment after the crack, then each after SNAPS.every, give or take half.
      if (s.snapAt) {
        audio.play(
          SOUND.TESLA_SNAP,
          undefined,
          lerp(SNAPS.db[0], SNAPS.db[1], rage),
          0.8 + 0.5 * s.cues.jitter(),
        );
      }
      s.snapAt = now + 1000 * lerp(SNAPS.every[0], SNAPS.every[1], rage) * (0.5 + s.cues.jitter());
    }
  }
  // The plasma gun charging (the user, 2026-11-09): a whine past a tap, rising with the
  // charge, louder as it fills.
  if (me.ammo >= 0 || s.charging) {
    s.charging ??= audio.loop?.(SOUND.CHARGE);
    // The xeno's charge is its tail's: no gun whine (the user, 2026-11-23).
    const off =
      me.wield ||
      me.down ||
      beast(me.id) ||
      (hunter(me.id) && me.railed) ||
      ninja(me.id) ||
      (me.charge ?? 0) < CHARGE_TAP;
    const c = off ? -1 : filled(me.charge);
    s.charging?.set(c < 0 ? 0 : 0.2 + 0.25 * c, 0.8 + 1.2 * Math.max(c, 0));
  }
  // The kusarigama's weight swung round as the wind-up starts, or each sweep of its sickle.
  if (ninja(me.id) && hookIn(me) && begun(me.charge, s.before?.charge)) {
    s.cues.kusari(me);
  }
  // The ninja's yumi drawn: the bamboo creaks as the pull starts.
  if (
    ninja(me.id) &&
    !me.wield &&
    !me.sided &&
    !me.railed &&
    !me.rifled &&
    !me.rocketed &&
    (me.charge ?? 0) > 0 &&
    !(s.before?.charge ?? 0)
  ) {
    audio.play(SOUND.NINJA_BOW_DRAW, undefined, -3);
  }
};

/** The own vitals on the HUD: health, ammo and magazines of the weapon in hand, armour. */
const vitals = (s: CombatState, me: PlayerState) => {
  const rail = me.rail ?? -1;
  // The Hunter's `rail` counts down to his cannon's next shot back and `cap` holds its shots
  // (gun.ts): the shots left, nothing in reserve. The ninja's kusarigama the same.
  const own = s.hunter(me.id);
  const ninja = s.ninja(me.id);
  const recharges = own || ninja;
  // The Hunter's pistol in hand shows its own shots and battery (`side`, `sideMag`).
  const side = !!me.sided;
  s.hud.vitals(
    me.hp,
    side ? (me.side ?? -1) : me.ammo,
    !!me.blade,
    !!me.wield,
    rail < 0 ? -1 : recharges ? 0 : arms.charge(rail),
    !!me.railed,
    me.rocketed
      ? // The crossbow's magazine is in `rockets`, the bolts carried in `flak`.
        ((ninja ? me.rockets : me.tubes) ?? 0)
      : me.flaked
        ? // The Hunter's wrist laser fires all it carries: no magazine.
          ((own ? me.flak : me.shells) ?? 0)
        : me.rifled
          ? own
            ? +!me.clip
            : (me.clip ?? 0)
          : me.railed
            ? recharges
              ? (me.cap ?? 0)
              : arms.charge(me.cap ?? 0)
            : side
              ? (me.sideMag ?? 0)
              : (me.mag ?? 0),
    !!me.reload,
    me.rifle ?? -1,
    !!me.rifled,
    // The Hunter's wrist laser has its rockets in the grenades' place.
    (own && me.flaked ? me.shells : me.nades) ?? 0,
    me.armor ?? 0,
    !!me.fists,
    side,
    side ? me.ammo : (me.side ?? -1),
    ninja ? -1 : (me.flak ?? -1),
    !!me.flaked,
    (ninja ? me.flak : me.rockets) ?? -1,
    !!me.rocketed,
  );
};

/** The veil's words in the landing with no count to show: a barge someone holds (NaN), or the match's end first. */
const HELD = 'DOWN\nWaiting for a barge';
const OUT = 'DOWN\nOut to the end';

/** The own player's frame, from his state at the last one (`before`), which it then updates. */
export const ownFrame = (
  s: CombatState,
  me: PlayerState,
  keys: number,
  now: number,
  back?: number,
) => {
  const was = s.before;
  hitsAndHands(s, me, was, now);
  lifeAndPickups(s, me, was);
  loops(s, me, keys, now);
  s.claws.hear(me, was);
  vitals(s, me);
  if (s.hud.dry?.()) {
    // The magazine is running out: a short dry click, higher and quieter than the reload's.
    s.audio.play(SOUND.CLICK, undefined, DRY_CUE.db, DRY_CUE.rate);
  }
  s.cuts.forEach(
    c => s.sabre?.cut(me, c) || s.cues.swish(c, undefined, s.hunter(me.id) && c < FIST_CUE),
  );
  // Survival holds the count at DOWN_TICKS until SURVIVAL_DOWN (CAVES_DOWN in the caves) is nearly over (room/waves.ts):
  // the time left is counted here from the fall.
  if (me.down && !s.fellAt) {
    s.fellAt = performance.now();
  } else if (!me.down) {
    s.fellAt = 0;
  }
  const lies = s.world.def.caves ? CAVES_DOWN : SURVIVAL_DOWN;
  const rest = isSurvival() && s.fellAt ? lies - (performance.now() - s.fellAt) / 1000 : 0;
  if (back !== undefined && !Number.isFinite(back)) {
    s.hud.down(s.fx.lie, back, Number.isNaN(back) ? HELD : OUT);
  } else {
    s.hud.down(s.fx.lie, back ?? Math.max(me.down / TICK_HZ, rest));
  }
  s.before = { ...me };
};

/** No own player: no last state, and his loops silent. */
export const ownGone = (s: CombatState) => {
  s.before = undefined;
  s.sabre?.hum();
  s.hum?.set(0, 1);
  s.buzzing?.set(0, 1);
  s.charging?.set(0, 1);
};
