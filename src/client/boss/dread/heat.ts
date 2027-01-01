// The Dreadnought's heat and its hurts (docs/DREADNOUGHT.md): steam from its vents and the rings that close on it when it
// is there to be struck, the pulse of its bare reactor, what a hit throws by the plate it met, its front torn off, its
// dust and its crash as it charges, its end.
import { ACT, PHASE } from '../../../shared/boss/data';
import { PLATE } from '../../../shared/boss/dread/data';
import { waving } from '../../../shared/boss/wave';
import { hash } from '../../../shared/maths/hash';
import { BLOWS } from '../../dread/data/pace';
import { drawn } from '../../dread/state';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { drawWave } from '../storm/wave';
import { circle } from '../storm/write';
import { BLOWN, BLOWN_R, DEATH, PUFFS, PULSE, SIDES, STRIKE, STRUCK } from './data';
import type { Motes } from './data';
import type { Cracks } from './floor';
import { halo, star } from '../storm/shapes';
import { locate } from './spots';
import type { Track } from './track';

const ROUND = circle(SIDES);

export const createHeat = (motes: Motes, cracks: Cracks) => {
  let act = -1;
  let [puffed, hit, torn, died] = [0, 0, false, Infinity];
  /** The last hit: where. */
  const at: Vec3 = [0, 0, 0];
  let blasts = 0;

  /** Whether another puff goes, one each `every` seconds; `n` its number. */
  let n = 0;
  const due = (every: number, now: number): boolean => {
    if (now - puffed < every) {
      return false;
    }
    puffed = now - puffed > 12 * every ? now : puffed + every;
    n++;
    return true;
  };
  /** Steam out of a vent: its stacks up, the flaps at its back out. */
  const steams = (T: Track, now: number, force: number): void => {
    const side = n % 2 ? 1 : -1;
    const low = n % 3 === 0;
    const p = locate(low ? 'reactor' : side > 0 ? 'stackR' : 'stackL', T.x, T.y, T.z, T.yaw);
    const [s, c] = [Math.sin(T.yaw), Math.cos(T.yaw)];
    const r = (k: number) => hash(n, k, 96) - 0.5;
    const [aside, back] = [low ? side * (0.75 + r(1) * 0.3) : r(1) * 0.2, low ? 0.15 : 0];
    const [u, v, w] = low
      ? [side * (2.6 + r(2)) * force, (1.2 + r(3)) * force, (2.4 + r(4)) * force]
      : [side * 0.8 * force + r(2), (4.6 + 2 * r(3)) * force, (1 + r(4)) * force];
    motes.add(
      'steam',
      p[0] + c * aside + s * back,
      p[1] + r(5) * 0.3,
      p[2] - s * aside + c * back,
      c * u + s * w,
      v,
      -s * u + c * w,
      T.y,
      now,
    );
  };

  const struck = (out: Out, T: Track, eye: Vec3, now: number): void => {
    const h = T.hit;
    if (h.n !== hit) {
      hit = h.n;
      const off = h.yaw - T.yaw;
      const bare = h.plate === PLATE.BARE;
      const ahead = Math.cos(off);
      if (bare && (ahead < -0.6 || (T.phase === PHASE.CORE && ahead > 0.4))) {
        const p = locate(ahead < 0 ? 'reactor' : 'chest', T.x, T.y, T.z, T.yaw);
        const j = (k: number) => 0.45 * (hash(hit, k, 97) - 0.5);
        [at[0], at[1], at[2]] = [p[0] + j(1), p[1] + j(2), p[2] + j(3)];
      } else {
        const way = h.yaw + 0.7 * (hash(hit, 1, 97) - 0.5);
        const up = 1.9 + 1.2 * hash(hit, 2, 97);
        [at[0], at[1], at[2]] = [
          T.x - Math.sin(way) * STRUCK.off,
          T.y + up,
          T.z - Math.cos(way) * STRUCK.off,
        ];
      }
      const [u, w] = [-Math.sin(h.yaw), -Math.cos(h.yaw)];
      motes.burst(
        'spark',
        STRUCK.sparks[h.plate],
        at[0],
        at[1],
        at[2],
        3.5,
        4,
        T.y,
        now,
        u * 4,
        w * 4,
      );
      if (bare) {
        motes.burst('fire', 2, at[0], at[1], at[2], 0.8, 1.5, T.y, now, u, w);
      }
    }
    const age = now - h.at;
    if (age >= 0 && age < STRUCK.life) {
      const r = STRUCK.r[h.plate] * (1 - (0.6 * age) / STRUCK.life);
      star(
        out,
        at[0],
        at[1],
        at[2],
        r,
        r * 0.35,
        STRUCK.points,
        STRUCK.rgb[2],
        STRUCK.rgb[h.plate],
        hit * 1.3,
        eye,
        0.35,
      );
    }
  };

  /** Dead: small blasts, then the reactor's own, and its smoke for as long as it is seen. */
  const ends = (out: Out, T: Track, eye: Vec3, now: number): void => {
    const age = now - T.died;
    if (T.died !== died) {
      [died, blasts] = [T.died, 0];
    }
    const [s, c] = [Math.sin(T.yaw), Math.cos(T.yaw)];
    // Down on its legs by then, all of it lower than it stands.
    const low = drawn.at ? drawn.at.pos[1][1] - T.y - 1.88 : -0.7;
    DEATH.blasts.forEach(([when, x, y, z], i) => {
      const [px, py, pz] = [T.x + c * x - s * z, T.y + Math.max(0.5, y + low), T.z - s * x - c * z];
      if (age >= when && !(blasts & (1 << i))) {
        blasts |= 1 << i;
        motes.burst('fire', 5, px, py, pz, 2, 2.5, T.y, now);
        motes.burst('spark', 8, px, py, pz, 6, 6, T.y, now);
        motes.burst('smoke', 2, px, py, pz, 1, 1.5, T.y, now);
      }
      if (age >= when && age < when + 0.1) {
        star(out, px, py, pz, 0.9, 0.4, 8, STRUCK.rgb[2], STRUCK.rgb[1], i, eye, 0.6);
      }
    });
    if (age >= BLOWS && !(blasts & 128)) {
      blasts |= 128;
      const [px, py, pz] = locate('reactor', T.x, T.y, T.z, T.yaw);
      motes.burst('fire', 26, px, py, pz, 6, 6.5, T.y, now);
      motes.burst('spark', 34, px, py, pz, 13, 11, T.y, now);
      motes.burst('smoke', 16, px, py, pz, 4.5, 5, T.y, now);
      motes.burst('chip', 12, px, py, pz, 7, 8, T.y, now);
      cracks.add(T.x, T.y, T.z, 3.4, now);
    }
    const blown = age - BLOWS;
    drawWave(out, T.x, T.y, T.z, blown, BLOWN, BLOWN_R);
    if (blown >= 0 && blown < 0.22) {
      const [px, py, pz] = locate('reactor', T.x, T.y, T.z, T.yaw);
      const r = 2.6 * (1 - blown / 0.22) ** 0.6;
      star(
        out,
        px,
        py,
        pz,
        r,
        r * 0.55,
        12,
        STRUCK.rgb[2],
        STRUCK.rgb[1],
        0.4 + blown * 4,
        eye,
        1.4,
      );
    }
    if (blown > 0.1 && age < DEATH.smokes && due(PUFFS.wreck, now)) {
      const p = locate(n % 3 ? 'reactor' : 'chest', T.x, T.y, T.z, T.yaw);
      const r = (k: number) => hash(n, k, 98) - 0.5;
      motes.add(
        'smoke',
        p[0] + r(1) * 0.8,
        p[1] + 0.2,
        p[2] + r(2) * 0.8,
        r(3) * 1.4,
        1.6 + r(4),
        r(5) * 1.4,
        T.y,
        now,
      );
    }
  };

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const was = act;
    act = T.act;
    struck(out, T, eye, now);
    if (T.died < Infinity) {
      ends(out, T, eye, now);
      return;
    }
    died = Infinity;
    if (T.torn === Infinity) {
      torn = false;
    } else if (!torn) {
      torn = true;
      if (T.torn > 0) {
        // Its front goes: what held it bursts, and burns.
        const p = locate('chest', T.x, T.y, T.z, T.yaw);
        const [u, w] = [-Math.sin(T.yaw) * 3, -Math.cos(T.yaw) * 3];
        motes.burst('spark', 26, p[0], p[1], p[2], 6, 6, T.y, now, u, w);
        motes.burst('fire', 9, p[0], p[1], p[2], 2.4, 3, T.y, now, u, w);
        motes.burst('smoke', 7, p[0], p[1], p[2], 1.6, 2.5, T.y, now, u, w);
      }
    }
    const open = act === ACT.VENT;
    if (open && was !== ACT.VENT) {
      for (let i = 0; i < 14; i++) {
        n++;
        steams(T, now, 1.5);
      }
    }
    if (open || act === ACT.KNEEL || act === ACT.BROKEN) {
      // Stunned, its whole model says it (E TO EXECUTE).
      const [x, y, z] = [T.x, T.y + STRIKE.y - (open ? 0.45 : 0.75), T.z];
      // Who is at its feet sees past them.
      const close = Math.min(1, Math.hypot(x - eye[0], z - eye[2]) / STRIKE.near);
      for (let i = 0; i < 2 && act !== ACT.BROKEN; i++) {
        const u = (now / STRIKE.every + i / 2) % 1;
        const r = (STRIKE.r[0] + (STRIKE.r[1] - STRIKE.r[0]) * u) * close;
        halo(out, x, y, z, r, STRIKE.half * (0.3 + 0.7 * u), ROUND, STRIKE.rgb, eye, STRIKE.off);
      }
      if (open) {
        while (due(PUFFS.vent, now)) {
          // In heaves.
          steams(T, now, 0.75 + 0.45 * Math.sin(now * 5.2));
        }
      } else if (act === ACT.BROKEN && due(PUFFS.stunned, now)) {
        const p = locate(n % 2 ? 'reactor' : 'stackL', T.x, T.y, T.z, T.yaw);
        const r = (k: number) => hash(n, k, 90) - 0.5;
        if (n % 3 === 0) {
          motes.burst('spark', 2, p[0], p[1], p[2], 2.5, 2.5, T.y, now);
        }
        motes.add('smoke', p[0], p[1], p[2], 1.6 * r(1), 1.4 + r(2), 1.6 * r(3), T.y, now);
      }
    } else if (act !== ACT.WAKE && act !== ACT.RISE && !waving(act)) {
      // The bare reactor breathes, faster the hotter: at its back, in its chest too once its front is off.
      const u = ((now * (1 + 0.35 * T.heat)) / PULSE.every) % 1;
      const r = PULSE.r[0] + (PULSE.r[1] - PULSE.r[0]) * u;
      for (let i = 0; i < (T.phase === PHASE.CORE ? 2 : 1); i++) {
        const [x, y, z] = locate(i ? 'chest' : 'reactor', T.x, T.y, T.z, T.yaw);
        halo(out, x, y, z, r, PULSE.half * (1 - u), ROUND, PULSE.rgb, eye, PULSE.off);
      }
      if (act === ACT.RAM) {
        if (due(PUFFS.charge, now)) {
          const p = locate(n % 2 ? 'footR' : 'footL', T.x, T.y, T.z, T.yaw);
          const [u1, w1] = [2.4 * (hash(n, 1, 99) - 0.5), 2.4 * (hash(n, 2, 99) - 0.5)];
          motes.add(n % 4 ? 'dust' : 'spark', p[0], T.y + 0.1, p[2], u1, 1.8, w1, T.y, now);
        }
      } else if (T.heat && due(PUFFS.idle / T.heat, now)) {
        steams(T, now, 0.35);
      }
    }
    if (act === ACT.KNEEL && was === ACT.RAM) {
      // Head on into a wall or a cover.
      const [fx, fz] = [-Math.sin(T.line), -Math.cos(T.line)];
      const [x, z] = [T.x + fx * 1.35, T.z + fz * 1.35];
      motes.burst('dust', 22, x, T.y + 1.5, z, 5, 3.5, T.y, now, -fx * 2, -fz * 2);
      motes.burst('chip', 16, x, T.y + 1.8, z, 4, 5, T.y, now, -fx * 4, -fz * 4);
      motes.burst('spark', 18, x, T.y + 1.9, z, 5, 5, T.y, now, -fx * 5, -fz * 5);
      cracks.add(T.x + fx * 0.6, T.y, T.z + fz * 0.6, 2, now);
    }
  };
};
