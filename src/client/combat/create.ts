import { throwHand } from '../ninja/wind';
import {
  ARMOR_MAX,
  CHARGE_MAX,
  CHARGE_TAP,
  MAX_PITCH,
  RECOIL,
  TICK_HZ,
  BLOW,
} from '../../shared/constants';
import { strike } from '../../shared/blade';
import { blowOf, blowing } from '../gait';
import { powerOf, sabering } from '../../shared/gun';
import { eyeHeight } from '../../shared/physics';
import { lobbed } from '../../shared/plasma';
import { ARROW, ARROW_FULL } from '../../shared/ninja/constants';
import { CUT, KEY, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { db } from '../audio';
import type { Audio, Loop } from '../audio';
import type { Balls } from '../balls';
import type { Tracer } from '../beams';
import type { Effects } from '../effects';
import {
  NADE_MUZZLE,
  RIFLE_MUZZLE,
  aimed,
  charge,
  firsts,
  focus,
  kindOf,
  tip,
  handOf,
} from '../gun';
import type { Hud } from '../hud';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx';
import { BUZZ, HEAVY_CUE, FIST_CUE, THUD } from './constants';
import { createCues, filled, heat } from './cues';
import { muzzleOf, fired, swung, struck, voiceOf, life, dreadful } from './events';
import { FLAK_SHAKE, blast, bucked, kickOf, landed } from './flak';
import { burstAll } from './bursts';
import type { Combat, Blade } from './types';
import { SURVIVAL_DOWN } from '../../shared/survival';
import { isNeutral } from '../survival/look';

export const createCombat = (
  world: World,
  audio: Pick<Audio, 'play'> & Partial<Pick<Audio, 'loop'>>,
  hud: Pick<Hud, 'vitals' | 'hit' | 'down' | 'banner'>,
  fx: Pick<Effects, 'fire' | 'cut' | 'wound' | 'lie' | 'quake' | 'blow' | 'punch'>,
  tracer: Pick<
    Tracer,
    | 'flash'
    | 'burst'
    | 'impact'
    | 'blast'
    | 'smoke'
    | 'orbs'
    | 'update'
    | 'mount'
    | 'crackle'
    | 'laser'
    | 'landed'
    | 'charging'
    | 'lightning'
    | 'tesla'
  > &
    Partial<Pick<Tracer, 'ricochet' | 'streak'>>,
  ctl: { pitch: number },
  balls: Pick<Balls, 'fire' | 'frame'> & Partial<Pick<Balls, 'flak' | 'bounced'>>,
  /** The muzzle of a runner's long gun as last drawn, from his feet (Renderer.muzzle()). */
  drawn?: (id: number) => Vec3 | undefined,
  /** The pitch of a player's voice (voiceOf()). */
  voice: (id: number) => number = voiceOf,
  /** A player's BODY: his death cries' voice. */
  bodyOf: (id: number) => number | undefined = () => undefined,
  /** Whether a player is a xenomorph: its own cries, its acid, its hiss at a tail's charge, its shriek at a dash. */
  beast: (id: number) => boolean = () => false,
  /** Whether a player fires the Hunter's harpoon rather than a plasma ball. */
  hunter: (id: number) => boolean = () => false,
  /** Whether a player is a ninja: his own weapons throw steel and wood, not plasma (the user, 2026-11-30). */
  ninja: (id: number) => boolean = () => false,
): Combat => {
  /** The own player after each live step that fired, since the last frame, and how many balls it threw. */
  let pending: PlayerState[] = [];
  let thrown: number[] = [];
  /** When a flak shard's ping was last heard (ms), and how many. */
  const pinged = { ping: -Infinity, n: 0 };
  let before: PlayerState | undefined;
  /** When the own runner fell, by performance.now(); 0 while he is up. */
  let fellAt = 0;
  let held = false;
  /** Seconds since the last buzz of the saber locks. */
  let buzz = 0;
  /** The `shots` of each other player at the last frame, and what the katana reads of him. */
  const seen = new Map<number, number>();
  /** The health of each other player at the last frame, whether he was down, and his vertical speed. */
  const lives = new Map<number, [number, boolean, number]>();
  const blades = new Map<number, Blade>();
  /** The own cuts started in the live steps since the last frame. */
  let cuts: number[] = [];
  const {
    rate,
    jitter,
    cry,
    laser,
    lase,
    cannon,
    discharge,
    thump,
    zap,
    wail,
    swish,
    reloads,
    shing,
    advance,
  } = createCues(world, audio, tracer, balls, voice, bodyOf, beast, hunter);
  /**
   * A ninja's throw or shot, heard from `at` (his own when undefined): by the weapon in his hand
   * (the others' `power` is not on the wire), a smoke bomb tossed underhand.
   */
  const throwCue = (p: PlayerState, at?: Vec3) => {
    const [sound, db] = lobbed(p)
      ? [SOUND.NINJA_KUNAI, -4]
      : p.sided
        ? [SOUND.NINJA_SHURIKEN, -1.5]
        : p.railed
          ? [SOUND.NINJA_SPIKE, -3]
          : p.rifled
            ? [SOUND.NINJA_KUNAI, -1]
            : [SOUND.NINJA_BOW, 0];
    audio.play(sound, at, db, lobbed(p) ? 0.8 * rate() : rate());
  };
  /** Each other player's charge at the last frame: the strength of his next shot. */
  const charges = new Map<number, number>();
  /** Each other player's dash timer at the last frame: a xenomorph's dash is heard as it goes up. */
  const dashed = new Map<number, number>();
  /** The muzzle of a runner's gun (his rail gun's in hand), as he fires at what he looks at. */
  const gun = (p: PlayerState): Vec3 => {
    // A long gun is shouldered, which only the drawn runner knows (soldier.ts).
    const d = p.railed || p.rifled || p.flaked ? drawn?.(p.id) : undefined;
    return d
      ? [p.x + d[0], p.y + d[1], p.z + d[2]]
      : tip(...aimed(p, focus(p, world)[0]), kindOf(p), hunter(p.id) && !!p.sided);
  };
  /** The own rail gun's hum and its bolt's buzz, started when it is first in hand. */
  let hum: Loop | undefined;
  let buzzing: Loop | undefined;
  let charging: Loop | undefined;
  /** The weapon in the hand of `p`: 0 the gun, 1 the katana, 2 the rail gun, -1 none. */
  /** Whether a player's swing is a blow of his fists: no weapon at all. */
  const fists = (p?: Blade) => !!p && (!p.blade || !!p.fists) && handOf(p) < 0;
  /** Whether the weapon in a player's hand has just come to it for the first time (firsts()). */
  const fresh = firsts();

  /** The own shoulder cannon's lock (lock()). */
  let locked: Vec3 | undefined;
  return {
    lock(at) {
      locked = at;
    },
    step(a, b) {
      const n = fired(a, b);
      if (n && b) {
        pending.push({ ...b });
        thrown.push(n);
      }
      // The flak shotgun's shot throws its balls at once: one kick.
      if (n && b?.flaked) {
        ctl.pitch = Math.min(MAX_PITCH, ctl.pitch + kickOf(bucked(n)));
        fx.fire(FLAK_SHAKE[+bucked(n)], true);
      }
      for (let i = 0; i < (b?.flaked ? 0 : n); i++) {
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
        // The Hunter's shoulder cannon jolts the view as a plain shot.
        const cannon = !!b?.railed && hunter(b.id);
        const shot = nade || (b?.railed && !cannon) ? 3 : cannon ? 1 : b?.power;
        if (heavy && !nade) {
          fx.fire(shot, true);
        } else {
          fx.fire(shot);
        }
      }
      const xeno = !!b && beast(b.id);
      const c = swung(a, b, xeno);
      if (c >= 0) {
        cuts.push(fists(b) ? FIST_CUE + blowOf(b!, xeno) : c + (b?.heavy ? HEAVY_CUE : 0));
      }
      if (b && struck(a, b, xeno) && fists(b)) {
        fx.blow(blowOf(b, xeno));
      } else if (b && struck(a, b)) {
        fx.cut(b.cut ?? 0);
        // The ARC cut throws its arc of energy at its strike.
        if (b.cut == CUT.ARC_L || b.cut == CUT.ARC_R) {
          pending.push({ ...b });
        }
      }
    },

    frame(v, me, others, keys, dt, now = 0) {
      advance(now);
      tracer.update(dt);
      if (me) {
        const was = before;
        if (was && me.hits != was.hits) {
          audio.play(SOUND.HIT);
          hud.hit();
          // A blow of the fists that landed: a thud, and a hook or a lunge kicks the look.
          if (fists(me)) {
            const b = blowOf(me, beast(me.id));
            audio.play(SOUND.TACKLE, undefined, db(THUD[0][b]), THUD[1]);
            if (b >= BLOW.HOOK) {
              fx.punch();
            }
          }
          if (me.wield) {
            audio.play(hunter(me.id) ? SOUND.HUNTER_BLADE_HIT : SOUND.ZAP);
          }
        }
        // The xenomorph hisses as it starts to charge its tail (its dash's shriek is foley.ts's).
        if (was && beast(me.id) && !(was.charge ?? 0) && (me.charge ?? 0) > 0 && !me.down) {
          audio.play(SOUND.XENO_HISS, undefined, -5.2, rate());
        }
        const f = fresh(me) ? handOf(me) : -1;
        if (was) {
          // The Hunter's pistol (`sided`) sounds as the marine's gun.
          shing(was, me, undefined, f, hunter(me.id));
          reloads(was, me, undefined, f, hunter(me.id) && !me.sided);
        } else if (me.wield) {
          // The first frame: a blade he spawns with (the Hunter's, the ninja's) is drawn by the own
          // body (body.ts), so it sounds too.
          shing({ ...me, wield: false }, me, undefined, f, hunter(me.id));
        }
        // A hit on the armour hurts as one on the health. Each pickup has its sound: an armour,
        // a health pack, an ammo pack (more rounds in a gun he had); a gun taken is the gun's.
        if (was && life(me) < life(was)) {
          const died = me.down > 0 && !was.down;
          audio.play(died ? SOUND.DOWN : SOUND.HURT);
          cry(me.id, died, undefined, dreadful({ life: life(was), vy: was.vy }, me));
          fx.wound();
        } else if (was && life(me) > life(was) && !was.down) {
          // The super armour: past what a vest gives, its own sound and its name on the screen.
          const plated = (me.armor ?? 0) > ARMOR_MAX && (me.armor ?? 0) > (was.armor ?? 0);
          audio.play(
            plated
              ? SOUND.PLATE_TAKE
              : (me.armor ?? 0) > (was.armor ?? 0)
                ? SOUND.ARMOR
                : SOUND.PACK,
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
        // gun picked up: it rises on each shot, silently (the user, 2026-11-24).
        if (
          was &&
          ((was.ammo < 0 && me.ammo >= 0) || (!hunter(me.id) && (me.rail ?? -1) > (was.rail ?? -1)))
        ) {
          audio.play(SOUND.GUN);
        } else if (
          was &&
          ((was.ammo >= 0 && me.ammo > was.ammo) ||
            ((was.rifle ?? -1) >= 0 && (me.rifle ?? -1) > (was.rifle ?? -1)) ||
            ((was.flak ?? -1) >= 0 && (me.flak ?? -1) > (was.flak ?? -1)))
        ) {
          audio.play(SOUND.AMMO);
        } else if (was && (was.flak ?? -1) < 0 && (me.flak ?? -1) >= 0) {
          // The flak shotgun taken at its rack.
          audio.play(SOUND.GUN);
        }
        const trigger = !!(keys & KEY.FIRE);
        if (
          trigger &&
          !held &&
          (me.flaked ? me.flak : me.railed ? me.rail : me.ammo) == 0 &&
          !me.down
        ) {
          audio.play(SOUND.DRY);
        }
        held = trigger;
        // A soft hum while the rail gun is in hand; while its bolt goes out, an electric buzz
        // over it, its pitch going up and down.
        if (me.railed || hum) {
          hum ??= audio.loop?.(SOUND.HUM);
          buzzing ??= audio.loop?.(SOUND.BUZZ);
          // The Hunter's shoulder cannon takes the rail gun's slot but not its hum (the user,
          // 2026-11-24: no sound while it reloads).
          const on = me.railed && !me.down && !hunter(me.id) && !ninja(me.id);
          hum?.set(on ? 0.18 : 0, 1);
          buzzing?.set(on && me.zapping ? 0.55 : 0, wail(now));
        }
        // The plasma gun charging (the user, 2026-11-09): a whine past a tap, rising with the
        // charge, louder as it fills.
        if (me.ammo >= 0 || charging) {
          charging ??= audio.loop?.(SOUND.CHARGE);
          // The xenomorph's charge is its tail's: no gun whine (the user, 2026-11-23).
          const off =
            me.wield ||
            me.down ||
            beast(me.id) ||
            (hunter(me.id) && me.railed) ||
            ninja(me.id) ||
            (me.charge ?? 0) < CHARGE_TAP;
          const c = off ? -1 : filled(me.charge);
          charging?.set(c < 0 ? 0 : 0.2 + 0.25 * c, 0.8 + 1.2 * Math.max(c, 0));
        }
        // The ninja's yumi drawn: the bamboo creaks as the pull starts.
        if (
          ninja(me.id) &&
          !me.wield &&
          !me.sided &&
          !me.railed &&
          !me.rifled &&
          (me.charge ?? 0) > 0 &&
          !(before?.charge ?? 0)
        ) {
          audio.play(SOUND.NINJA_BOW_DRAW, undefined, -3);
        }
        const rail = me.rail ?? -1;
        // The ninja's darts are counted as they are, as his other weapons.
        const counted = ninja(me.id);
        // The Hunter's `rail` counts down to his cannon's next shot back and `cap` holds its shots
        // (gun.ts): the shots left, nothing in reserve.
        const own = hunter(me.id);
        // The Hunter's pistol in hand shows its own shots and battery (`side`, `sideMag`).
        const side = !!me.sided;
        hud.vitals(
          me.hp,
          side ? (me.side ?? -1) : me.ammo,
          !!me.blade,
          !!me.wield,
          rail < 0 ? -1 : own ? 0 : counted ? rail : charge(rail),
          !!me.railed,
          me.flaked
            ? (me.shells ?? 0)
            : me.rifled
              ? own
                ? +!me.clip
                : (me.clip ?? 0)
              : me.railed
                ? own || counted
                  ? (me.cap ?? 0)
                  : charge(me.cap ?? 0)
                : side
                  ? (me.sideMag ?? 0)
                  : (me.mag ?? 0),
          !!me.reload,
          me.rifle ?? -1,
          !!me.rifled,
          me.nades ?? 0,
          me.armor ?? 0,
          !!me.fists,
          side,
          side ? me.ammo : (me.side ?? -1),
          me.flak ?? -1,
          !!me.flaked,
        );
        cuts.forEach(c => swish(c, undefined, hunter(me.id) && c < FIST_CUE));
        // Survival holds the count at DOWN_TICKS until SURVIVAL_DOWN is nearly over (room/waves.ts):
        // the time left is counted here from the fall.
        if (me.down && !fellAt) {
          fellAt = performance.now();
        } else if (!me.down) {
          fellAt = 0;
        }
        const rest =
          isNeutral() && fellAt ? SURVIVAL_DOWN - (performance.now() - fellAt) / 1000 : 0;
        hud.down(fx.lie, Math.max(me.down / TICK_HZ, rest));
        before = { ...me };
      } else {
        before = undefined;
        hum?.set(0, 1);
        buzzing?.set(0, 1);
        charging?.set(0, 1);
      }
      let from: Vec3 | undefined;
      if (v) {
        // The own shots: a flash on the muzzle, and their balls, which leave it.
        const [, u, f] = basis(v.yaw, v.drawn);
        from = muzzleOf(v);
        tracer.mount(from);
        for (const [k, p] of pending.entries()) {
          // A double damage running: its sound over the shot's.
          if (p.fury) {
            audio.play(SOUND.FURY, undefined, -1.5);
          }
          if (p.flaked) {
            // One barrel's shards or both barrels' pellets, from the barrels that fired.
            const buck = bucked(thrown[k]);
            balls.flak?.(p, now, buck);
            blast(tracer, audio, from, basis(v.yaw, v.drawn)[0], buck, p.shells ?? 0, true);
            continue;
          }
          // The Hunter's disc, in the laser rifle's slot (the user, 2026-11-23).
          const discShot = hunter(p.id) && !!p.rifled;
          if (p.wield && !discShot) {
            balls.fire(p, now);
            continue;
          }
          if (ninja(p.id)) {
            // His throws leave his hand, his arrows and darts their bow and tube: no flash.
            balls.fire(p, now);
            throwCue(p);
            continue;
          }
          if (lobbed(p)) {
            // The launcher's mouth, under and behind the rifle's.
            const [dy, dz] = [NADE_MUZZLE[1] - RIFLE_MUZZLE[1], RIFLE_MUZZLE[2] - NADE_MUZZLE[2]];
            thump(p, from.map((c, i) => c + u[i] * dy + f[i] * dz) as Vec3, now);
            continue;
          }
          if (p.rifled && !discShot) {
            lase(p, from, now);
            continue;
          }
          if (hunter(p.id) && p.railed) {
            // From the shoulder cannon's muzzle as the own view draws it.
            cannon(p, from, undefined, locked);
            continue;
          }
          if (p.railed) {
            discharge(p);
            continue;
          }
          // The Hunter's pistol fires plasma, as the marine's gun.
          const harpoon = hunter(p.id) && !discShot && !p.sided;
          balls.fire(p, now, harpoon, discShot);
          if (discShot) {
            audio.play(SOUND.HUNTER_DISC_THROW, undefined, -2.3, rate());
          } else {
            tracer.flash(from, true, heat(p.power), hunter(p.id) && !!p.sided);
            laser(undefined, p.power, harpoon);
          }
        }
      }
      // The muzzles charging: the own, and every other gun in hand.
      const hot: { p: Vec3; k: number }[] = [];
      // With a weapon to throw in hand the ninja's `charge` is a throw's wind-up (shared/ninja/throw.ts), not a muzzle's.
      if (
        from &&
        me &&
        !me.wield &&
        !(ninja(me.id) && throwHand(me) >= 0) &&
        !beast(me.id) &&
        (me.charge ?? 0) >= CHARGE_TAP
      ) {
        hot.push({ p: from, k: filled(me.charge) });
      }
      pending = [];
      thrown = [];
      cuts = [];
      // The rail guns' bolts: the own from its muzzle, the others' from theirs.
      const zaps: { a: Vec3; b: Vec3 }[] = [];
      if (from && me?.zapping && !(hunter(me.id) && me.railed)) {
        zap(zaps, me, from, dt, now);
      }
      for (const p of others) {
        const was = seen.get(p.id);
        const at: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
        if (p.zapping && !(hunter(p.id) && p.railed)) {
          zap(zaps, p, gun(p), dt, now, at);
        }
        if (was !== undefined && p.shots != was && p.fury) {
          audio.play(SOUND.FURY, at, -1.5);
        }
        if (was !== undefined && p.shots != was && p.flaked) {
          // His flak shotgun's shot: its balls come with the snapshots.
          const buck = bucked((p.shots - was) & 255);
          blast(tracer, audio, gun(p), basis(p.yaw, p.pitch)[0], buck, p.shells ?? 0, false, at);
        } else if (was !== undefined && p.shots != was && ninja(p.id) && !p.wield) {
          throwCue(p, at);
        } else if (was !== undefined && p.shots != was && lobbed(p)) {
          thump(p, gun(p), now, at);
        } else if (was !== undefined && p.shots != was && hunter(p.id) && p.railed) {
          cannon(p, gun(p), at);
        } else if (was !== undefined && p.shots != was && p.railed) {
          discharge(p, at);
        } else if (was !== undefined && p.shots != was && hunter(p.id) && p.rifled) {
          audio.play(SOUND.HUNTER_DISC_THROW, at, -2.3, rate());
        } else if (was !== undefined && p.shots != was && p.rifled) {
          lase(p, gun(p), now, at);
        } else if (was !== undefined && p.shots != was) {
          // His charge at the last frame gives the strength of the shot.
          const c = charges.get(p.id) ?? 0;
          const power = c >= CHARGE_TAP ? Math.min(powerOf(c), CHARGE_MAX) : 1;
          tracer.flash(gun(p), false, heat(power), hunter(p.id) && !!p.sided);
          laser(at, power, hunter(p.id) && !p.sided);
        }
        seen.set(p.id, p.shots);
        const lived = lives.get(p.id);
        if (lived && life(p) < lived[0]) {
          cry(p.id, p.down > 0 && !lived[1], at, dreadful({ life: lived[0], vy: lived[2] }, p));
        }
        lives.set(p.id, [life(p), p.down > 0, p.vy]);
        // Another xenomorph: a hiss as its tail charges, a shriek as it dashes (its timer went up).
        const charged = charges.get(p.id);
        if (charged !== undefined && beast(p.id) && !p.down) {
          if (!charged && (p.charge ?? 0) > 0) {
            audio.play(SOUND.XENO_HISS, at, -4.4, rate());
          }
          if (p.dash > (dashed.get(p.id) ?? Infinity)) {
            audio.play(SOUND.SHRIEK, at, -1.9, rate());
          }
        }
        charges.set(p.id, p.charge ?? 0);
        dashed.set(p.id, p.dash);
        if (
          (p.charge ?? 0) >= CHARGE_TAP &&
          p.ammo >= 0 &&
          !p.wield &&
          !(ninja(p.id) && throwHand(p) >= 0) &&
          !p.down
        ) {
          hot.push({ p: gun(p), k: filled(p.charge) });
        }
        const old = blades.get(p.id);
        const c = swung(old, p, beast(p.id));
        if (c >= 0) {
          const cue = fists(p) ? FIST_CUE + blowOf(p, beast(p.id)) : c + (p.heavy ? HEAVY_CUE : 0);
          swish(cue, at, hunter(p.id) && cue < FIST_CUE);
        }
        // A blow of his fists the host counted: a thud, and the own player knocked when it is he
        // that the blow reaches.
        if (old && p.hits != old.hits && fists(p) && p.swing) {
          const b = blowOf(p, beast(p.id));
          audio.play(SOUND.TACKLE, at, db(THUD[0][b]), THUD[1]);
          if (me && !me.down && strike(world, p, [me], blowing(p, beast(p.id))).length) {
            fx.blow(b, true);
          }
        }
        const f = fresh(p) ? handOf(p) : -1;
        if (old) {
          shing(old, p, at, f, hunter(p.id));
          reloads(old, p, at, f, hunter(p.id) && !p.sided);
        }
        blades.set(p.id, {
          swing: p.swing,
          cut: p.cut,
          wield: p.wield,
          blade: p.blade,
          fists: p.fists,
          heavy: p.heavy,
          charge: p.charge,
          down: p.down,
          railed: p.railed,
          ammo: p.ammo,
          reload: p.reload,
          rifled: p.rifled,
          clip: p.clip,
          flaked: p.flaked,
          flak: p.flak,
          hits: p.hits,
        });
        // A runner drained by the rail gun's bolt, or shocked by the katana, crackles.
        if ((p.zap && p.stun > 0) || p.slow) {
          tracer.crackle([p.x, p.y + 1, p.z]);
        }
      }
      tracer.charging(hot);
      tracer.lightning(zaps);
      // Each saber lock, once: sparks where the blades cross, between the two, and a buzz.
      buzz += dt;
      const all = me ? [me, ...others] : others;
      for (const p of all) {
        // A glory kill's lock has no blades to cross.
        const f = sabering(p) && p.wield ? all.find(q => q.id === p.foe) : undefined;
        if (f && (p.id < f.id || !f.lock)) {
          const at: Vec3 = [(p.x + f.x) / 2, (p.y + f.y) / 2 + 1.45, (p.z + f.z) / 2];
          tracer.crackle(at);
          if (buzz > BUZZ) {
            audio.play(SOUND.ZAP, at, -9.1, 0.8 + 0.4 * jitter());
          }
        }
      }
      buzz = buzz > BUZZ ? 0 : buzz;
      for (const id of seen.keys()) {
        if (!others.some(p => p.id == id)) {
          seen.delete(id);
          lives.delete(id);
          blades.delete(id);
          charges.delete(id);
          dashed.delete(id);
        }
      }
      const { orbs, bursts: flown } = balls.frame(
        now,
        id => {
          const p = id == me?.id ? me : others.find(q => q.id == id);
          // Seated, his balls are his rover's bolts: they leave from its lasers, where they are.
          return !p || p.mode === MODE.RIDE ? undefined : p === me ? from : gun(p);
        },
        (kind, at) =>
          audio.play(
            kind === 'return' ? SOUND.HUNTER_DISC_RETURN : SOUND.HUNTER_DISC_CATCH,
            at,
            kind === 'return' ? -2.8 : -1.2,
            rate(),
          ),
        // The Hunter's pistol's balls are yellow (the user, 2026-11-28).
        id => {
          const p = id == me?.id ? me : others.find(q => q.id == id);
          return !!p?.sided && hunter(id);
        },
        // A ninja's grenades are smoke bombs.
        ninja,
      );
      tracer.orbs(orbs);
      // The flak shotgun's shards and pellets bouncing and bursting: sparks and pings.
      const bursts = landed(tracer, audio, balls.bounced?.() ?? [], flown, now, pinged);
      // The shoulder cannon's balls that struck: a thunderclap's shock where each did.
      for (const at of tracer.landed()) {
        audio.play(SOUND.HUNTER_SHOCK, at, 1.5, rate());
      }
      burstAll(world, audio, tracer, fx, me, bursts, rate);
    },
  };
};
