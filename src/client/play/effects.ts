// Camera feel, fed each frame: field of view, eye height, roll and speed lines. No DOM, times in
// seconds, unit-tested. It only moves what is drawn: the inputs sent keep the real eye and angles.
import { HEAVY_MAX, OPEN_TICKS } from '../../shared/constants/blade';
import { BLOW } from '../../shared/constants/health';
import {
  DASH_COOLDOWN,
  DASH_TICKS,
  SPRINT_SPEED,
  STUMBLE_TICKS,
} from '../../shared/constants/movement';
import { RUN_SPEED, STEP_H } from '../../shared/constants/core';
import { HEAT_MAX } from '../../shared/constants/guns';
import { ZAP_HZ } from '../body/data/aim';
import { ZAP_SURGE, ZAP_VIEW } from '../tesla/constants';
import { clamp } from '../../shared/maths/clamp';
import { eyeHeight, floored, speedOf } from '../../shared/physics';
import { CUT, EV, KEY, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { clawSide } from '../gait/fists';
import { cue, fire, sample, tick } from '../clip/clip';
import { EYE_HARD, EYE_KICK, EYE_LEAP, EYE_REACH, EYE_ROLL, HARD_SHAKE, REACH } from '../clip/eye';
import { flight, fly } from '../clip/flight';
import { ease as smooth } from '../shape/ease';
import { sink, sinkOn } from '../clip/sink';
import { ledgeEye, ledgeEyeOn } from '../clip/ledge-eye';
import { EYE_DIP, EYE_DROP, EYE_LEAN, EYE_RATE, EYE_TICKS } from '../clip/vault';
import { createSway } from './sway/sway';
import { balanceOf, createStagger, staggerOn } from '../gait/stagger';
import { VIEW_DIP, VIEW_JOLT } from '../gait/data/stagger';

/** What happened in the live steps since the last frame: predictor.events(). */
export interface Hit {
  ev: number;
  fall: number;
}

export interface Effects {
  /** Vertical eye offset from the physics eye, metres: the eye height eased, the bob, the landing dip, the jump lift. */
  dy: number;
  /** Radians added to the look pitch (positive looks up): the grab settle and the climb arc. */
  pitch: number;
  /** Radians, positive leans right. */
  roll: number;
  /** Radians added to the look's yaw (positive turns left): a jump's push. */
  yaw: number;
  /** Degrees added to the vertical field of view. */
  fov: number;
  /** 0 to 1: the speed lines, and the touch of vignette that goes with them. */
  lines: number;
  /** No foe is outlined: a cinematic's picture (boss/intro/). */
  plain?: boolean;
  /** Steps walked on a floor or a wall: each whole number is a footfall. */
  stride: number;
  /** 0 to 1: the red halo round the view of a hit, of any weapon, or a tackle: full at the hit and gone in under a second. */
  hurt: number;
  /**
   * The kick of the gun in the hand, 1 at a shot (up to 3 for a charged one) and gone in a tenth of
   * a second; the Hunter's pistol's 2 (up to 5), gone in a fifth.
   */
  kick: number;
  /** 0 to 1: how far the view has gone down to the floor, while the own player is down. */
  lie: number;
  /** He watches his own death from outside (victim/death.ts), as of the last frame. */
  outside: boolean;
  /** 0 to 1: the white light of the orbital station's lasers on the own player (glareAt()). */
  glare: number;
  /** How strongly the own Tesla bolt holds its target, 0 to 1: set by the frame before update() (Tracer.held()). */
  held: number;
  /**
   * The weapon's inertia on the mouse (sway/): radians added to the yaw, pitch and roll the own
   * body is drawn with, so its hands trail a turn of the look. The camera keeps the real look.
   */
  hand: [number, number, number];
  /**
   * The own player fired a shot of `power` (1 to CHARGE_MAX): a shake of the eye, the look and the
   * roll, and the kick of the gun, much stronger for a charged one. `heavy`: the Hunter's pistol, a
   * hand cannon that kicks twice as hard and settles slower (the user, 2026-11-28: a Desert Eagle).
   */
  fire(power?: number, heavy?: boolean): void;
  /** The own player was hit: the red vignette and a small knock. */
  wound(): void;
  /** The own player was tackled: a hard jolt of the eye, the look and the roll, and the vignette. */
  jolt(): void;
  /**
   * The orbital station's lasers came down on the own player: the light that blinds him starts.
   * `flash`: the bunker's flash, white at once (FLASH).
   */
  blind(flash?: boolean): void;
  /** A grenade burst near the own player, `k` 0 to 1 as it is nearer: the view is shaken as hard as a tackle at 1. */
  quake(k: number): void;
  /** The own player tackled someone: a small punch of the look and the field of view. */
  punch(): void;
  /** The own katana's cut struck: a thrust punches the field of view, a slash dips the look, a cut across rolls toward the side it ends on. */
  cut(c: number): void;
  /**
   * A blow of the fists (BLOW) struck: the own (the look kicked toward the fist's side, rolled hard
   * by a hook, a lunge punching the field of view), or, `taken`, one the own player took: the eye
   * dipped and the look knocked up.
   */
  blow(b: number, taken?: boolean): void;
  /**
   * A throw of the whole body, `k` its strength: called each step of its wind-up (the eye sinks and
   * leans back with the weight), then once as it goes (`gone`: it dips the other way). The look's
   * direction stays.
   */
  heave(k: number, gone?: boolean): void;
  /**
   * The own melee blow landed (the user, 2026-11-28: the most feedback): a short shake of the eye
   * and the look, rolled toward `side` (-1 left, 1 right, 0 none), and the view zoomed in a few
   * degrees and back; `k` 1 for a hit, more for a heavy one or a kill.
   */
  smite(side: number, k: number): void;
  /**
   * Advances dt seconds: the own player (eased, undefined before the first snapshot), the held keys,
   * the events, and the stride phase of its drawn legs (Gait.phase): with it the bob dips as a foot
   * lands, without it the stride counts the distance. `look`: the look's yaw and pitch as drawn
   * this frame (the mouse's, not the last step's), which the hands trail.
   */
  update(
    me: PlayerState | undefined,
    keys: number,
    dt: number,
    hit?: Hit,
    phase?: number,
    look?: [number, number],
  ): void;
}

/** Metres from one footfall to the next at speed v: longer strides at a sprint. */
export const stepLength = (v: number): number => 0.6 + 0.2 * v;

/** On a floor (a step bobs the head). */
const walks = (s?: PlayerState) => s?.mode === MODE.GROUND || s?.mode === MODE.CROUCH;

/** Taking steps: on a floor, or along a wall. */
export const stepping = (s?: PlayerState): boolean => walks(s) || s?.mode === MODE.WALLRUN;

/**
 * How fast the drawn eye catches up with a step the feet took at once, per second. Over a row of
 * low steps (the wrecked wing on Landfall, 0.15 m each) the eye then rises as on a slope. It is
 * the rate of a critically damped spring: the eye picks up speed and slows down, where a plain
 * decay set off at 5 m/s on each 0.46 m stair.
 */
export const STEP_EASE = 18;
/** The least height change in a frame taken for a step rather than a slope, metres. */
const STEP_MIN = 0.05;

/** The unit vector toward a wall on each SIDE, as in physics. */
const WALL = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/** Bob amplitude at speed v, metres, and the sway it rolls the head by, radians. */
const bob = (v: number) => 0.02 + 0.0025 * v;
const SWAY = 0.006;
/** The roll of a strafe and a slide, radians. */
const STRAFE = 0.03;
const TILT = 0.05;
/**
 * A wall-run's roll, radians: away from the wall, the head leaning out with the body as the third
 * person's does (gait/wallrun.ts, the user, 2026-12-08). It settles on a spring
 * (rad/s, damping) that overshoots a little on the entry. Then per step on the wall the eye's dip
 * (metres) and the roll's pulse toward the foot that lands.
 */
const LEAN = 0.14;
const LEAN_SPRING = [13, 0.45];
const WALL_BOB = 0.025;
const WALL_SWAY = 0.012;
/** Degrees of field of view added at a sprint, and by the punch of a dash. */
const SPRINT_FOV = 5;
const DASH_FOV = 9;
/** Speed from which the lines show, and the share of them a sprint reaches (a dash adds the rest). */
const LINES_FROM = RUN_SPEED + 0.5;
const SPRINT_LINES = 0.25;
/** Metres per second of eye speed a landing takes per m/s of fall (at most 20), and a jump gives. */
const DIP = 0.22;
const LIFT = 0.9;
/** The landing spring: 2.5 Hz, damping ratio 0.45 (about a fifth of overshoot). */
const W = 15.7;
const Z = 0.45;
/** A tackle: the eye's and the look's speed it is hit with (m/s, rad/s), the roll's, and how fast the vignette fades (1 / s). */
const JOLT = [-8, 4, 5];
const FADE = 3;
/** The tackler's punch: the same, smaller, and the degrees of field of view it adds. */
const PUNCH = [-1, 1.2];
const PUNCH_FOV = 4;
/**
 * A heavy shot's zoom (the user's brief, 2026-12-09): degrees of field of view per unit of kick above
 * the kicks of light weapons (FIRE_FOV[0]), at most FIRE_FOV[2] degrees, and how fast it fades (1 / s).
 * Rocket and rail (kick 2) give 1.5 degrees, the hand cannon 1.5, the flak shotgun 3.
 */
const FIRE_FOV = [2, 1.25, 3, 12];
/**
 * The orbital strike's light on the own player: seconds it grows to white (while the lasers burn,
 * RAY in beams.ts), stays white, and clears off the DISINTEGRATED screen.
 */
export const BLIND = [1.2, 0.5, 1.8];
/** The bunker's flash (the user, 2026-11-29): white at once, held, then a long clearing. */
export const FLASH = [0.06, 1.2, 3];

/** The strike's light `t` seconds after it came down: ever faster up to 1, held, then eased away. */
export const glareAt = (t: number, [up, hold, out] = BLIND): number => {
  if (t < 0) {
    return 0;
  }
  if (t < up) {
    return (t / up) ** 2;
  }
  const k = Math.min(1, Math.max(0, (t - up - hold) / out));
  return 1 - k * k * (3 - 2 * k);
};
/** A shot: the eye's, the look's and the roll's speed it is kicked with, and how much the roll's goes either way. */
const SHOT = [-0.25, 0.4, 0.5];
/** A cut's strike: the eye's speed, then the look's (a slash) and the roll's (across). */
const STRIKE = [-0.5, 1.5, 1.2];
/** A blow of the fists: the eye's speed, the look's and the roll's; then the same for one taken. */
const FIST = [-0.3, 0.3, 0.7];
const KNOCKED = [-1.4, 1.8, 1.6];
/**
 * A swipe of the xeno's claws at its strike (the user, 2026-12-15): the eye's speed down and
 * the roll's away from the striking side, so that the view dips and rolls after the slash across
 * it. The look's pitch is left alone: the crosshair stays on the aim.
 */
const CLAW = [-0.55, 1.1];
/**
 * The claws' charge (the user, 2026-12-22: "légère bascule de buste"): the drawn view tilts toward the
 * striking side (radians, 1.7 degrees) and dips (metres) as it fills, from its tick on, eased at the
 * rate (1 / s); let go, it rights itself through CLAW's kick. Never the look: the crosshair stays.
 */
const COCKED = { roll: 0.03, dip: 0.012, from: 9, rate: 7 };
/** A throw: the eye's speed and the roll's, of each step of the wind-up and as it goes. */
const HEAVE = [
  [-0.07, 0.11],
  [-0.7, -1.2],
];
/** A hit: the same, and a floor at which the view lies, tilted (radians) and lowered to a hand's width. */
const WOUND = [-1.5, 0.8, 1.5];
const LIE = [0.9, 0.3];
/** A landed melee blow: the eye's and the look's speed, the roll's toward the blow's side, and the degrees the view zooms in. */
const SMITE = [-0.6, 0.9, 1.4, 5];

/** While stumbling the view tilts: the roll and pitch swing (radians) and their rate (rad/s). */
const REEL = [0.1, 0.05, 11];

/** A damped spring, [position, speed], pulled to 0. */
type Spring = [number, number];
const spring = (s: Spring, dt: number) => {
  const n = Math.ceil(dt * 120);
  for (let i = 0; i < n; i++) {
    s[1] += (-W * W * s[0] - 2 * Z * W * s[1]) * (dt / n);
    s[0] += s[1] * (dt / n);
  }
};

export const createEffects = (): Effects => {
  let amt = 0;
  let lean = 0;
  let cocked = 0;
  /** The wall-run's roll and its speed (LEAN_SPRING), and how much the steps on a wall bob. */
  const wl = [0, 0];
  let onWall = 0;
  let punch = 0;
  let sprint = 0;
  const ledge = ledgeEye();
  // A vault: the eye sunk under the feet as the own body's hips (clip/sink.ts), the look dipped.
  const sunk = sink();
  let dip = 0;
  let thump = 0;
  let bang = 0;
  /** The zoom of a landed melee blow, 1 at the hit (times its strength), eased off. */
  let slam = 0;
  let reel = 0;
  let fall = 0;
  let fallen = false;
  let shots = 0;
  let zap = 1;
  /** The field of view's surge at the bolt's pulses, degrees, eased off (ZAP_VIEW). */
  let surge = 0;
  /** Seconds since the strike's lasers came down on the own player. */
  let blinded = Infinity;
  /** How that light comes and goes: the lasers' (BLIND) or the bunker's flash (FLASH). */
  let light = BLIND;
  /** The eye height as drawn; undefined until the first state, which it starts at. */
  let h: number | undefined;
  let last: PlayerState | undefined;
  /** The feet's height last frame, and the drawn eye's lag behind a step taken since (metres) and its speed. */
  let feet = 0;
  let lag = 0;
  let catchUp = 0;
  const y: Spring = [0, 0];
  const p: Spring = [0, 0];
  const r: Spring = [0, 0];
  /** How fast the gun's kick dies away, a second: the hand cannon's slower. */
  let settle = 22;
  /**
   * A jump's eye (EYE_LEAP): its clip, sampled into `eye`, the side it rolls to (`heel`, the other at
   * the next jump), the flight since the take-off and how far the look down before the floor has come.
   */
  const leap = cue();
  const eye = [0, 0, 0, 0];
  const air = flight();
  let heel = 1;
  let jumped = false;
  let reach = 0;
  /** A big drop's landing (EYE_ROLL, EYE_HARD): its clip, sampled into `land`, and which. */
  const landed = cue();
  const land = [0, 0, 0, 0];
  let rolled = false;
  /** A wall jump's eye (EYE_KICK): its clip, sampled into `kick`, and the wall's side (1 right). */
  const kicked = cue();
  const kick = [0, 0, 0];
  let kside = 0;
  const sway = createSway();
  /** A bump's stagger of the own player (gait/stagger.ts): the look's jolt and the weapon's dip. */
  const bumped = createStagger();

  const fx: Effects = {
    dy: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    fov: 0,
    lines: 0,
    stride: 0,
    hurt: 0,
    kick: 0,
    lie: 0,
    outside: false,
    glare: 0,
    held: 0,
    hand: sway.hand,

    fire(power = 1, heavy = false) {
      // The roll's kick alternates sides; a full charge kicks 3.4 times as hard, the hand cannon's
      // 1.6 times as hard plain and 9 times charged.
      const k = heavy ? 1.6 * (1 + 0.9 * (power - 1)) : 1 + 0.6 * (power - 1);
      shots++;
      y[1] += SHOT[0] * k;
      p[1] += SHOT[1] * k;
      r[1] += SHOT[2] * k * Math.sin(shots * 2.4);
      fx.kick = heavy ? 2 * (1 + 0.375 * (power - 1)) : 1 + 0.5 * (power - 1);
      settle = heavy ? 10 : 22;
      bang = Math.min(FIRE_FOV[2], Math.max(0, fx.kick - FIRE_FOV[1]) * FIRE_FOV[0]);
    },

    wound() {
      y[1] += WOUND[0];
      p[1] += WOUND[1];
      r[1] += WOUND[2] * Math.sin(shots++);
      fx.hurt = 1;
    },

    jolt() {
      y[1] += JOLT[0];
      p[1] += JOLT[1];
      r[1] += JOLT[2];
      fx.hurt = 1;
    },

    blind(flash) {
      blinded = 0;
      light = flash ? FLASH : BLIND;
    },

    quake(k) {
      y[1] += JOLT[0] * k;
      p[1] += JOLT[1] * k;
      r[1] += JOLT[2] * k * (shots++ % 2 ? -1 : 1);
    },

    punch() {
      y[1] += PUNCH[0];
      p[1] += PUNCH[1];
      thump = 1;
    },

    cut(c) {
      // The arc's cut comes down across, as hard as a thrust.
      const arc = c == CUT.ARC_L || c == CUT.ARC_R;
      y[1] += STRIKE[0];
      p[1] -= c == CUT.SLASH || arc ? STRIKE[1] : 0;
      r[1] +=
        (c == CUT.LEFT || c == CUT.ARC_L ? 1 : c == CUT.RIGHT || c == CUT.ARC_R ? -1 : 0) *
        STRIKE[2];
      thump = c == CUT.THRUST || arc ? 1 : thump;
    },

    heave(k, gone) {
      const [eye, roll] = HEAVE[+!!gone];
      y[1] += eye * k;
      r[1] += roll * k;
    },

    smite(side, k) {
      y[1] += SMITE[0] * k;
      p[1] += SMITE[1] * k * (shots++ % 2 ? -1 : 1) * 0.5;
      r[1] += SMITE[2] * k * (side || (shots % 2 ? -1 : 1));
      slam = Math.max(slam, k);
    },

    blow(b, taken) {
      if (!taken && (b == BLOW.CLAW_L || b == BLOW.CLAW_R)) {
        y[1] += CLAW[0];
        r[1] -= (b == BLOW.CLAW_R ? 1 : -1) * CLAW[1];
        return;
      }
      const [e, l, roll] = taken ? KNOCKED : FIST;
      const sd = b == BLOW.CROSS || b == BLOW.LUNGE ? 1 : -1;
      y[1] += e;
      p[1] += taken ? l : b == BLOW.LUNGE ? -l : 0;
      r[1] += (taken ? 1 : sd) * roll * (b == BLOW.HOOK ? 2.5 : 1);
      thump = !taken && b == BLOW.LUNGE ? 1 : thump;
      // A blow taken reddens the view like any hit, though the host may keep its point for the next.
      fx.hurt = taken ? 1 : fx.hurt;
    },

    update(me, keys, dt, hit = { ev: 0, fall: 0 }, phase, look) {
      sway.update(dt, me && look?.[0], me && look?.[1]);
      // Bumped: a small kick of the look along the push, the weapon dipped away and back as the
      // body staggers (the user, 2026-12-11: no nausea, so no reel).
      const stunWas = bumped.stun;
      if (me) {
        staggerOn(bumped, me, me.yaw, dt);
      }
      if (me?.bump && me.stun > stunWas) {
        r[1] += VIEW_JOLT[0] * bumped.r;
        p[1] -= VIEW_JOLT[1] * bumped.a;
        y[1] += VIEW_JOLT[2];
      }
      const dipped = dt > 0 ? balanceOf(bumped) : 0;
      sway.hand[0] -= VIEW_DIP[1] * bumped.r * dipped;
      sway.hand[1] -= VIEW_DIP[0] * dipped;
      sway.hand[2] += VIEW_DIP[2] * bumped.r * dipped;
      const ease = (rate: number) => Math.min(1, dt * rate);
      const v = me ? speedOf(me) : 0;

      // Distance on the floor or a wall, a respawn (a jump of metres) excepted.
      const d =
        me && last && stepping(me) && stepping(last) ? Math.hypot(me.x - last.x, me.z - last.z) : 0;
      if (phase !== undefined) {
        // A foot lands at each half of the legs' stride: the bob's whole steps.
        fx.stride = 2 * phase;
      } else if (d < 1) {
        fx.stride += d / stepLength(v);
      }
      amt += ((walks(me) && d > 0.5 * dt && d < 1 ? 1 : 0) - amt) * ease(10);
      onWall += (+(me?.mode === MODE.WALLRUN) - onWall) * ease(10);
      // A step up or down taken on a floor (physics snaps the feet by it at once): the drawn eye
      // follows. Above STEP_H it was no step (a respawn); under STEP_MIN a slope of the relief.
      const rise = me?.ground && last?.ground ? me.y - feet : 0;
      const a = Math.abs(rise);
      if (a > STEP_H) {
        [lag, catchUp] = [0, 0];
      } else {
        // Solved exactly, so that it is the same at any frame rate.
        lag -= a > STEP_MIN ? rise : 0;
        const j = (catchUp + STEP_EASE * lag) * dt;
        const e = Math.exp(-dt * STEP_EASE);
        [lag, catchUp] = [(lag + j) * e, (catchUp - STEP_EASE * j) * e];
      }
      feet = me?.y ?? 0;
      const before = last?.mode ?? -1;
      last = me;

      // Hits are impulses on the springs: a landing pushes the eye down, a jump up, a grab the look down.
      if (hit.ev & EV.LAND) {
        y[1] -= DIP * Math.min(hit.fall, 20);
      }
      if (hit.ev & (EV.JUMP | EV.DOUBLE)) {
        y[1] += LIFT;
      }
      // A jump off a floor, a wall or a ledge plays the eye's clip; the double jump keeps its lift.
      if (fire(leap, hit.ev, EV.JUMP)) {
        [heel, jumped] = [-heel, true];
      } else {
        tick(leap, dt);
      }
      sample(EYE_LEAP, leap.t, eye);
      // A jump off a wall-run rights its lean out past level and turns the look the way it goes.
      if (me && fire(kicked, hit.ev & EV.JUMP ? hit.ev : 0, EV.WALLRUN_END)) {
        const [wx, wz] = WALL[me.wall];
        kside = wx * Math.cos(me.yaw) - wz * Math.sin(me.yaw) < 0 ? -1 : 1;
        heel = -kside;
      } else {
        tick(kicked, dt);
      }
      sample(EYE_KICK, kicked.t, kick);
      // Before the floor the look goes down a touch, timed on the flight; out of the air the springs
      // take over from where it is, with no jump.
      const flying = me?.mode === MODE.AIR;
      jumped &&= flying;
      const left = fly(air, flying, me?.y ?? 0, me?.vy ?? 0, dt);
      const was = reach;
      reach = jumped ? smooth(1 - left / REACH) : 0;
      p[0] += EYE_REACH[0] * (was - reach) * +!jumped;
      // A big drop's roll turns the look over once, forward; a hard landing throws it down and shakes it.
      if (fire(landed, hit.ev, EV.ROLL | EV.HARD)) {
        rolled = !!(hit.ev & EV.ROLL);
      } else {
        tick(landed, dt);
      }
      if (rolled) {
        sample(EYE_ROLL, landed.t, land);
        land[0] = -2 * Math.PI * (land[0] % 1) + land[1];
      } else {
        const t = landed.t;
        const shake =
          t < 1 ? Math.sin(2 * Math.PI * HARD_SHAKE[2] * t) * Math.exp(-HARD_SHAKE[3] * t) : 0;
        sample(EYE_HARD, t, land);
        [land[3], land[2], land[1], land[0]] = [
          land[2],
          land[1] + HARD_SHAKE[1] * shake,
          0,
          land[0] + HARD_SHAKE[0] * shake,
        ];
      }
      // The rail gun's bolt jolts the view at each pulse of the arc (ZAP_HZ, as the gun's kick),
      // harder as the gun heats and as the bolt holds: the roll, the eye and the field of view
      // only, never the look, so that the crosshair stays on the aim (the user, 2026-12-12).
      zap = me?.zapping ? zap + dt : 1;
      if (zap > 1 / ZAP_HZ) {
        zap = me?.zapping ? 0 : 1;
        const k = me?.zapping ? (1 + (me.heat ?? 0) / HEAT_MAX) * (1 + ZAP_VIEW[3] * fx.held) : 0;
        y[1] -= ZAP_VIEW[0] * k;
        r[1] += ZAP_VIEW[1] * k * Math.sin(shots++ * 2.4);
        surge += ZAP_VIEW[2] * k;
      }
      surge *= Math.exp(-dt * ZAP_SURGE);
      spring(y, dt);
      spring(p, dt);
      spring(r, dt);
      fx.hurt *= Math.exp(-dt * FADE);
      blinded += dt;
      fx.glare = glareAt(blinded, light);
      thump *= Math.exp(-dt * 10);
      bang *= Math.exp(-dt * FIRE_FOV[3]);
      slam *= Math.exp(-dt * 9);
      fx.kick *= Math.exp(-dt * settle);
      // Back in his own eyes at his respawn: no getting up off a floor he did not see.
      fx.lie = me && !me.down && fx.outside ? 0 : fx.lie + (+!!me?.down - fx.lie) * ease(5);
      // Floored by an arc: down on the roof as fast as he fell, then up again.
      // A parried attacker's stumble (OPEN_TICKS) starts over floored()'s count, but he keeps his feet.
      fallen = !!me && floored(me) && (fallen || me.stun > OPEN_TICKS);
      fall += (+fallen - fall) * ease(8);
      const lie = Math.max(fx.lie, fall);
      // Stumbling: the view reels, in and out of balance as long as the timer runs.
      reel += dt * REEL[2];
      const stun = me && !me.bump ? Math.min(1, me.stun / STUMBLE_TICKS) : 0;
      const want = me ? eyeHeight(me) : 0;
      h = me ? (h === undefined ? want : h + (want - h) * ease(14)) : undefined;
      fx.dy =
        (h ?? 0) -
        want +
        lag +
        y[0] -
        Math.cos(fx.stride * 2 * Math.PI) * (bob(v) * amt + WALL_BOB * onWall) -
        lie * (want - LIE[1]);
      // On a ledge the eye is drawn over its top, and moves with the grab and the climb (ledge-eye.ts).
      ledgeEyeOn(ledge, me, before, dt);
      fx.pitch =
        p[0] +
        ledge.pitch +
        Math.sin(reel * 0.8) * REEL[1] * stun +
        eye[0] +
        EYE_REACH[0] * reach +
        land[0] +
        kick[0];
      fx.yaw = heel * eye[2] + kside * kick[2];
      dip += (+(me?.mode === MODE.VAULT && me.t < EYE_TICKS) - dip) * ease(EYE_RATE);
      fx.pitch -= EYE_DIP * dip;
      fx.dy += eye[3] + land[3] - sinkOn(sunk, me, dt) - EYE_DROP * dip + ledge.dy;

      // Toward the wall: its side against the player's right, (cos yaw, -sin yaw) on x, z.
      const wall = me?.mode === MODE.WALLRUN ? WALL[me.wall] : [0, 0];
      const side = me ? wall[0] * Math.cos(me.yaw) - wall[1] * Math.sin(me.yaw) : 0;
      const strafe = +!!(keys & KEY.RIGHT) - +!!(keys & KEY.LEFT);
      lean += (strafe * STRAFE + (me?.mode === MODE.SLIDE ? TILT : 0) - lean) * ease(8);
      const claw = me ? clawSide(me) : 0;
      const held = me?.swing && !me.heavy && !me.blade ? (me.charge ?? 0) : 0;
      cocked +=
        (claw * smooth(clamp((held - COCKED.from) / HEAVY_MAX)) - cocked) * ease(COCKED.rate);
      fx.dy -= COCKED.dip * Math.abs(cocked);
      const [w, z] = LEAN_SPRING;
      const n = Math.ceil(dt * 120);
      for (let i = 0; i < n; i++) {
        wl[1] += (w * w * (-side * LEAN - wl[0]) - 2 * z * w * wl[1]) * (dt / n);
        wl[0] += wl[1] * (dt / n);
      }
      fx.roll =
        lean +
        COCKED.roll * cocked +
        wl[0] +
        Math.sin(fx.stride * Math.PI) * (SWAY * amt + WALL_SWAY * onWall) +
        r[0] +
        Math.sin(reel) * REEL[0] * stun +
        lie * LIE[0] +
        heel * eye[1] +
        land[2] +
        kside * kick[1] +
        EYE_LEAN * dip +
        ledge.roll;

      // The dash is a burst of its first ticks; the speed part saturates at the sprint's.
      const burst = !!me && me.dash > DASH_COOLDOWN - DASH_TICKS;
      punch += (+burst - punch) * ease(burst ? 40 : 6);
      sprint += (clamp((v - RUN_SPEED) / (SPRINT_SPEED - RUN_SPEED)) - sprint) * ease(4);
      fx.fov =
        sprint * SPRINT_FOV + punch * DASH_FOV + thump * PUNCH_FOV + bang - slam * SMITE[3] + surge;
      fx.lines +=
        (clamp((v - LINES_FROM) / (SPRINT_SPEED - LINES_FROM)) * SPRINT_LINES +
          punch * (1 - SPRINT_LINES) -
          fx.lines) *
        ease(8);
    },
  };
  return fx;
};
