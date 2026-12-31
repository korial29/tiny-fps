// What the special attacks of the guards' chief leave (docs/CAVES.md "The chief"), blended over the finished scene as the halberds' blades are
// (laser/pass.ts): the rings and their crack, the crescents and their trail, the whirl, and where a crescent ends. All of it is worked out
// from the fight's own ticks (clock.ts), at the rule's own places, radii and heights. Nothing is drawn, nor asked of GL, when there is none.
import { SPECIAL, WHIRL, CRESCENT, RING } from '../../../shared/caves/chief/data';
import { RING_TICKS, flightOf, flown } from '../../../shared/caves/chief/state';
import type { Crescent } from '../../../shared/caves/chief/state';
import { ringR } from '../../../shared/boss/dread/ring';
import { TICK_HZ } from '../../../shared/constants/core';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { drawBuffers } from '../../render/attachments';
import { drawGoing } from '../going/draw';
import type { Lent } from '../going/draw';
import { going } from '../going/state';
import { linkProgram } from '../../render/program';
import { fogOf } from '../../render/scene';
import type { LaserPass } from '../../render/scene';
import type { Targets } from '../../render/types';
import { bursts } from './bursts';
import type { Burst } from './bursts';
import { duelNow, flownTicks, special } from './clock';
import { SPECIALS as S } from './data';
import {
  BITS,
  BITS_FRAG,
  BITS_VERT,
  FLAT,
  FLAT_FRAG,
  FLAT_VERT,
  WAVE,
  WAVE_FRAG,
  WAVE_VERT,
} from './glsl';
import { him } from './him';
import { bits, grids } from './shape';

const NAMES = ['m', 'A', 'B', 'C', 'E', 'K', 'F', 'V', 'L', 'G', 'M', 'W'];
type At = Record<string, WebGLUniformLocation>;
type Prog = [WebGLProgram, At];
/** gl.NONE, then gl.COLOR_ATTACHMENT1: the G-buffer alone. */
const SECOND = [0, 0x8ce1];
/** The tick the whirl's light is out by. */
const OVER = WHIRL.warn + WHIRL.ticks;
/** Seconds a flash lasts, and a spark or a stone at the longest. */
const [FLASH, FLIES] = [0.16, 1.35];
const ease = (x: number) => Math.min(1, Math.max(0, x));
const alight = (b: Burst) => b.t < S.burst;

