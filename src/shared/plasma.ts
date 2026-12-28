// Plasma balls (the user, 2026-11-06, Doom-like): a shot is a ball that leaves the eye along the
// look at PLASMA_SPEED and bursts on the first brush or enemy body it touches. The katana's ARC cut
// throws an arc of energy that flies the same way, slower, shorter and wider (wave()). The room
// keeps both and flies them each tick; the shooter's client flies its own the same way. No DOM, no
// Node API.
import { ARC_R, ARC_RANGE, ARC_SPEED } from './constants/blade';
import {
  DISK,
  DISK_RETURN,
  DISK_RANGE,
  DISK_R,
  DISK_REACH,
  DISK_SPEED,
  GUN_RANGE,
  HARPOON,
  HARPOON_RANGE,
  HARPOON_SPEED,
  HARPOON_R,
  NADE,
  NADE_COOL,
  NADE_HOLD,
  NADE_HP,
  NADE_R,
  NADE_RANGE,
  NADE_SPEED,
  PLASMA_R,
  PLASMA_SPEED,
  RIFLE_RANGE,
  RIFLE_SPEED,
  BOLT,
  BOLT_SPEED,
  GUN_BOLT,
  GUN_BOLT_SPEED,
} from './constants/guns';
import { TICK_HZ } from './constants/core';
import {
  FLAK_PELLET,
  FLAK_R,
  FLAK_SHARD,
  FLAK_SPEED,
  PELLET_R,
  PELLET_SPEED,
} from './flak/constants';
import { ARROW_FALL, FLIGHT, SMOKE, ninjaKind } from './ninja/constants';
import { BOUNCER, ROCKET, ROCKET_R, ROCKET_SPEED } from './rocket/constants';
import { fanOf } from './ninja/throw';
import { eyeHeight, gravity } from './physics';
import { girthOf, hullOf, tallOf } from './survival/crawler/body';
import type { Ball, PlayerState } from './types';
import { hidden, ray } from './world';
import type { World } from './world';

type Vec3 = [number, number, number];

/** Metres a ball flies in a tick, and an arc. */
export const PLASMA_STEP = PLASMA_SPEED / TICK_HZ;
export const ARC_STEP = ARC_SPEED / TICK_HZ;
/** Ticks of the shooter's lag a new ball is flown at most on the host before its first tick. */
export const PLASMA_LAG = 12;

/** A ball the host flies: whose team fired it, and the metres it has left. */
export interface Flying extends Ball {
  team: number;
  left: number;
  /** A ninja's katana sent it back: it hurts as the shot that came, not as his guns. */
  back?: boolean;
  /** The brushes a flak shard has bounced off (flak/bounce.ts). Absent reads 0. */
  bounces?: number;
  /** Where it bounced since the room last looked (room/weak.ts), metres. Host only. */
  met?: [number, number, number][];
  /** A rocket of a tight volley: the yaw and pitch of the look it turns round, and its place round it (rocket/flight.ts). */
  bundle?: readonly [yaw: number, pitch: number, phase: number];
  /** The kusarigama's: the id of the foe on its hook, and the ticks it may pull him yet (room/hook.ts). */
  hooked?: number;
  /** The kusarigama's: it flies to the wall its ninja's throw catches, or is held there. */
  tied?: boolean;
  hold?: number;
  /** A bunker's gun's bolt (assault/gun.ts): the health it takes, in place of BOLT_HP. Host only. */
  hp?: number;
}

/** How far shot `n` drifts off the look, yaw and pitch: a pattern within `by` radians on each, the same for the host and every client. */
export const drift = (n: number, by: number): [number, number] => [
  by * Math.sin(n * 2.4),
  by * Math.cos(n * 1.7),
];

/**
 * The ball of the shot `p` has just fired (`p` is the state after the step that fired): from the
 * eye of the mode along the look, GUN_RANGE metres to go, named by his `shots` count, as strong
 * as the shot (`power`). The laser rifle's (the user, 2026-11-08: the gun's balls, in red) has
 * power 0 and RIFLE_RANGE to go. A shot fired fast leaves off the look by `stray` (gun/spread.ts).
 */
export const launch = (p: PlayerState, team = 0, harpoon = false): Flying => {
  // The ninja's thrown blades, arrows and darts (gun.ts sets their kind in `power`) do not stray.
  const own = ninjaKind(p.power);
  const [dy, dp] = p.stray && !own ? drift(p.shots, p.stray) : [0, 0];
  const [yaw, pitch] = [p.yaw + dy + fanOf(p), p.pitch + dp];
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  return {
    id: p.shots,
    by: p.id,
    team,
    x: p.x,
    y: p.y + eyeHeight(p),
    z: p.z,
    dx: -sy * cp,
    dy: sp,
    dz: -cy * cp,
    left: own ? FLIGHT[p.power!][2] : p.rifled ? RIFLE_RANGE : harpoon ? HARPOON_RANGE : GUN_RANGE,
    burst: false,
    power: own ? p.power : p.rifled ? 0 : harpoon ? HARPOON : (p.power ?? 1),
  };
};

