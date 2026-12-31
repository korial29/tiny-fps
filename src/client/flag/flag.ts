// Capture the flag, drawn: each team's base (a pad with a glowing ring) and its flag (a pole with
// a cloth that waves), as triangles in the renderer's vertex format (mesh.ts). Pure functions of the
// state and the clock, no state, no DOM, no GL. Everything is lit and casts a shadow, but the rings
// and the pole tips (layer -2), which glow.
import type { CavesWire } from '../../shared/caves/state';
import type { Pool } from '../../shared/infiltration/pools';
import type { WeakScene } from '../render/scene';
import type { Point } from '../assault/objective';
import type { LaneState } from '../../shared/assault/lanes';
import type { LeaderScene } from '../assault/leader/figure';
import { FLAG_REACH } from '../../shared/constants/core';
import { teamColor } from '../survival/look';
import { FLAG } from '../../shared/types';
import type { FlagState, PlayerState, Snapshot } from '../../shared/types';
import { STRIDE, place, segment, solid } from '../mesh';
import type { Vec3 } from '../mesh';
import type { RackSet } from '../render/props';
import { axis, turn } from '../rig';
import type { Quat } from '../rig';
import { room } from '../verts';
import { quadTris } from '../render/prims/quad';
import { HOLD, ZONE_R } from '../../shared/zone/data';
import { ringQuads } from '../render/prims/ring';
import type { Out } from '../verts';

/** One flag to draw. */
export interface FlagDraw {
  /** The team the flag belongs to: its colour. */
  team: number;
  /** The foot of the pole: the base, where it lies, or the feet of the carrier. */
  at: Vec3;
  /** On a carrier's back: who he is, where he looks (yaw) and his speed on x and z, which the cloth trails against. */
  by?: { id: number; yaw: number; vx: number; vz: number };
  /** Lying where it was dropped. */
  dropped?: boolean;
}

/** Height of a pole, metres. */
export const POLE = 2.4;
/** The cloth: length along the wind and height at the pole. */
const CLOTH: [number, number] = [1, 0.62];
/** Pieces of a cloth along its length, and sides of a ring. */
const PIECES = 8;
const SIDES = 28;
/** The glow of an unlit part, as a multiple of its colour: above 1 it blooms. */
export const GLOW = 2.2;
/** How far a pad stands out of the roof, and a ring over it, metres. */
const PAD = 0.04;
const RING = 0.045;

