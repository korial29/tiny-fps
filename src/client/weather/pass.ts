// The storm as the renderer drives it (Decor.weather, render/weather.ts): the strikes' light (light.ts), the map of the
// roofs, drawn once from over the landing, and the sunbeam, the rain and its splashes, blended over the finished scene.
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { createSplashes } from '../assault/approach/pass';
import { WATER_RGB } from '../assault/approach/data';
import { drawBuffers } from '../render/attachments';
import { linkProgram } from '../render/program';
import type { Decor } from '../render/scene';
import { BEAM_FRAG, BEAM_VERT } from './beam';
import { BEAM, DROPS, DROP_RGB, RAIN, ROOFS, SPLASH } from './data';
import { createLight, lit } from './light';
import { RAIN_FRAG, RAIN_VERT, SPLASH_FRAG, SPLASH_VERT } from './rain';
import { strikeAt } from './strikes';
import type { RainBudget, WeatherMaker } from './types';

/** The roofs' map's texture unit, for good (the scene's go up to 10, render/gpu.ts, rocket/pass.ts). */
const UNIT = 11;

/** The view straight down on the landing: x and z across, the height in the depth, as rf() reads it back (glsl.ts). */
export const overView = () => {
  const { at, side, low, high } = ROOFS;
  const k = 2 / side;
  const d = -2 / (high - low);
  // prettier-ignore
  return new Float32Array([k, 0, 0, 0, 0, 0, d, 0, 0, k, 0, 0, -at[0] * k, -at[1] * k, 1 - low * d, 1]);
};

/** The pass of a map whose colours are `air`'s. */
export const weatherOf =
  (def: WorldDef, air: NonNullable<Decor['air']>): WeatherMaker =>
  (gl, uni, target) => {
    const light = createLight({ ...def, ...air }, uni);
    const lc = air.sky[1].map((v, i) => v * DROP_RGB[i]);
    /** The shells' bursts in the sea round the first barges, and the light on their water. */
    const splashes = createSplashes(gl, def);
    const wet = air.sky[1].map((v, i) => v * WATER_RGB[i]);
    const water = [...wet];
    let budget: RainBudget | undefined;
    /** Whether the shader has yet to hear of the budget (Rd). */
    let told = false;
    let drops: ReturnType<typeof linkProgram>;
    let splash: ReturnType<typeof linkProgram>;
    let beam: ReturnType<typeof linkProgram>;
    let vao: WebGLVertexArrayObject;
    /** The splashes, then the drops, as much of them as `budget` has. */
    const fall = (budget: RainBudget, vp: Float32Array, eye: Vec3, px: number, now: number) => {
      const k = 1 + 0.9 * lit(strikeAt(now), now);
      const [s, su] = splash;
      gl.useProgram(s);
      gl.uniformMatrix4fv(su.m, false, vp);
      gl.uniform3f(su.E, eye[0], eye[1], eye[2]);
      gl.uniform1f(su.T, now);
      gl.uniform1f(su.Px, px);
      gl.uniform3f(su.Lc, lc[0] * k, lc[1] * k, lc[2] * k);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.round(SPLASH.n * budget.splashes));
      const [d, u] = drops;
      gl.useProgram(d);
      gl.uniformMatrix4fv(u.m, false, vp);
      gl.uniform3f(u.E, eye[0], eye[1], eye[2]);
      gl.uniform1f(u.Px, px);
      gl.uniform3f(u.Lc, lc[0] * k, lc[1] * k, lc[2] * k);
      for (const { side, high, long, wide, alpha, n } of DROPS) {
        // In doubles, within a box: the clock is hours long, a float32 of the way fallen would jitter.
        gl.uniform3f(
          u.Of,
          (RAIN[0] * now) % side,
          high + ((RAIN[1] * now) % high),
          (RAIN[2] * now) % side,
        );
        gl.uniform4f(u.Bx, side, high, long, wide);
        gl.uniform1f(u.Al, alpha);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.round(n * budget.drops));
      }
    };
    return {
      setup(map) {
        const seen = overView();
        gl.activeTexture(gl.TEXTURE0 + UNIT);
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        const n = ROOFS.texels;
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.activeTexture(gl.TEXTURE0);
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
        gl.drawBuffers([gl.NONE]);
        gl.viewport(0, 0, n, n);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        map(seen);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(f);
        drops = linkProgram(gl, RAIN_VERT, RAIN_FRAG, [
          ...['m', 'E', 'Of', 'Bx', 'Px', 'Al', 'Hm', 'Lc'],
        ]);
        gl.uniform1i(drops[1].Hm, UNIT);
        splash = linkProgram(gl, SPLASH_VERT, SPLASH_FRAG, ['m', 'E', 'T', 'Px', 'Hm', 'Lc']);
        gl.uniform1i(splash[1].Hm, UNIT);
        beam = linkProgram(gl, BEAM_VERT, BEAM_FRAG, ['m', 'E', 'T']);
        splashes.setup(UNIT);
        vao = gl.createVertexArray();
        light.reset();
        told = false;
      },
      rain: b => {
        budget = b;
        told = false;
      },
      light(now, still, yaw) {
        if (!told) {
          uni('uniform1i', 'Hm', UNIT);
          uni('uniform1f', 'Rd', budget ? 1 : 0);
          told = true;
        }
        light.set(now, still, yaw);
      },
      draw(vp, eye, px, now, sea = {}) {
        drawBuffers(gl, target.layers, false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.bindVertexArray(vao);
        const [b, bu] = beam;
        gl.useProgram(b);
        gl.uniformMatrix4fv(bu.m, false, vp);
        gl.uniform3f(bu.E, eye[0], eye[1], eye[2]);
        gl.uniform1f(bu.T, now);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, BEAM.rays.length);
        const k = 1 + 0.9 * lit(strikeAt(now), now);
        wet.forEach((v, i) => (water[i] = v * k));
        splashes.draw(sea, vp, eye, px, now, water);
        if (budget) {
          fall(budget, vp, eye, px, now);
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        drawBuffers(gl, target.layers, true);
      },
    };
  };
