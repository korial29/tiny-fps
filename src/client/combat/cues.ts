import { CHARGE_MAX, CHARGE_TAP, CHARGE_TICKS, RING_R } from '../../shared/constants/guns';
import { BLOW } from '../../shared/constants/health';
import { TAIL_BLOW } from '../gait/fists';
import type { PlayerState } from '../../shared/types';
import { reaping } from '../../shared/ninja/hook';
import { beam } from '../../shared/rail';
import { asRifle, lookAt } from '../../shared/repeater/rounds';
import { LINK_GRACE, hold, strength } from '../../shared/tesla/link';
import type { Link } from '../../shared/tesla/link';
import { TICK_HZ } from '../../shared/constants/core';
import type { World } from '../../shared/world';
import { db } from '../sfx/audio';
import type { Audio } from '../sfx/audio';
import type { Balls } from './balls';
import type { Tracer } from '../beams';
import type { Vec3 } from '../mesh';
import type { Zap } from '../tesla/types';
import { strike } from '../tesla/strike';
import { LEHMER, lehmer } from '../../shared/maths/rng';
import { HARPOON_RACK } from '../hunter/harpoon/constants';
import { SOUND } from '../sfx/sounds';
import {
  RELOADS,
  CRACKLE,
  TESLA_DB,
  WAIL,
  HEAVY_CUE,
  FIST_CUE,
  WHOOSH,
  RAKE,
  CUT_AIR,
  HEAVY_AIR,
  CRAWLER_PITCH,
  OWN_CRY_DB,
  RAIL_BOOT,
} from './constants';
import { voiceOf } from './events';
import { createGunfire } from './gunfire';
import type { Blade } from './types';
import { arms } from '../weapons/kit';
import { KIND } from '../../shared/survival/crawler/data';
import { kindOf } from '../survival/crawler/kin';

/** How charged a shot of `power` is, 0 to 1. */
export const heat = (power = 1) => (power - 1) / (CHARGE_MAX - 1);
/** How far a charge of `ticks` has gone past a tap, 0 to 1. */
export const filled = (ticks = 0) =>
  Math.min(1, Math.max(0, (ticks - CHARGE_TAP) / (CHARGE_TICKS - CHARGE_TAP)));

/** Whether a `charge` has just begun, `was` the last frame's: from none, or over again. */
export const begun = (charge = 0, was = 0) => charge > 0 && (!was || charge < was);