/** A team's colour as RGB in 0..1, white in survival: the colours are always #rrggbb. */
export const teamRgb = (team: number): number[] => {
  const n = parseInt(teamColor(team).slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map(c => c / 255);
};

/** What the renderer draws of the match: the base of each team and the flags in play. */
export interface CtfScene {
  bases: readonly Vec3[];
  flags: readonly FlagDraw[];
  /** King of the hill's zone, when the room plays it: its foot and who holds it (HOLD, Snapshot.zone). */
  zone?: { at: Vec3; holder: number };
  /** The landing's points at stake (assault/objective/), the summit's ringed on the ground. */
  points?: readonly Point[];
  /** Escort's extraction, when the room plays it: its foot (blue's flag stand), ringed in red. */
  extract?: Vec3;
  /** Each team's gun rack, where it has one, and the health packs that are there to take. */
  racks?: readonly (Vec3 | undefined)[];
  /** Each team's katana rack, where it has one. */
  blades?: readonly (Vec3 | undefined)[];
  /** Each team's rail gun rack, where it has one. */
  rails?: readonly (Vec3 | undefined)[];
  /** The laser rifle racks. */
  rifles?: readonly (Vec3 | undefined)[];
  /** The flak shotgun racks. */
  flaks?: readonly (Vec3 | undefined)[];
  /** The rocket launcher racks. */
  rockets?: readonly (Vec3 | undefined)[];
  /** Which weapons the own class sees on the racks (rackSetOf()): the standard ones when not given. */
  rackSet?: RackSet;
  packs?: readonly Vec3[];
  /** The ammo packs that are there to take. */
  ammo?: readonly Vec3[];
  /** The rail cells that are there to take. */
  cells?: readonly Vec3[];
  /** The armours that are there to take. */
  vests?: readonly Vec3[];
  /** The double damages and the super armours that are there to take. */
  furies?: readonly Vec3[];
  plates?: readonly Vec3[];
  /** The landing's round tick the barges are drawn at (Predictor.landing()), fractional; none outside it. */
  landing?: number;
  /** The leader on the own side's first barge, for who crosses with him (assault/leader/crew.ts); none otherwise. */
  leader?: LeaderScene;
  /** The team that holds the landing's ground this round (AssaultState.attack's other); none outside it. */
  holder?: number;
  /** The latest snapshot in the Dictator's fight, which his storm is drawn from (boss/storm/); none outside it. */
  duel?: Pick<Snapshot, 'tick' | 'over' | 'boss' | 'players'>;
  /** The night fort's searchlights this frame (Predictor.lamps()); none elsewhere. */
  pools?: readonly Pool[];
  /** The night fort's weak spots (Predictor.weak()) and the host's word of their blows; none elsewhere. */
  weak?: WeakScene;
  /** The caves as the latest snapshot has them, which their finds are drawn from (caves/dead/); none elsewhere. */
  caves?: CavesWire;
  /** Each lane's times with it (AssaultState.lanes); none: the usual waves. */
  lanes?: readonly LaneState[];
}

/** The flags to draw from a snapshot: each at its base, where it lies, or on the back of its carrier (none if he is not drawn). */
export const flagDraws = (
  flags: readonly FlagState[],
  bases: readonly Vec3[],
  who: (id: number) => PlayerState | undefined,
): FlagDraw[] =>
  flags.flatMap((f, team): FlagDraw[] => {
    if (f.state === FLAG.DROPPED) {
      return [{ team, at: [f.x, f.y, f.z], dropped: true }];
    }
    if (f.state === FLAG.CARRIED) {
      const p = who(f.by);
      return p
        ? [{ team, at: [p.x, p.y, p.z], by: { id: f.by, yaw: p.yaw, vx: p.vx, vz: p.vz } }]
        : [];
    }
    return [{ team, at: bases[team] }];
  });

const AXES: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Makes the vertices from `from` on glow: the colour gets brighter by `k` and loses its shading. */
export const glow = (out: Out, from: number, k: number) => {
  const a = room(out, 0);
  for (let i = from; i < out.length; i += STRIDE) {
    a[i + 6] *= k;
    a[i + 7] *= k;
    a[i + 9] *= k;
    a[i + 8] = -2;
  }
};

/** A triangle with its flat normal, of one colour (r, g, b). */
export const tri = (out: Out, a: Vec3, b: Vec3, c: Vec3, [r, g, bl]: number[]) => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const l = Math.hypot(...n) || 1;
  if (!Array.isArray(out)) {
    const dst = out.room(3 * STRIDE);
    let i = out.length;
    const x = n[0] / l,
      y = n[1] / l,
      z = n[2] / l;
    for (const p of [a, b, c]) {
      dst[i++] = p[0];
      dst[i++] = p[1];
      dst[i++] = p[2];
      dst[i++] = x;
      dst[i++] = y;
      dst[i++] = z;
      dst[i++] = r;
      dst[i++] = g;
      dst[i++] = -1;
      dst[i++] = bl;
    }
    out.length = i;
    return;
  }
  for (const p of [a, b, c]) {
    out.push(...p, n[0] / l, n[1] / l, n[2] / l, r, g, -1, bl);
  }
};

/** A ring between the radii r0 and r1 on the horizontal at `at`, facing up: SIDES quads. */
export const ring = (out: Out, at: Vec3, r0: number, r1: number, rgb: number[]) => {
  const round = (r: number) =>
    Array.from({ length: SIDES + 1 }, (_, i): Vec3 => {
      const t = (i * 2 * Math.PI) / SIDES;
      return [at[0] + r * Math.cos(t), at[1], at[2] + r * Math.sin(t)];
    });
  ringQuads(round(r0), round(r1), q => quadTris(q, (a, b, c) => tri(out, a, b, c, rgb)));
};

/** A disc, a fan of SIDES triangles. */
const disc = (out: Out, at: Vec3, r: number, rgb: number[]) => {
  for (let i = 0; i < SIDES; i++) {
    const [a, b] = [i, i + 1].map(k => (k * 2 * Math.PI) / SIDES);
    tri(
      out,
      at,
      [at[0] + r * Math.cos(b), at[1], at[2] + r * Math.sin(b)],
      [at[0] + r * Math.cos(a), at[1], at[2] + r * Math.sin(a)],
      rgb,
    );
  }
};

