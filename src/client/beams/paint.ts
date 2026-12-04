// The tracer's frame (createTracer() in tracer.ts): its balls, flashes, bolts, rays and sparks
// appended as discs and ribbons turned to the eye. No DOM, no GL.
import {
  DISK,
  DISK_RETURN,
  HARPOON,
  NADE,
  NADE_R,
  PLASMA_SPEED,
  BOLT as ROVER_BOLT,
} from '../../shared/constants/guns';
import { rocketOf } from '../../shared/rocket/shells';
import { FLAK_PELLET, FLAK_SHARD } from '../../shared/flak/constants';
import { ninjaKind } from '../../shared/ninja/constants';
import { drawMelt } from '../melt';
import type { Melt } from '../melt';

import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import {
  FLASH,
  SPLASH,
  SPARK,
  BOOM,
  TESLA,
  EMBER,
  IMPACT,
  IMPACT_FLASH,
  FLARE,
  FLARE_R,
  FLARE_RGB,
  DUST,
  GORE,
  ACID,
  BLOOD,
  FIRE,
  BLAZE,
  SPLASH_WIDE,
  BOLT,
  ZAP,
  ZAP_GRIP,
  KINK,
  CANNON_TRAIL,
  DISC_TRAIL,
  DISC_GLOW,
  LASER,
  RIBBONS,
  BALL,
  RED,
  YELLOW,
  GREEN,
  HOT,
  tint,
  RAY,
  RAYS,
  SKY,
  SPREAD,
  BORE,
  FLAK_GLOW,
  STREAK,
} from './constants';
import type { Orb, Spark, Glow, Bolt } from './types';
import { sub, norm, vert, far, ribbon, disc, crescent } from './geometry';

/** What the tracer holds for a frame: read, never changed, here. */
export interface Scene {
  glows: Glow[];
  sparks: Spark[];
  bolts: Bolt[];
  balls: Orb[];
  zaps: { a: Vec3; b: Vec3; k?: number }[];
  hot: { p: Vec3; k: number }[];
  rays: { p: Vec3; age: number; from?: Vec3 }[];
  lasers: { a: Vec3; b: Vec3; age: number }[];
  melts: Melt[];
  /** The flak pellets' streaks left after they burst (Tracer.streak()). Absent: none. */
  streaks?: { a: Vec3; b: Vec3; age: number }[];
}

/** The sparks behind a ninja's bomb in flight. */
const FUSE_SPARKS = 7;