/** The Hunter's returning disc: a wide, fast shot that the room turns back toward its owner. */
export const disk = (p: PlayerState, team = 0): Flying => ({
  // Thrown from the rifle's slot (`rifled`), straight down the look: no rifle drift.
  ...launch({ ...p, rifled: false }, team),
  power: DISK,
  left: DISK_RANGE,
});

/**
 * The arc of energy the ARC cut of `p` throws at its strike (`p` the state after that step): from
 * the eye along the look like a ball, ARC_RANGE metres to go, its CUT in `arc`. Its id is the
 * `shots` count with the top bit turned, apart from his balls' (one arc is gone before the next).
 */
export const wave = (p: PlayerState, team = 0): Flying => ({
  ...launch(p, team),
  id: p.shots ^ 128,
  left: ARC_RANGE,
  power: 1,
  arc: p.cut,
});

/** The speed of the flight `b`, m/s: an arc's, a bolt's, a rifle round's (power 0), a flak shard's or pellet's, or a ball's. A grenade has its own (`Ball.v`). */
export const speedOf = (b: Pick<Ball, 'arc' | 'power'>): number =>
  b.arc
    ? ARC_SPEED
    : ninjaKind(b.power)
      ? FLIGHT[b.power!][0]
      : b.power === FLAK_SHARD
        ? FLAK_SPEED
        : b.power === FLAK_PELLET
          ? PELLET_SPEED
          : b.power === ROCKET
            ? ROCKET_SPEED
            : b.power === DISK || b.power === DISK_RETURN
              ? DISK_SPEED
              : b.power === HARPOON
                ? HARPOON_SPEED
                : b.power === BOLT
                  ? BOLT_SPEED
                  : b.power === GUN_BOLT
                    ? GUN_BOLT_SPEED
                    : b.power === 0
                      ? RIFLE_SPEED
                      : PLASMA_SPEED;

/** Metres the flight `b` goes in a tick. */
export const stepOf = (b: Ball): number => speedOf(b) / TICK_HZ;

/**
 * Distance at which the ray from `o` along the unit `d` enters the upright cylinder of radius `r`
 * on `c`'s feet, `h` tall; Infinity on a miss.
 */
export const cylinder = (
  o: Vec3,
  d: Vec3,
  c: Pick<PlayerState, 'x' | 'y' | 'z'>,
  r: number,
  h: number,
): number => {
  const [px, pz] = [o[0] - c.x, o[2] - c.z];
  const a = d[0] * d[0] + d[2] * d[2];
  const b = px * d[0] + pz * d[2];
  const q = b * b - a * (px * px + pz * pz - r * r);
  // Along the infinite cylinder, then cut to the heights of its caps. A vertical ray has a = 0.
  let [lo, hi] = [0, Infinity];
  if (a > 1e-12) {
    if (q < 0) {
      return Infinity;
    }
    [lo, hi] = [(-b - Math.sqrt(q)) / a, (-b + Math.sqrt(q)) / a];
  } else if (px * px + pz * pz > r * r) {
    return Infinity;
  }
  const [y0, y1] = [c.y - o[1], c.y + h - o[1]];
  if (d[1]) {
    [lo, hi] = [
      Math.max(lo, Math.min(y0 / d[1], y1 / d[1])),
      Math.min(hi, Math.max(y0 / d[1], y1 / d[1])),
    ];
  } else if (y0 > 0 || y1 < 0) {
    return Infinity;
  }
  return lo <= hi && hi >= 0 ? Math.max(lo, 0) : Infinity;
};

/** The radius of the sphere a flight that is no disc flies as against the map: a bouncing grenade is a point. */
export const radiusOf = (b: Pick<Ball, 'power'>): number =>
  b.power === HARPOON
    ? HARPOON_R
    : ninjaKind(b.power)
      ? FLIGHT[b.power!][1]
      : b.power === FLAK_SHARD
        ? FLAK_R
        : b.power === FLAK_PELLET
          ? PELLET_R
          : b.power === ROCKET
            ? ROCKET_R
            : b.power === BOUNCER
              ? 0
              : PLASMA_R;

/**
 * Flies `b` on by `m` metres (at most what it has left) as a sphere of PLASMA_R: it stops and
 * bursts on the first brush, or on the first of `foes` whose body (a cylinder PLASMA_R wider, ARC_R
 * for an arc) it enters. Returns the foe it burst on.
 */