/**
 * A team's base at `at`: a low pad of the team colour under a glowing ring of FLAG_REACH, the
 * radius within which a flag is touched and a capture counts. `t` is the clock in seconds: the
 * ring pulses.
 */
export const base = (out: Out, at: Vec3, rgb: number[], t: number) => {
  disc(
    out,
    [at[0], at[1] + PAD, at[2]],
    FLAG_REACH,
    rgb.map(c => c * 0.4),
  );
  const from = out.length;
  ring(out, [at[0], at[1] + RING, at[2]], FLAG_REACH - 0.16, FLAG_REACH, rgb);
  glow(out, from, GLOW * (0.75 + 0.25 * Math.sin(t * 3)));
};

/** The ring's colour of a contested zone: amber. */
export const CONTESTED = [1, 0.7, 0.15];

/** The zone ring's vertices, built once for a place and a colour (zoneRing()). */
let zoneMesh: { key: string; v: Float64Array } | undefined;

/**
 * King of the hill's zone at `at` (its foot, zoneOf()): a glowing ring of ZONE_R on the ground, in
 * the colour of the team that holds it (`holder` as HOLD says; `team` gives a team's colour),
 * white when nobody does and amber when both teams are in. It pulses faster when contested.
 * Drawn every frame, so it allocates nothing: the ring's vertices are built when the holder or the
 * place changes (a few times a match) and copied, with the pulse's brightness, into `out`. Escort's
 * extraction is the same ring, of radius `r` (EXTRACT_R), in the escorts' colour.
 */
export const zoneRing = (
  out: Out,
  at: Vec3,
  holder: number,
  team: (t: number) => number[],
  t: number,
  r = ZONE_R,
) => {
  const key = `${holder},${at[0]},${at[1]},${at[2]},${r}`;
  if (zoneMesh?.key !== key) {
    const rgb =
      holder === HOLD.CONTESTED ? CONTESTED : holder === HOLD.EMPTY ? [1, 1, 1] : team(holder);
    const made: number[] = [];
    ring(made, [at[0], at[1] + RING, at[2]], r - 0.3, r, rgb);
    zoneMesh = { key, v: Float64Array.from(made) };
  }
  const { v } = zoneMesh;
  pulse(out, v, t, holder === HOLD.CONTESTED);
};

/** Copies a ring's built vertices `v` into `out`, glowing and pulsing with the clock `t`, faster when `fast`. */
export const pulse = (out: Out, v: Float64Array, t: number, fast: boolean) => {
  const k = GLOW * (0.75 + 0.25 * Math.sin(t * (fast ? 8 : 3)));
  const from = out.length;
  const a = room(out, v.length);
  for (let i = 0; i < v.length; i++) {
    a[from + i] = v[i];
  }
  for (let i = 0; i < v.length; i += STRIDE) {
    a[from + i + 6] *= k;
    a[from + i + 7] *= k;
    a[from + i + 9] *= k;
    a[from + i + 8] = -2;
  }
  out.length = from + v.length;
};

/**
 * The cloth: a pennant from `root` (the top of the pole) along the unit direction `d` (horizontal),
 * `len` long and `h` high at the pole and a point at its tip, hanging down. It waves sideways, more
 * toward its tip, by `amp` metres at the tip, with `t` the clock and `k` the waves per metre it
 * carries. Both sides are drawn, the second a hair behind, each lit by its own normal.
 */
