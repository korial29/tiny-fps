// The crawler, the Husk (the user, 2026-12-12): a pale segmented body under ribbed plates, its
// wet belly, eight hooked three-joint legs and a ribbed tail, of the kit's capsules (shape.ts). On
// the ground its legs step by the ground it covers (stride()); in a leap the front pairs reach out
// ahead and the back ones trail; latched (`lock`) or riding a zombie, it holds the head (grip.ts).
import { eyeHeight } from '../../../shared/physics';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { basis, cross } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import {
  BEAR,
  BELLY,
  BELLY_EGG,
  BOB,
  FAR_JOINTS,
  FAR_K,
  FLESH,
  HIPS,
  HOOK,
  HUG,
  HUSK_H,
  HUSK_K,
  JOINTS,
  LEAP_BACK,
  LEAP_FRONT,
  LEAP_KNEE,
  LEG_OUT,
  LEG_R,
  LIFT,
  LIP,
  PLATE,
  PLATE_K,
  PLATE_TILT,
  PLATE_UP,
  REST_S,
  RUN_IN,
  SEGMENTS,
  SINEW,
  STRIDE,
  SWELL,
  SWING,
  TAIL_CURL,
  TAIL_FLY,
  TAIL_LEN,
  TAIL_N,
  TAIL_R,
  TAIL_SWAY,
  TAIL_TIP,
  TAIL_Z,
} from './data';
import { grip, gripOf } from './grip';
import type { Head } from './grip';
import { egg, limb, pt, wet } from './shape';
import type { Frame } from './shape';

/** The tail's radius at each of its joints. */
const TAIL_RS = Array.from(
  { length: TAIL_N + 1 },
  (_, i) => TAIL_R + ((TAIL_TIP - TAIL_R) * i) / TAIL_N,
);

/** A leg's joints and their radii far off. */
const [FAR_LEG, FAR_RADII] = [FAR_JOINTS.map(j => JOINTS[j]), FAR_JOINTS.map(j => LEG_R[j])];

/** `phase` of the step cycle (0 to 1), `go` how far into its run it is (0 at rest), at `now` s. */
interface Gait {
  x: number;
  z: number;
  phase: number;
  go: number;
  now: number;
}
/** Each crawler's last place and the phase of its step cycle, which its way along the ground turns. */
const gaits = new Map<number, Gait>();

/**
 * The step cycle of `p`, moved on by the ground it covered since the last frame; standing, its feet
 * come to rest on the ground.
 */
const stride = (p: PlayerState, now: number): Gait => {
  const g = gaits.get(p.id) ?? { x: p.x, z: p.z, phase: 0, go: 0, now };
  const d = Math.hypot(p.x - g.x, p.z - g.z);
  // A jump of more than a metre is a respawn or a lair, not a step.
  g.phase = (g.phase + (d < 1 ? d / STRIDE : 0)) % 1;
  g.go =
    d > 1e-3
      ? Math.min(1, g.go + d / RUN_IN)
      : Math.max(0, g.go - Math.max(0, now - g.now) / REST_S);
  g.now = now;
  [g.x, g.z] = [p.x, p.z];
  gaits.set(p.id, g);
  return g;
};

/**
 * A foot's way at `c` (0 to 1) of its cycle, metres: [ahead, up]. It bears first, going back as fast
 * as the ground does, then swings forward in the air.
 */
const footOf = (c: number): [number, number] => {
  if (c < BEAR) {
    return [SWING * (1 - (2 * c) / BEAR), 0];
  }
  const a = (Math.PI * (c - BEAR)) / (1 - BEAR);
  return [-SWING * Math.cos(a), LIFT * Math.sin(a)];
};

/** Its body: the segments under their plates, the wet belly, the lip, the ribbed tail. */
const body = (v: Out, lod: number, F: Frame, phase: number, flying: boolean) => {
  SEGMENTS.forEach(([z, w, h, l], i) => {
    egg(v, lod, F, [0, 0, z], [w, h, l], FLESH);
    // The plate over it, its back rim over the next: the first, the head's, in sinew.
    const plate = [w * PLATE_K[0], h * PLATE_K[1], l * PLATE_K[2]];
    egg(v, lod, F, [0, h * PLATE_UP, z - 0.005], plate, i ? PLATE : SINEW, PLATE_TILT);
  });
  const from = v.length;
  egg(v, lod, F, [0, BELLY_EGG[0], 0.02], BELLY_EGG.slice(1), BELLY);
  egg(v, lod, F, [0, -0.012, LIP[0]], LIP.slice(1), SINEW);
  wet(v, from);
  // The tail, curling up behind and swaying with the step; streaming back in a leap.
  const sway = flying ? 0 : TAIL_SWAY * Math.sin(phase);
  const [len, curl] = flying ? [TAIL_LEN * 1.2, TAIL_FLY] : [TAIL_LEN, TAIL_CURL];
  const tail = Array.from({ length: TAIL_N + 1 }, (_, i) => {
    const t = i / TAIL_N;
    return pt(F, [sway * Math.sin(t * 3) * t, 0.01 + curl * t * t, TAIL_Z - len * t]);
  });
  limb(v, lod, tail, TAIL_RS, F.k, FLESH, lod ? PLATE : undefined);
};