export const createSpecials = (
  gl: WebGL2RenderingContext,
  world: World,
  target: Pick<Targets, 'layers' | 'art'>,
): LaserPass => {
  const fog = fogOf(world.def);
  const waves = grids();
  const flies = bits();
  let progs: { wave: Prog; flat: Prog; bit: Prog };
  let vaos: { wave: WebGLVertexArrayObject; flat: WebGLVertexArrayObject; bit: typeof vaos.wave };
  /** Not drawn yet: the first frame draws one of each with no light, for the driver to make its pipelines then. */
  let cold = true;
  let u: At;
  /** One of the program `of`, its kind `k`, at (x, y, z), `left` of its light left. */
  const lay = (
    of: keyof typeof progs,
    k: number,
    x: number,
    y: number,
    z: number,
    left: number,
    gold = false,
  ) => {
    [, u] = progs[of];
    gl.useProgram(progs[of][0]);
    gl.bindVertexArray(vaos[of]);
    gl.uniform1i(u.K, k);
    gl.uniform4f(u.A, x, y, z, left);
    gl.uniform1f(u.G, +gold);
  };
  const square = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const sparks = (n: number = S.bits.sparks) => gl.drawArrays(gl.TRIANGLES, 0, 6 * n);

  /** A slam `t` ticks after the blow; `mask`: what the pixel mode's lines stay off, alone. */
  const slam = (x: number, y: number, z: number, t: number, mask: boolean) => {
    const s = t / TICK_HZ;
    const left = ease((RING_TICKS - t) / S.gone);
    if (left <= 0) {
      return;
    }
    if (!mask) {
      lay('flat', FLAT.CRACK, x, y, z, ease((RING_TICKS - t) / 30));
      gl.uniform4f(u.C, S.crack.r, S.lift * 0.6, S.crack.r, 0);
      gl.uniform4f(u.B, 0, s, x * 7 + z, 0);
      square();
    }
    lay('wave', WAVE.RING, x, y, z, left);
    gl.uniform4f(u.B, ringR(t, RING), s, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, waves.ring);
    if (s < FLIES) {
      lay('bit', BITS.STONES, x, y, z, 1);
      gl.uniform4f(u.B, 0, s, 0, 0);
      gl.drawArrays(gl.TRIANGLES, flies.sparks, flies.stones);
      if (!mask) {
        lay('bit', BITS.SPARKS, x, y, z, 1);
        gl.uniform4f(u.B, 0, s, 0, 0);
        sparks();
      }
    }
    if (!mask && s < FLASH) {
      flash(x, y + 0.35, z, 1.7, 1 - s / FLASH, false);
    }
  };
  const flash = (x: number, y: number, z: number, r: number, left: number, gold: boolean) => {
    lay('bit', BITS.FLASH, x, y, z, left, gold);
    gl.uniform4f(u.B, r, 0, 0, 0);
    sparks(1);
  };

  const crescent = (c: Crescent, t: number, mask: boolean) => {
    const left = ease((flightOf(c.back) - t) / S.gone);
    if (left <= 0) {
      return;
    }
    const r = flown(t, c.back);
    if (!mask) {
      const [x, z] = [c.x - Math.sin(c.yaw) * r, c.z - Math.cos(c.yaw) * r];
      const l = (S.blade.trail + 0.9) / 2;
      const wide = CRESCENT.half + 0.75;
      lay('flat', FLAT.TRAIL, x, c.y, z, left, c.back);
      gl.uniform4f(u.C, wide, S.lift, l, 0.9 - l);
      gl.uniform4f(u.B, r, 0, c.yaw, 0);
      square();
      lay('flat', FLAT.STREAKS, x, c.y, z, left, c.back);
      gl.uniform4f(u.C, CRESCENT.half, CRESCENT.h / 2, l, -l);
      gl.uniform4f(u.B, r, 0, c.yaw, 0);
      square();
    }
    lay('wave', WAVE.BLADE, c.x, c.y, c.z, left, c.back);
    gl.uniform4f(u.B, r, t / TICK_HZ, c.yaw, 0);
    gl.drawArrays(gl.TRIANGLES, waves.ring, waves.blade);
  };

  const whirl = (t: number, mask: boolean) => {
    const { at, turn, vx, vz } = him;
    const tall = Math.min(S.whirl.to, Math.max(S.whirl.from, him.tall));
    const [x, y, z] = at;
    const s = t / TICK_HZ;
    // Thin as he gathers speed, whole once it hurts, out as he stops.
    const left = ease(1 - (t - OVER) / S.whirl.gone);
    const strong = ease((t - WHIRL.warn) / 6);
    const k = left * (0.45 * ease(t / WHIRL.warn) ** 2 + 0.55 * strong);
    if (k > 0) {
      if (!mask) {
        lay('flat', FLAT.REACH, x, y, z, left * strong);
        gl.uniform4f(u.C, WHIRL.r + 0.5, S.lift, WHIRL.r + 0.5, 0);
        gl.uniform4f(u.B, 0, s, 0, 0);
        square();
        lay('flat', FLAT.DISC, x, y, z, k);
        gl.uniform4f(u.C, WHIRL.r, tall, WHIRL.r, 0);
        gl.uniform4f(u.B, 0, s, Math.PI, turn);
        square();
      }
      lay('wave', WAVE.RIM, x, y, z, k);
      gl.uniform4f(u.B, tall, s, turn, 0);
      gl.drawArrays(gl.TRIANGLES, waves.ring, waves.blade);
    }
    if (!mask && t < OVER + TICK_HZ) {
      for (const kind of [BITS.GRASS, BITS.WHIRL]) {
        lay('bit', kind, x, y, z, 1);
        gl.uniform4f(u.B, 0, s, turn, OVER / TICK_HZ);
        gl.uniform4f(u.W, vx, tall, vz, 0);
        sparks();
      }
    }
  };

  const lent: Lent = {
    lay,
    b: (x, y, z, w) => gl.uniform4f(u.B, x, y, z, w),
    c: (x, y, z, w) => gl.uniform4f(u.C, x, y, z, w),
    square,
    ribbons: () => gl.drawArrays(gl.TRIANGLES, waves.ring, waves.blade),
    sparks,
  };
  /** What is drawn of the fight; whether anything was. */
  const all = (eye: Vec3, mask: boolean): void => {
    if (going.on) {
      drawGoing(lent, mask);
    }
    const d = duelNow();
    if (d) {
      for (let i = 0; i < d.rings.length; i++) {
        const { x, y, z } = d.rings[i];
        slam(x, y, z, flownTicks(i), mask);
      }
      for (let i = 0; i < d.blades.length; i++) {
        crescent(d.blades[i], flownTicks(d.rings.length + i), mask);
      }
      const { act, t } = special();
      if (act === SPECIAL.WHIRL && him.seen) {
        whirl(t, mask);
      }
    }
    if (!mask) {
      for (const b of bursts) {
        // Not on his own eyes: what met him says so on its own.
        const near = Math.hypot(b.x - eye[0], b.z - eye[2]) < 1.5;
        if (b.t < S.burst && !near) {
          lay('bit', BITS.BURST, b.x, b.y + 0.7, b.z, 1, b.gold);
          gl.uniform4f(u.B, 0, b.t, 0, 0);
          sparks();
          const left = 1 - b.t / (2 * FLASH);
          if (left > 0) {
            flash(b.x, b.y + 0.9, b.z, b.gold ? 1.5 : 0.9, left, b.gold);
          }
        }
      }
    }
  };
  const any = (): boolean => {
    const d = duelNow();
    const whirls = special().act === SPECIAL.WHIRL && him.seen;
    return (
      !!(d && (d.rings.length || d.blades.length || whirls)) || going.on || bursts.some(alight)
    );
  };
  /** One of each, unseen. */
  const warm = () => {
    for (const of of ['flat', 'wave', 'bit'] as const) {
      lay(of, 0, 0, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  return {
    setup() {
      const link = (vert: string, frag: string): Prog => {
        const p = linkProgram(gl, vert, frag, NAMES) as Prog;
        gl.uniform4fv(p[1].F, fog);
        return p;
      };
      progs = {
        wave: link(WAVE_VERT, WAVE_FRAG),
        flat: link(FLAT_VERT, FLAT_FRAG),
        bit: link(BITS_VERT, BITS_FRAG),
      };
      const hold = (v: readonly number[], sizes: readonly number[]) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        if (v.length) {
          gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        }
        const stride = 4 * sizes.reduce((a, b) => a + b, 0);
        let from = 0;
        sizes.forEach((n, i) => {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, from);
          from += 4 * n;
        });
        return vao;
      };
      vaos = { wave: hold(waves.v, [2]), flat: hold([], []), bit: hold(flies.v, [3, 4]) };
      gl.bindVertexArray(null);
      cold = true;
    },
    draw(vp, eye, _rays, _now, vision) {
      const some = any();
      if (!some && !cold) {
        him.seen = false;
        going.on = false;
        return false;
      }
      for (const [prog, at] of Object.values(progs)) {
        gl.useProgram(prog);
        gl.uniformMatrix4fv(at.m, false, vp);
        gl.uniform3fv(at.E, eye);
        gl.uniform1f(at.V, +vision);
        gl.uniform1f(at.L, target.art ? 1 : S.classic);
        gl.uniform1f(at.M, 0);
      }
      // Blended: the colour alone (render/attachments.ts).
      drawBuffers(gl, target.layers, false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      gl.depthMask(false);
      if (cold) {
        warm();
        cold = false;
      }
      if (some) {
        all(eye, false);
      }
      gl.disable(gl.BLEND);
      if (some && target.layers > 1) {
        // The pixel mode's lines and shade of what is behind stay off what is bright (laser/pass.ts).
        gl.drawBuffers(SECOND);
        for (const of of ['wave', 'bit'] as const) {
          gl.useProgram(progs[of][0]);
          gl.uniform1f(progs[of][1].M, 1);
        }
        all(eye, true);
      }
      gl.depthMask(true);
      drawBuffers(gl, target.layers, true);
      him.seen = false;
      going.on = false;
      return true;
    },
  };
};