export const fly = (
  w: World,
  b: Flying,
  m: number,
  foes: PlayerState[],
): PlayerState | undefined => {
  const o: Vec3 = [b.x, b.y, b.z];
  const d: Vec3 = [b.dx, b.dy, b.dz];
  const go = Math.min(m, b.left);
  const thrown = b.power === DISK || b.power === DISK_RETURN;
  const radius = thrown ? DISK_R : radiusOf(b);
  // The edge of space stops it: past it nothing on the other side is reached.
  const seam = w.def.seam === undefined || !d[1] ? Infinity : (w.def.seam - o[1]) / d[1];
  let t = ray(w, o, d, seam > 1e-6 ? Math.min(go, seam) : go, radius);
  let hit: PlayerState | undefined;
  for (const f of foes) {
    // A disc reaches bodies further than it touches the map (DISK_REACH).
    const u = cylinder(
      o,
      d,
      f,
      girthOf(f) + (b.arc ? ARC_R : thrown ? DISK_REACH : radius),
      tallOf(f),
    );
    if (u < t) {
      [t, hit] = [u, f];
    }
  }
  b.burst = t < go;
  b.left -= t;
  [b.x, b.y, b.z] = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  return hit;
};

/**
 * The grenade `p` has just launched (`p` the state after that step): from the eye along the look,
 * with no drift, at NADE_SPEED, NADE_RANGE metres of flight to go. Named by his `shots` like a ball.
 * The ninja's bombs are grenades too, at the speed of their charge (`fling`: ninja/throw.ts); a
 * smoke bomb (`power` SMOKE) says so.
 */
export const lob = (p: PlayerState, team = 0): Flying => ({
  ...launch({ ...p, rifled: false }, team),
  left: NADE_RANGE,
  power: NADE,
  v: p.fling ?? NADE_SPEED,
  ...(p.power === SMOKE ? { smoke: true } : {}),
});

/**
 * Whether the shot `p` has just fired (a change of `shots`) was a grenade of the launcher, or a
 * ninja's smoke bomb: the rifle holds its fire NADE_HOLD ticks after one, so nothing else of his
 * counts in them. A ninja's explosive bomb is not one: bombed().
 */
export const lobbed = (p: PlayerState): boolean => !p.wield && (p.lob ?? 0) > NADE_COOL - NADE_HOLD;

/** Whether the shot `p` has just thrown is a ninja's explosive bomb: `power` is not on the wire, so for the step that throws alone. */
export const bombed = (p: PlayerState): boolean => !p.wield && p.power === NADE;

/** Bends the flight `b`, going at `v0` m/s, by a tick of the fall `g` (m/s²), and flies it on that tick (fly()). Float32. */
const curve = (
  w: World,
  b: Flying,
  v0: number,
  g: number,
  foes: PlayerState[],
): PlayerState | undefined => {
  const f = Math.fround;
  const [vx, vy, vz] = [b.dx * v0, b.dy * v0 - g / TICK_HZ, b.dz * v0];
  const v = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
  [b.dx, b.dy, b.dz, b.v] = [f(vx / v), f(vy / v), f(vz / v), f(v)];
  const hit = fly(w, b, b.v / TICK_HZ, foes);
  [b.x, b.y, b.z, b.left] = [f(b.x), f(b.y), f(b.z), f(b.left)];
  return hit;
};

/**
 * One tick of the ninja's arrow `b` (the user, 2026-12-14: its flight curves): it leaves at its
 * draw's speed and falls ARROW_FALL of the map's gravity, its head along its way.
 */
export const loft = (w: World, b: Flying, foes: PlayerState[]): PlayerState | undefined =>
  curve(w, b, b.v ?? speedOf(b), gravity(w) * ARROW_FALL, foes);

/**
 * One tick of the grenade `b`: the map's gravity bends its flight (not a missile's), then it flies on as a ball
 * (fly()) and bursts on the first brush or foe, or at the end of its range. Float32, so the
 * shooter's client flies the same one.
 */
export const toss = (w: World, b: Flying, foes: PlayerState[]): PlayerState | undefined => {
  const hit = curve(w, b, b.v!, b.missile ? 0 : gravity(w), foes);
  b.burst ||= b.left <= 0;
  return hit;
};

/**
 * The health a grenade bursting at `c` takes from `p`: NADE_HP at the body, less with the distance
 * to its nearest point (the axis, feet to head), nothing from `r` (NADE_R, a missile's MISSILE_R)
 * on, rounded up. A rocket's takes `hp` there. Nothing when a brush hides both that point and the chest.
 */
export const blast = (w: World, c: Vec3, p: PlayerState, r = NADE_R, hp = NADE_HP): number => {
  const h = tallOf(p);
  const near: Vec3 = [p.x, Math.max(p.y, Math.min(p.y + h, c[1])), p.z];
  const [dx, dy, dz] = [near[0] - c[0], near[1] - c[1], near[2] - c[2]];
  const d = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - hullOf(p));
  return d >= r || (hidden(w, c, near) && hidden(w, c, [p.x, p.y + 0.7 * h, p.z]))
    ? 0
    : Math.ceil(hp * (1 - d / r));
};