/** How it goes: its step cycle's `phase` (0 to 1), `go` how far into a run, leaping or not, `hug` how far its legs close round what it is on, 0 on the flat. */
interface Going {
  phase: number;
  go: number;
  bob?: number;
  flying?: boolean;
  hug?: number;
}

/** Its body and its legs in the frame `F`: its up off what it stands on, its feet HUSK_H under it. */
const whole = (
  v: Out,
  lod: number,
  F: Frame,
  { phase, go, bob = 0, flying = false, hug = 0 }: Going,
) => {
  const { r, u, f, k: size } = F;
  body(v, lod, F, 2 * Math.PI * phase, flying);
  // Thin: a level coarser than the body; far off thicker, and their joints' rings only close.
  const thin = Math.max(0, lod - 1);
  const k = size * (lod ? 1 : FAR_K);
  const ribs = lod > 1 ? SINEW : undefined;
  const [joints, radii] = lod ? [JOINTS, LEG_R] : [FAR_LEG, FAR_RADII];
  for (let leg = 0; leg < 8; leg++) {
    const [pair, side] = [leg >> 1, leg & 1 ? -1 : 1];
    const [hx, hy, hz, deg] = HIPS[pair];
    const a = (side * deg * Math.PI) / 180;
    const [ox, oz] = [Math.sin(a), Math.cos(a)];
    let [x, y, z] = [side * hx + ox * LEG_OUT, -HUSK_H - bob, hz + oz * LEG_OUT];
    if (flying) {
      // The front pairs reach out ahead at the face, the back ones trail.
      const [o, up, along] = pair < 2 ? LEAP_FRONT : LEAP_BACK;
      [x, y, z] =
        pair < 2
          ? [side * hx + ox * LEG_OUT * o, up, hz + LEG_OUT * along]
          : [side * hx + ox * LEG_OUT * o, -HUSK_H * up, hz - LEG_OUT * along];
    } else {
      // Two sets of four, each leg's neighbours in the other, swing forward in the air and push
      // back on the ground in turn.
      const [ahead, up] = footOf((phase + ((pair + (side > 0 ? 0 : 1)) % 2) / 2) % 1);
      z += (go * ahead) / size;
      y += (go * up) / size;
      if (hug) {
        // Round a limb or a back: the feet in and past it.
        x *= 1 - HUG.in * hug;
        y -= HUG.past * hug;
      }
    }
    const hip = pt(F, [side * hx, hy, hz]);
    const foot = pt(F, [x, y, z]);
    const out = [r[0] * ox + f[0] * oz, r[1] * ox + f[1] * oz, r[2] * ox + f[2] * oz];
    const knee = flying ? LEAP_KNEE : 1;
    const pts = joints.map(
      ([t, h, e]) =>
        [0, 1, 2].map(
          i => hip[i] + (foot[i] - hip[i]) * t + (u[i] * h * knee + out[i] * e) * size,
        ) as Vec3,
    );
    limb(v, thin, pts, radii, k, FLESH, ribs, SWELL, lod ? HOOK : 2, SINEW);
  }
};

/**
 * Draws the crawler into `v`: on the ground at `p`, facing its yaw; latched, on the head `held`
 * (grip.ts: the victim's face). `lod` 0 to 2, `now` seconds. A zombie's is rider.ts's.
 */
export const crawler = (v: Out, p: PlayerState, lod: number, held?: Head, now = 0) => {
  if (held) {
    grip(v, lod, held, gripOf(p.lock ?? 0), now);
    return;
  }
  const [r, u, f] = basis(p.yaw, 0);
  const flying = p.mode === MODE.AIR;
  const { phase, go } = stride(p, now);
  // Over its feet, bobbing with the step.
  const bob = flying ? 0 : BOB * go * Math.sin(4 * Math.PI * phase);
  const F: Frame = { o: [p.x, p.y + (HUSK_H + bob) * HUSK_K, p.z], r, u, f, k: HUSK_K };
  whole(v, lod, F, { phase, go, bob, flying });
};

/**
 * It on the body it climbs (caves/cast/): its middle at `o`, heading `f`, its back to `u`, `gone` metres
 * into its way there, which its legs step by.
 */
export const clinging = (v: Out, lod: number, o: Vec3, u: Vec3, f: Vec3, gone: number) =>
  whole(
    v,
    lod,
    { o, r: cross(f, u), u, f, k: HUSK_K },
    { phase: (((gone / STRIDE) % 1) + 1) % 1, go: HUG.go, hug: 1 },
  );

/** The head of the man `q` as another sees it: his eyes and his look. */
export const headOf = (q: PlayerState): Head => ({
  eye: [q.x, q.y + eyeHeight(q), q.z],
  yaw: q.yaw,
  pitch: q.pitch,
});