/** Appends the scene's balls, flashes, bolts and sparks, turned to the eye; `rnd` the tracer's own numbers (flicker). */
export const paint = (out: Out, eye: Vec3, scene: Scene, rnd: () => number) => {
  const { glows, sparks, bolts, balls, zaps, hot, rays, lasers, melts, streaks = [] } = scene;
  // The double blast's pellets' lines, left a moment: thin, hot, fading.
  for (const { a, b, age } of streaks) {
    const k = 1 - age / STREAK;
    FLAK_GLOW.forEach(([r, rgb], i) =>
      ribbon(
        out,
        b,
        a,
        r * 0.45 * k,
        rgb.map(c => c * k),
        eye,
        0.02 * i,
        r * 0.1 * k,
        0.1,
      ),
    );
  }
  for (const { a, b, age } of lasers) {
    const d = norm(sub(b, a));
    const len = Math.hypot(...sub(b, a));
    const flown = Math.min(age * PLASMA_SPEED, len);
    const p = a.map((v, i) => v + d[i] * flown) as Vec3;
    const end = a.map((v, i) => v + d[i] * Math.max(flown - CANNON_TRAIL, 0)) as Vec3;
    BALL.forEach(([r, , lift], i) => {
      disc(out, p, r, RED[i], eye, lift);
      ribbon(out, p, end, r * 0.5, RED[i], eye, lift, 0, 0.1);
    });
  }
  for (const { p, age, from } of rays) {
    // Snapped on, flickering, thinning out.
    const k = Math.min(1, age / 0.06) * Math.sqrt(1 - age / RAY) * (0.8 + 0.2 * Math.sin(age * 90));
    for (let j = 0; j < RAYS; j++) {
      const a = (j * 2 * Math.PI) / RAYS + p[0] + p[2];
      const [c, r] = from ? [from, BORE] : [[p[0], p[1] + SKY, p[2]], SPREAD];
      const top: Vec3 = [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r];
      LASER.forEach(([w, rgb], i) =>
        ribbon(
          out,
          top,
          p,
          w * k,
          rgb.map(c => c * k),
          eye,
          0.02 * i,
        ),
      );
    }
    LASER.forEach(([w, rgb], i) =>
      disc(
        out,
        [p[0], p[1] + 0.9, p[2]],
        w * 2.5 * k,
        rgb.map(c => c * k),
        eye,
        0.03 * i,
        16,
      ),
    );
  }
  for (const { p, d, tail, power = 1, arc, gold, smoke, bomb, hand } of balls) {
    if (arc) {
      crescent(out, p, d, arc, eye);
      continue;
    }
    if (smoke) {
      // Drawn solid (Tracer.solids()): no fire.
      continue;
    }
    if (bomb) {
      // Solid too, its fuse with it: here the few sparks it leaves behind.
      for (let i = 1; i <= FUSE_SPARKS; i++) {
        const at = p.map((v, j) => v - d[j] * tail * (i / FUSE_SPARKS) + rnd() * 0.02 * i) as Vec3;
        disc(out, at, 0.026 * (1.1 - i / FUSE_SPARKS), HOT[1], eye, 0, 4);
      }
      continue;
    }
    if (rocketOf({ power })) {
      // The rocket launcher's are solid, their fire and smoke their own (rocket/fx.ts).
      continue;
    }
    if (power === NADE) {
      // A grenade: a small hot core in an orange glow, a thin trail of it behind.
      HOT.forEach((rgb, i) => {
        disc(out, p, i ? 0.035 : 0.09, rgb, eye, 0.02 * i);
        ribbon(
          out,
          p,
          sub(p, d.map(c => c * tail) as Vec3),
          i ? 0.012 : 0.03,
          rgb,
          eye,
          0.02 * i,
          0,
          0.1,
        );
      });
      continue;
    }
    if (power === FLAK_SHARD) {
      // A flak shard (the user, 2026-12-01): a small white-hot fragment in an orange glow, a short
      // trail of it behind, tapering.
      const back = sub(p, d.map(c => c * Math.min(tail, 0.45)) as Vec3);
      FLAK_GLOW.forEach(([r, rgb], i) => {
        disc(out, p, r, rgb, eye, 0.02 * i, 6);
        ribbon(out, p, back, r * 0.6, rgb, eye, 0.02 * i, 0, 0.1);
      });
      continue;
    }
    if (power === FLAK_PELLET) {
      // A pellet: a fast thin streak, hot white at its head.
      const back = sub(p, d.map(c => c * tail) as Vec3);
      FLAK_GLOW.forEach(([r, rgb], i) => ribbon(out, p, back, r * 0.3, rgb, eye, 0.02 * i, 0, 0.1));
      continue;
    }
    if (power === HARPOON) {
      // A narrow bronze shaft with a bright point, rather than a round plasma bolt.
      const back = p.map((v, i) => v - d[i] * Math.max(tail, 0.28)) as Vec3;
      ribbon(out, p, back, 0.018, [0.62, 0.38, 0.18], eye, 0.015, 0.004, 0.1);
      disc(out, p, 0.025, [2.4, 1.55, 0.7], eye, 0.025, 8);
      continue;
    }
    if (ninjaKind(power)) {
      // The ninja's (drawn solid by Tracer.solids()): a faint streak of the air it cuts, no glow;
      // the kusarigama's chain none.
      if (!hand) {
        const back = p.map((v, i) => v - d[i] * Math.min(tail, 1.2)) as Vec3;
        ribbon(out, p, back, 0.012, [0.32, 0.34, 0.38], eye, 0.01, 0, 0.1);
      }
      continue;
    }
    if (power === DISK || power === DISK_RETURN) {
      // The armour's disc (the user, 2026-11-23), spinning nearly flat and banked into its
      // flight, a blue trail behind it.
      const back = p.map((v, i) => v - d[i] * Math.max(tail * DISC_TRAIL, 0.3)) as Vec3;
      DISC_GLOW.forEach(([w, rgb], i) => ribbon(out, p, back, w, rgb, eye, 0.02 * i, 0, 0.1));
      continue;
    }
    // A rover's bolt is a streak: four times the trail.
    const end = p.map((v, i) => v - d[i] * tail * (power === ROVER_BOLT ? 4 : 1)) as Vec3;
    // A charged ball swells, up to twice the size at the full charge, and turns orange; the
    // laser rifle's (power 0) is red and smaller.
    const bolt = power === ROVER_BOLT;
    const big = bolt ? 0.8 : power ? 1 + 0.25 * (power - 1) : 0.7;
    BALL.forEach(([r, c, lift], i) => {
      const rgb = bolt
        ? GREEN[i]
        : power
          ? tint(gold ? YELLOW[i] : c, i, Math.min(1, (power - 1) / 2))
          : RED[i];
      disc(out, p, r * big, rgb, eye, lift);
      if (tail > 0.01) {
        ribbon(out, p, end, r * 0.5 * big, rgb, eye, lift, 0, 0.1);
      }
    });
  }
  // A charging muzzle: an orange light swelling to 6 cm and flickering, its own size even
  // at the own muzzle, a hand's length from the eye.
  for (const { p, k } of hot) {
    const f = 0.8 + 0.2 * rnd();
    HOT.forEach((rgb, i) =>
      disc(
        out,
        p,
        (i ? 0.012 + 0.018 * k : 0.02 + 0.04 * k) * f,
        rgb.map(c => c * (0.5 + 0.5 * k)),
        eye,
        0.01 * i,
        8,
        1,
      ),
    );
  }
  for (const { p, age, size = 1 } of glows.filter(g => g.ring)) {
    // The shock wave: a band a tenth of its radius wide, out fast then slower, dimming.
    const k = age / BOOM;
    const [r, c] = [size * Math.sqrt(k), BLAZE[1].map(v => v * (1 - k))];
    const at = (i: number, q: number): Vec3 => [
      p[0] + Math.cos((i * Math.PI) / 12) * q,
      p[1],
      p[2] + Math.sin((i * Math.PI) / 12) * q,
    ];
    for (let i = 0; i < 24; i++) {
      const [a, b, d, e] = [at(i, r), at(i + 1, r), at(i + 1, r * 0.9), at(i, r * 0.9)];
      for (const v of [a, b, d, a, d, e]) {
        vert(out, v, c);
      }
    }
  }
  for (const { p, age, size = 1 } of glows.filter(g => g.tesla)) {
    // Out to its radius in a third of its time, a jagged loop just off the floor, and a few bolts
    // from the chest out to it, a new shape each frame.
    const k = age / TESLA;
    const [r, f] = [size * Math.min(1, Math.sqrt(3 * k)), 1 - k];
    const at = (a: number, q: number, h: number): Vec3 => [
      p[0] + Math.cos(a) * q,
      p[1] + h,
      p[2] + Math.sin(a) * q,
    ];
    const zig = (line: Vec3[], w: number) => {
      for (let i = 1; i < line.length; i++) {
        ZAP.forEach(([h, rgb], z) =>
          ribbon(out, line[i - 1], line[i], h * w * f, rgb, eye, 0.01 * z, h * w * f, 0.35),
        );
      }
    };
    const loop = Array.from({ length: 41 }, (_, i) =>
      at((i * Math.PI) / 20, r, 0.15 + 0.2 * Math.abs(rnd())),
    );
    loop[40] = loop[0];
    zig(loop, 1.6);
    for (let j = 0; j < 5; j++) {
      const a = rnd() * Math.PI;
      zig(
        [0, 1, 2, 3, 4].map(i => at(a + (i % 4 && rnd() * 0.2), (r * i) / 4, 1 - 0.2 * i)),
        0.8,
      );
    }
  }
  for (const { p, age, puffs = [], size = 1 } of glows.filter(g => g.boom && !g.ring)) {
    // The fireball, at its true size: out to FIRE of NADE_R in a quarter of its time, then it
    // shrinks away, white-hot inside orange, with a few puffs of the orange round it.
    const k = age / BOOM;
    const r =
      (size * FIRE * NADE_R * (k < 0.25 ? Math.sqrt(4 * k) : (1 - k) / 0.75)) / far(eye, p, 1);
    puffs.forEach(d =>
      disc(
        out,
        p.map((c, i) => c + d[i] * r * far(eye, p, 1)) as Vec3,
        0.55 * r,
        BLAZE[0],
        eye,
        0,
        8,
        1,
      ),
    );
    BLAZE.forEach((rgb, i) => disc(out, p, r * (1 - 0.3 * i), rgb, eye, 0.05 * (i + 1), 16, 1));
  }
  for (const { p, age, puffs = [] } of glows.filter(g => g.impact)) {
    // The dust swells fast, then slower, and shrinks away at its end; the flash before it.
    const t = age / IMPACT;
    puffs.forEach((o, i) =>
      disc(
        out,
        p.map((v, j) => v + o[j] * (1 + 4 * t)) as Vec3,
        (0.06 + 0.16 * Math.sqrt(t)) * (1 - t ** 3) * (1 - 0.05 * i),
        DUST.map(c => c * (1 - 0.3 * t) * (1 - 0.04 * i)),
        eye,
        0.01 * i,
        10,
      ),
    );
    if (age < IMPACT_FLASH) {
      const k = 1 - age / IMPACT_FLASH;
      disc(out, p, 0.1 + 0.16 * k, [3.2 * k + 0.4, 2.6 * k + 0.3, 1.8 * k], eye, 0.08, 12);
    }
  }
  for (const { p, age } of glows.filter(g => g.flare)) {
    // Out to its widest at once, then it collapses on its white core: a blinding blink on the foe.
    const k = 1 - age / FLARE;
    FLARE_RGB.forEach((rgb, i) =>
      disc(
        out,
        p,
        FLARE_R * (0.35 + 0.65 * k) * k * (1 - 0.32 * i),
        rgb.map(c => c * k),
        eye,
        0.1 + 0.02 * i,
        16,
        1,
      ),
    );
  }
  for (const { p, age, splash, fine, hot: h = 0, gold } of glows.filter(
    g => !g.boom && !g.tesla && !g.impact && !g.flare,
  )) {
    // A flash shrinks; a splash swells a little as it fades. A charged one is orange and bigger,
    // a laser rifle's red.
    const k = 1 - age / (splash ? SPLASH : FLASH);
    BALL.forEach(([r, rgb, lift], i) =>
      disc(
        out,
        p,
        fine
          ? r * SPLASH_WIDE[+(h < 0)] * (1.6 - 0.6 * k)
          : (splash ? r * (3 - 2 * k) : r * 0.7 * k) * (1 + Math.abs(h)),
        (h < 0 ? RED[i] : tint(gold ? YELLOW[i] : rgb, i, h)).map(c => c * (0.4 + 0.6 * k)),
        eye,
        lift,
      ),
    );
  }
  for (const m of melts) {
    drawMelt(out, m);
  }
  for (const { a, b, k: grip = 0 } of zaps) {
    // A bolt that has held its target a while is up to ZAP_GRIP times as thick, its halo brighter.
    const wide = 1 + (ZAP_GRIP - 1) * grip;
    const glow = ZAP.map(([w, rgb]) => [w * wide, rgb.map(c => c * (1 + 0.2 * grip))] as const);
    // Kinks every KINK metres or so, thrown across by a tenth of that, the ends held; a branch
    // leaves a kink and forks off for three more.
    const d = sub(b, a);
    const l = Math.hypot(...d);
    const n = Math.min(Math.max(Math.ceil(l / KINK), 4), 40);
    const off = (p: Vec3, k: number): Vec3 =>
      p.map(v => v + rnd() * k * Math.min(l, 4) * 0.04) as Vec3;
    const line = [a];
    for (let i = 1; i < n; i++) {
      line.push(off(a.map((v, j) => v + (d[j] * i) / n) as Vec3, 1));
    }
    line.push(b);
    const from = Math.floor((0.3 + 0.4 * Math.abs(rnd())) * n);
    const fork = [line[from]];
    for (let i = 1; i <= 3; i++) {
      fork.push(off(fork[i - 1].map((v, j) => v + (d[j] * 0.8) / n) as Vec3, 1.5));
    }
    for (const [path, k] of [
      [line, 1],
      [fork, 0.5],
    ] as [Vec3[], number][]) {
      for (let i = 1; i < path.length; i++) {
        // Thinner near the eye, so that the own bolt does not fill the view.
        glow.forEach(([w, rgb], z) =>
          ribbon(out, path[i - 1], path[i], w * k, rgb, eye, 0.01 * z, w * k, 0.35),
        );
      }
    }
  }
  for (const { a, m, b, age, wide } of bolts) {
    const k = (1 - age / BOLT) * (wide ? wide * far(eye, m, 1) : 1);
    for (const [p, q] of [
      [a, m],
      [m, b],
    ]) {
      RIBBONS.forEach(([w, rgb, lift]) => ribbon(out, p, q, w * 0.5 * k, rgb, eye, lift));
    }
  }
  for (const { p, age, red, hot: ember, blood, acid, steel } of sparks) {
    if (blood) {
      disc(out, p, 0.05 * (1 - (0.5 * age) / GORE), acid ? ACID : BLOOD, eye, 0, 5);
      continue;
    }
    const k = 1 - age / (ember ? EMBER : SPARK);
    disc(
      out,
      p,
      (ember ? 0.06 : steel ? 0.03 : 0.022) * k,
      ember
        ? [3 * k + 0.6, 1.4 * k, 0.2 * k]
        : steel
          ? [3 * k + 0.8, 1.3 * k + 0.3, 0.3 * k]
          : red
            ? RED[1]
            : [1.4 * k + 0.4, 2.2 * k + 0.3, 3],
      eye,
      0,
      4,
    );
  }
};