export const createCues = (
  world: World,
  audio: Pick<Audio, 'play'>,
  tracer: Pick<Tracer, 'flash' | 'laser' | 'tesla'>,
  balls: Pick<Balls, 'fire'>,
  voice: (id: number) => number,
  bodyOf: (id: number) => number | undefined,
  beast: (id: number) => boolean,
  hunter: (id: number) => boolean,
  team: (id: number) => number | undefined,
  /** Whether a player's pistol and rifle are the marine's: their own sounds (gunfire.ts). */
  marine: (id: number) => boolean = () => false,
) => {
  const gunfire = createGunfire(audio);
  let seq = 0;
  /** A little off the pitch each time, so that a burst does not drone: the next of the same sequence as rate(). */
  const jitter = () => (seq++ * 0.618) % 1;
  /** A little off the pitch each time, so that a burst does not drone. */
  const rate = () => 0.94 + 0.12 * ((seq++ * 0.618) % 1);
  /**
   * Player `id` cries out in pain, or as he goes down (`died`), at `at` (the own, centred): going
   * down, a brief cry of pain when the death is `dire` (dreadful()), else a groan; hers her own.
   */
  const cry = (id: number, died: boolean, at?: Vec3, dire = false) => {
    const r = rate();
    // A survival crawler bleeds no acid, and bursts as it dies with a wet crunch (survival/burst/);
    // so does the one riding a zombie as the zombie goes down (the user, 2026-12-12).
    const kind = kindOf(id);
    if (died && (kind === KIND.CRAWLER || kind === KIND.ZOMBIE)) {
      audio.play(SOUND.SEVER, at, at ? -1.5 : -3.5, r);
    }
    if (kind === KIND.CRAWLER) {
      if (!died) {
        audio.play(SOUND.XENO_PAIN, at, at ? -3 : -5, r * CRAWLER_PITCH);
      }
      return;
    }
    // The xeno screeches, never speaks, and its blood sizzles where it was hit.
    if (beast(id)) {
      audio.play(died ? SOUND.XENO_DEATH : SOUND.XENO_PAIN, at, at ? -0.9 : OWN_CRY_DB, r);
      audio.play(SOUND.ACID, at, at ? -4.4 : -6.9, r);
      return;
    }
    if (hunter(id)) {
      audio.play(died ? SOUND.HUNTER_DEATH : SOUND.HUNTER_PAIN, at, at ? -0.9 : OWN_CRY_DB, r);
      return;
    }
    if (died) {
      const her = !!bodyOf(id);
      const sound = dire
        ? her
          ? SOUND.HER_DEATH
          : SOUND.DEATH
        : her
          ? SOUND.HER_GROAN
          : SOUND.GROAN;
      // Her cries are her own: only the man's offset of each player is played on them.
      audio.play(sound, at, at ? -0.9 : OWN_CRY_DB, voiceOf(id) * r);
      return;
    }
    audio.play(SOUND.PAIN, at, at ? -0.9 : OWN_CRY_DB, voice(id) * r);
  };
  /** A shot; a charged one (`power` over 1) deeper and louder, with the long blast under it; `pitch` its place in a series. */
  const laser = (id: number, at?: Vec3, power = 1, harpoon = false, pitch = 1) => {
    if (harpoon) {
      audio.play(SOUND.HARPOON, at, at ? -2.5 : -5.2, rate());
      return;
    }
    if (marine(id)) {
      gunfire.shot(id, 'pistol', at, power);
    } else {
      audio.play(
        SOUND.LASER,
        at,
        db((at ? 0.7 : 0.5) * (1 + 0.15 * (power - 1))),
        pitch * rate() * (1 - 0.1 * (power - 1)),
      );
    }
    if (power > 1) {
      audio.play(SOUND.BLAST, at, db((at ? 0.5 : 0.35) * (0.4 + 0.15 * power)), 1.2 - 0.06 * power);
    }
  };

  /** Where the rail gun's bolt of `p` ends: the wall his look meets, or its range. */
  const end = (p: PlayerState): Vec3 => {
    const { o, d, t } = beam(world, p);
    return [0, 1, 2].map(i => o[i] + d[i] * t) as Vec3;
  };
  /** A laser rifle's shot of `p` from `from`, heard at `at` (the own when not given): a red flash and its punch. Its ball is the snapshot's, or the own launched now. */
  const lase = (p: PlayerState, from: Vec3, now: number, at?: Vec3) => {
    if (!at) {
      balls.fire(p, now);
    }
    tracer.flash(from, !at, -1);
    if (marine(p.id)) {
      gunfire.shot(p.id, 'rifle', at);
    } else {
      audio.play(SOUND.LASE, at, at ? -6 : -8, rate());
    }
  };
  /** A shot of the Hunter's shoulder cannon `p` from its muzzle `from`, heard at `at` (the own when not given): a red beam down his look. */
  const cannon = (p: PlayerState, from: Vec3, at?: Vec3, to = end(p)) => {
    tracer.laser(from, to);
    tracer.flash(from, !at, -1);
    audio.play(SOUND.HUNTER_LASER, at, -2.6, rate());
  };
  /**
   * A shot of the Hunter's wrist laser `p` from its muzzle `from`, heard at `at` (the own when not
   * given): the laser rifle's, a little deeper. The own ball goes down his look, or to `to`, the foe
   * locked on.
   */
  const pulse = (p: PlayerState, from: Vec3, now: number, at?: Vec3, to?: Vec3) => {
    if (!at) {
      balls.fire(asRifle(to ? { ...p, ...lookAt(p, to) } : p), now);
    }
    tracer.flash(from, !at, -1);
    audio.play(SOUND.LASE, at, at ? -5 : -7, 0.85 * rate());
  };
  /** The rail gun's ring of `p`, heard at `at` (the own when not given): lightning all round him and a deep crack. */
  const discharge = (p: PlayerState, at?: Vec3) => {
    tracer.tesla([p.x, p.y, p.z], RING_R);
    audio.play(SOUND.ZAP, at, at ? 0 : -1.9, 0.5);
    audio.play(SOUND.BLAST, at, at ? -4.4 : -6.9, 1.5);
  };
  /** A grenade leaves the launcher of `p` at `from`, heard at `at` (the own when not given): an orange flash and a hollow thump. */
  const thump = (p: PlayerState, from: Vec3, now: number, at?: Vec3) => {
    if (!at) {
      balls.fire(p, now);
    }
    tracer.flash(from, !at, 1);
    audio.play(SOUND.TACKLE, at, at ? -0.9 : -3.1, 0.55);
    audio.play(SOUND.DASH, at, at ? -6 : -9.1, 0.7);
  };

  /** The pitch of a bolt's buzz at `now` (ms): up and down WAIL[0] times a second, by WAIL[1] either way. */
  const wail = (now: number) => 1 + WAIL[1] * Math.sin(2 * Math.PI * WAIL[0] * (now / 1000));
  /** Seconds to the next crackle of each other player's bolt. */
  const crackles = new Map<number, number>();
  /** Everyone this frame, and each bolt's hold on its target as drawn here: the host's own deals the damage. */
  let runners: PlayerState[] = [];
  const links = new Map<number, Link>();
  /** The bolts' own numbers, in [-1, 1): where their branches strike (tesla/strike.ts). */
  const next = lehmer(11);
  const rnd = () => (next() / LEHMER) * 2 - 1;
  /** How strong the bolt of player `id` was last drawn, 0 to 1. */
  const grip = (id: number) => {
    const l = links.get(id);
    return l ? strength(l) : 0;
  };
  /**
   * The bolt of `p` this frame, from `from` to the first enemy or wall, swelling as it holds him. An other's, at `at`, crackles every CRACKLE seconds, up
   * and down in pitch as the own buzz goes; the own is the buzz.
   */
  const zap = (list: Zap[], p: PlayerState, from: Vec3, dt: number, now: number, at?: Vec3) => {
    const side = team(p.id);
    const foes = runners.filter(q => q.id !== p.id && !q.down && team(q.id) !== side);
    const { o, d, t, hit, at: on } = beam(world, p, foes);
    const tick = (now / 1000) * TICK_HZ;
    if (hit) {
      const l = hold(links.get(p.id), hit.id, tick, dt * TICK_HZ);
      links.set(p.id, l);
      // A new hold (none, another foe, or this one found again past LINK_GRACE): the clack of its grip.
      if (!l.held) {
        audio.play(SOUND.TESLA_CLACK, at, TESLA_DB.clack[at ? 1 : 0], rate());
      }
    } else if (tick - (links.get(p.id)?.at ?? tick) > LINK_GRACE) {
      links.delete(p.id);
    }
    // On the foe it holds, bending to him when he is only near the look (rail.ts).
    const b = on ?? (o.map((v, i) => v + d[i] * t) as Vec3);
    list.push({
      a: from,
      b,
      k: hit && grip(p.id),
      on: hit?.id,
      id: p.id,
      strike: strike(world, from, b, rnd),
    });
    if (!at) {
      return;
    }
    const left = (crackles.get(p.id) ?? 0) - dt;
    crackles.set(p.id, left > 0 ? left : CRACKLE);
    if (left <= 0) {
      audio.play(SOUND.RAIL, at, -3.1, wail(now));
    }
  };
  /** The players whose bolt went out at their last bolt(). */
  const arcing = new Set<number>();
  /**
   * The bolt of player `id` going out (`on`) or not this frame, heard at `at` (the own when not
   * given): a thunder crack as it starts, the ozone's hiss and a rumble as it stops.
   */
  const bolt = (id: number, on: boolean, at?: Vec3) => {
    if (on == arcing.has(id)) {
      return;
    }
    if (on) {
      arcing.add(id);
    } else {
      arcing.delete(id);
    }
    const [sound, level] = on
      ? [SOUND.TESLA_CRACK, TESLA_DB.crack]
      : [SOUND.TESLA_TAIL, TESLA_DB.tail];
    audio.play(sound, at, level[at ? 1 : 0], rate());
  };
  /** The katana's cuts heard so far: each the other take of its sound than the last. */
  let takes = 0;
  /** The swish of the cut `c`, at `at`; a heavy release's (c + HEAVY_CUE) longer, with more body. */
  const swish = (c: number, at?: Vec3, isHunter = false) => {
    if (c >= FIST_CUE + BLOW.CLAW_L) {
      const b = c - FIST_CUE;
      audio.play(
        b == TAIL_BLOW ? SOUND.STING : SOUND.CLAW,
        at,
        -4.4,
        RAKE[b - BLOW.CLAW_L] * rate(),
      );
      return;
    }
    if (c >= FIST_CUE) {
      audio.play(SOUND.SWISH, at, db(WHOOSH.gain[c - FIST_CUE]), WHOOSH.rate[c - FIST_CUE]);
      return;
    }
    const [k, heavy] = [c % HEAVY_CUE, c >= HEAVY_CUE];
    if (isHunter) {
      audio.play(SOUND.HUNTER_BLADE_SWISH, at, db(heavy ? 1 : 0.7), rate() * (heavy ? 0.82 : 1));
      return;
    }
    const { sound, gain, rate: pace } = CUT_AIR[k];
    audio.play(
      (heavy ? SOUND.KATANA_HEAVY_A : sound) + (takes++ % 2),
      at,
      db(gain * (heavy ? HEAVY_AIR : 1)),
      pace * rate(),
    );
  };

  /** The kusarigama of `p` swung, at `at`: its weight whirled for a throw, or a sweep of its sickle. */
  const kusari = (p: PlayerState, at?: Vec3) =>
    audio.play(
      reaping(p) ? SOUND.NINJA_REAP : SOUND.NINJA_WHIRL,
      at,
      at ? -2 : -4,
      at || reaping(p) ? rate() : 1,
    );
  /** Its sickle biting into a foe. */
  const bite = (at?: Vec3) => {
    audio.play(SOUND.NINJA_HIT, at, 0, 0.75 * rate());
    audio.play(SOUND.TACKLE, at, -8, 1.3);
  };

  /** Sounds to play later: when (ms), which, where, and how loud and fast. */
  const later: [number, number, Vec3 | undefined, number, number][] = [];
  let clock = 0;
  /** Plays `id` now, or once the thumb or the finger presses the button of a weapon taken for the first time, `first` its kind. */
  const boot = (id: number, at: Vec3 | undefined, g: number, r: number, first: number) =>
    first < 0
      ? audio.play(id, at, db(g), r)
      : later.push([clock + 1000 * arms.pressAt(first), id, at, g, r]);
  /** The sounds of a swap as it passes its cues (CUES), the boot of a gun that comes to hand or whose swap is done, and the hiss of an overheating, at `at`. `ninja`: his nocking goes by the rifle's cues, as the gun's once were. `marines`: his pistol's and rifle's own (gunfire.ts). */
  const reloads = (
    was: Blade,
    now: Blade,
    at?: Vec3,
    first = -1,
    harpoon = false,
    ninja = false,
    marines = false,
  ) => {
    const [a, b, r] = [
      arms.swapOf(was, harpoon || ninja),
      arms.swapOf(now, harpoon || ninja),
      +!!now.railed,
    ];
    const own = marines && !r && !now.flaked ? (now.rifled ? 'rifle' : 'pistol') : undefined;
    if (own) {
      gunfire.reload(own, a, b, at);
    } else if (harpoon) {
      // The Hunter's harpoon racks its next bolt in from behind (harpoonFeed(), from HARPOON_RACK);
      // his shoulder cannon reloads in silence (the user, 2026-11-24).
      if (!r && a < HARPOON_RACK && b >= HARPOON_RACK) {
        audio.play(SOUND.HARPOON_RELOAD, at, -2);
      }
    } else if (now.flaked) {
      // The flak shotgun broken open, its shells pushed home, snapped shut (FLAK_CUES).
      arms.FLAK_CUES.forEach(
        (c, i) =>
          a < c &&
          b >= c &&
          audio.play([SOUND.FLAK_BREAK, SOUND.FLAK_SHELLS, SOUND.FLAK_SNAP][i], at, i ? -1 : -2),
      );
    } else {
      // The click of the slap home loud (the user, 2026-11-09).
      const cue = r || ninja ? r : now.rifled ? 3 : 2;
      arms.CUES[cue].forEach(
        (c, i) => a < c && b >= c && audio.play(RELOADS[cue][i], at, !r && i ? 0 : -3.1),
      );
    }
    const h = arms.handOf(now);
    if (harpoon && h == 3) {
      // The Hunter's disc snaps its blades out as it comes to hand (DISC_OPEN): no button to
      // boot. Not while it is thrown: the hand comes up empty.
      if (arms.handOf(was) != h && !now.clip) {
        audio.play(SOUND.HUNTER_DISC_OPEN, at, 0, rate());
      }
    } else if (harpoon && h == 0) {
      // The Hunter's harpoon unfolds as it comes to hand (HARPOON_DRAW): no button to boot.
      if (arms.handOf(was) != h) {
        audio.play(SOUND.HARPOON_OPEN, at, -2);
      }
    } else if (h == 4 && !harpoon) {
      // The flak shotgun has nothing to boot: it comes to hand with a check of its action, shut.
      if (arms.handOf(was) != h) {
        audio.play(SOUND.FLAK_SNAP, at, -7);
      }
    } else if (own && h >= 0 && h != 1 && arms.handOf(was) == h) {
      // No whine: the gun is no energy weapon to the ear. Its catch, once the reload is over.
      if (a >= 0 && b < 0) {
        gunfire.ready(own, at);
      }
    } else if (
      h != 1 &&
      h >= 0 &&
      // The shoulder cannon's reload ends in silence too: it boots only as it comes to hand.
      (arms.handOf(was) != h || (a >= 0 && b < 0 && !(harpoon && r)))
    ) {
      boot(SOUND.BOOT, at, 0.5, r ? RAIL_BOOT : 1, first);
    }
    // The rail gun overheating hisses.
    if (now.hot && !was.hot) {
      audio.play(SOUND.HISS, at, -1.9);
    }
  };
  /** The shing of the katana coming into the hand or leaving it (not when it is lost). */
  const shing = (was: Blade, now: Blade, at?: Vec3, first = -1, isHunter = false) => {
    if (!!was.wield == !!now.wield || !(now.wield || now.blade)) {
      return;
    }
    const sound = isHunter
      ? now.wield
        ? SOUND.HUNTER_BLADE_DRAW
        : SOUND.HUNTER_BLADE_SHEATHE
      : now.wield
        ? SOUND.IGNITE
        : SOUND.KATANA_SHEATHE;
    if (now.wield) {
      // The Hunter's blades slide out each time they are taken, after the press (body.ts): their
      // sound with them, not only on a first taking (the user, 2026-11-24).
      // boot() takes a gain, not decibels: at 0 the draw was silent (the user, 2026-11-24: not heard).
      boot(sound, at, isHunter ? 1 : 0.6, isHunter ? rate() : 1, isHunter ? 1 : first);
    } else {
      audio.play(sound, at, isHunter ? -2.5 : -4.4, isHunter ? rate() : 1);
    }
  };
  /** Plays the boots whose press has come, at `now` (ms). */
  const advance = (now: number, all: PlayerState[]) => {
    clock = now;
    runners = all;
    // The boots waiting for their press.
    for (let i = later.length; i--;) {
      const [t, id, at, g, r] = later[i];
      if (now >= t) {
        audio.play(id, at, db(g), r);
        later.splice(i, 1);
      }
    }
  };
  return {
    rate,
    jitter,
    cry,
    laser,
    lase,
    cannon,
    pulse,
    discharge,
    thump,
    zap,
    bolt,
    grip,
    wail,
    swish,
    kusari,
    bite,
    reloads,
    shing,
    end,
    advance,
  };
};