const cloth = (
  out: Out,
  root: Vec3,
  d: Vec3,
  [len, h]: [number, number],
  amp: number,
  t: number,
  rgb: number[],
) => {
  // Sideways, horizontal, across the wind.
  const s: Vec3 = [-d[2], 0, d[0]];
  const at = (u: number, v: number): Vec3 => {
    const w = amp * u * Math.sin(t * 7 - u * 5);
    // A pennant tapers toward its tip: the lower edge rises to meet the upper one.
    const drop = h * v * (1 - u);
    return [
      root[0] + d[0] * len * u + s[0] * w,
      root[1] - drop + 0.12 * len * u * Math.sin(t * 5 - u * 4) * amp,
      root[2] + d[2] * len * u + s[2] * w,
    ];
  };
  for (let i = 0; i < PIECES; i++) {
    const [u0, u1] = [i / PIECES, (i + 1) / PIECES];
    const [a, b, c, e] = [at(u0, 0), at(u1, 0), at(u1, 1), at(u0, 1)];
    // Front, then the back side, drawn with the opposite winding and a hair apart.
    const n = [
      (b[1] - a[1]) * (e[2] - a[2]) - (b[2] - a[2]) * (e[1] - a[1]),
      (b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]),
      (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]),
    ];
    const l = Math.hypot(...n) || 1;
    const nudge = (p: Vec3, sign: number): Vec3 => [
      p[0] + (n[0] / l) * 0.004 * sign,
      p[1] + (n[1] / l) * 0.004 * sign,
      p[2] + (n[2] / l) * 0.004 * sign,
    ];
    for (const sign of [1, -1]) {
      const q = [a, b, c, e].map(p => nudge(p, sign)) as [Vec3, Vec3, Vec3, Vec3];
      const [p0, p1, p2, p3] = sign > 0 ? q : [q[0], q[3], q[2], q[1]];
      tri(out, p0, p1, p2, rgb);
      tri(out, p0, p2, p3, rgb);
    }
  }
};

/** The pole from a to b, with a glowing bead on its tip. */
const pole = (out: Out, a: Vec3, b: Vec3, rgb: number[]) => {
  segment(out, solid(1, 1, [1, 1], [0, 0]), a, b, [0.6, 0, 0.8], 1, 0.045, [0.82, 0.84, 0.9]);
  const from = out.length;
  place(out, solid(1, 0, [1, 1]), b, AXES, [0, 0, 0], 0.09, rgb);
  glow(out, from, GLOW);
};

/**
 * A flag. At rest on its base it stands upright with the cloth blowing out to one side. On a
 * carrier it is strapped to his back, from the belt up over his head, and leans and turns with
 * his `chest` (where it is and how it turns, from his skeleton; standing upright where he looks
 * without one); the cloth trails away from where he runs, more stretched the faster he goes.
 * Dropped, it lies on the ground, the pole leaning, with a ring on the ground where it is to be
 * touched. `t` is the clock in seconds.
 */
export const flag = (out: Out, f: FlagDraw, rgb: number[], t: number, chest?: [Vec3, Quat]) => {
  const [x, y, z] = f.at;
  const phase = t + f.team * 1.7;
  if (f.by) {
    const { yaw, vx, vz } = f.by;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const speed = Math.hypot(vx, vz);
    // The pole lies along the back, off the jacket, and leans a little away from the head; the
    // cloth streams against the run.
    const [c, q] = chest ?? [[x, y + 1.3, z], axis([0, 1, 0], yaw)];
    const on = (v: Vec3) => turn(q, v).map((o, i) => c[i] + o) as Vec3;
    const foot = on([0, -0.4, 0.2]);
    const top = on([0, POLE - 0.85, 0.42]);
    const [dx, dz] = speed > 1 ? [-vx / speed, -vz / speed] : [-fx, -fz];
    pole(out, foot, top, rgb);
    const wind = Math.min(1, speed / 8);
    cloth(
      out,
      top,
      [dx, 0, dz],
      [CLOTH[0] * (0.7 + 0.5 * wind), CLOTH[1]],
      0.1 + 0.16 * wind,
      phase,
      rgb,
    );
    return;
  }
  if (f.dropped) {
    // Fallen over, the tip toward a direction that depends on the place, the cloth in the dust.
    const a = x * 12.9898 + z * 78.233;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const top: Vec3 = [x + c * 2.3, y + 0.6, z + s * 2.3];
    pole(out, [x, y + 0.06, z], top, rgb);
    cloth(out, top, [c, 0, s], [CLOTH[0] * 0.8, CLOTH[1] * 0.8], 0.04, phase, rgb);
    const from = out.length;
    ring(out, [x, y + RING, z], FLAG_REACH - 0.1, FLAG_REACH, rgb);
    glow(out, from, GLOW * (0.5 + 0.5 * Math.abs(Math.sin(t * 5))));
    return;
  }
  const top: Vec3 = [x, y + POLE, z];
  pole(out, [x, y, z], top, rgb);
  // The wind blows red and blue flags opposite ways, so the two bases read as apart.
  const w = 0.6 + f.team * Math.PI;
  cloth(out, top, [Math.cos(w), 0, Math.sin(w)], CLOTH, 0.18, phase, rgb);
};
