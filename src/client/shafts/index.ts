// The sun's light seen in the air, cut by the scenery (docs/GRAPHICS.md "Light shafts"): Details' Ultra alone, its own chunk, loaded
// by render/air.ts. Marched through the sun's shadow map, which the frame has already: the beams stand in the world, hold still as the
// camera turns and stay when the sun is off the screen, which a blur of the picture from the sun would not.
import type { World } from '../../shared/world';
import type { AirFrame } from '../render/air';
import { keptProgram } from '../render/program';
import { POST_VERT } from '../render/shader';
import type { Offscreen } from '../render/targets';
import type { Beam, Well } from '../render/scene';
import type { Target } from '../render/types';
import { createBeams } from './beams';
import { COARSE, airOf } from './data';
import { BLUR, LAY, marchOf } from './glsl';

/** What the frame's targets lend the pass: the G-buffer, the picture to add to, and two small targets of its own. */
interface Set {
  gb: WebGLTexture;
  onto: WebGLFramebuffer;
  small: [Target, Target];
}

/** The windows' beams, as the march names them (beams.ts). */
const LIT = ['Ba', 'Bx', 'Bl', 'Bh'];

/** The pass, linked now; undefined for a map with no beam or a GPU with no float target. `sun`: its colour and the way to it. */
export const createShafts = (
  gl: WebGL2RenderingContext,
  world: World,
  sun: World['def']['sun'],
  T: Offscreen,
  wells: readonly Well[] = [],
  beams: readonly Beam[] = [],
) => {
  const air = airOf(world.def);
  if (!air || !gl.getExtension('EXT_color_buffer_float')) {
    return undefined;
  }
  const [lo, hi] = air.box ?? [
    [-1e4, -1e4, -1e4],
    [1e4, 1e4, 1e4],
  ];
  const windows = createBeams(beams);
  /** Whether the air's box is within reach of the eye: past it no ray has any of it. */
  const close = (eye: ArrayLike<number>) => {
    let s = 0;
    for (let a = 0; a < 3; a++) {
      s += Math.max(lo[a] - eye[a], 0, eye[a] - hi[a]) ** 2;
    }
    return s < air.reach ** 2;
  };
  const l = Math.hypot(...sun.dir);
  const epoch = () => T.resets;
  const march = keptProgram(
    gl,
    POST_VERT,
    marchOf(air.between, wells, beams.length > 0),
    ['G', 'D', 'W', 'E', 'O', 'Av', 'Lo', 'Hi', 'Ar', 'Sz', ...(beams.length ? LIT : [])],
    epoch,
    u => {
      gl.uniform1i(u.D, 1);
      gl.uniform3f(u.Lo, lo[0], lo[1], lo[2]);
      gl.uniform3f(u.Hi, hi[0], hi[1], hi[2]);
      gl.uniform3f(u.O, sun.dir[0] / l, sun.dir[1] / l, sun.dir[2] / l);
      gl.uniform2f(u.Ar, air.ring, air.reach);
    },
  );
  const blur = keptProgram(gl, POST_VERT, BLUR, ['S', 'Of'], epoch);
  const lay = keptProgram(gl, POST_VERT, LAY, ['S', 'G', 'X', 'Ar', 'Sz'], epoch, u => {
    gl.uniform1i(u.G, 2);
    gl.uniform3f(u.Ar, air.power, air.most, air.reach);
  });
  [march, blur, lay].forEach(p => p.warm());

  /** The sets of the frame's targets, by their framebuffer: built again and freed with them (Targets.owned). */
  const sets = new WeakMap<WebGLFramebuffer, Set>();
  let frees: (() => void)[] = [];
  const build = (): Set => {
    // The G-buffer and the colour, as the scene's framebuffer has them attached (pixel/pixel.ts build()).
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.msaa);
    const [colour, gb] = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1].map(at =>
      gl.getFramebufferAttachmentParameter(
        gl.FRAMEBUFFER,
        at,
        gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME,
      ),
    ) as [WebGLRenderbuffer, WebGLTexture];
    const made: (() => void)[] = [];
    const framed = (attach: () => void) => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      attach();
      made.push(() => gl.deleteFramebuffer(f));
      return f;
    };
    // Its own framebuffer on the colour: the G-buffer is read while it is written.
    const onto = framed(() =>
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour),
    );
    const n = COARSE * (T.art?.fine ?? 1);
    const [w, h] = T.made.map(v => Math.ceil(v / n));
    const target = (): Target => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      made.push(() => gl.deleteTexture(t));
      const f = framed(() =>
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0),
      );
      return { t, f, w, h };
    };
    const set: Set = { gb, onto, small: [target(), target()] };
    T.owned.push(...made);
    frees = made;
    sets.set(T.msaa, set);
    return set;
  };
  const into = (f: WebGLFramebuffer, w: number, h: number, from: WebGLTexture) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, from);
  };
  /** Whether a well may be seen from the eye. */
  const near = (eye: ArrayLike<number>, { mouth: [x, y, z], top, foot }: Well) =>
    Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z) < air.reach + top - foot;
  const paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  return {
    /** Adds the beams to the scene as drawn, before its bloom. Unit 1 has the shadow maps; leaves another program in use. */
    draw: ({ eye, rays, sunM, share, sunny }: AirFrame) => {
      const lit = windows.pick(eye, rays);
      if (!lit && !(sunny && close(eye)) && !wells.some(w => near(eye, w))) {
        return;
      }
      const {
        gb,
        onto,
        small: [a, b],
      } = sets.get(T.msaa) ?? build();
      const [w, h] = T.made;
      gl.activeTexture(gl.TEXTURE0);
      const m = march();
      gl.uniformMatrix4fv(m.W, false, sunM);
      gl.uniform3f(m.E, eye[0], eye[1], eye[2]);
      gl.uniform3fv(m.Av, rays);
      if (beams.length) {
        gl.uniform4fv(m.Ba, windows.at);
        gl.uniform4fv(m.Bx, windows.axis);
        gl.uniform3fv(m.Bl, windows.low);
        gl.uniform3fv(m.Bh, windows.high);
      }
      gl.uniform2f(m.Sz, a.w, a.h);
      into(a.f, a.w, a.h, gb);
      paint();
      const s = blur();
      gl.uniform1i(s.Of, -2);
      into(b.f, b.w, b.h, a.t);
      paint();
      gl.uniform1i(s.Of, -1);
      into(a.f, a.w, a.h, b.t);
      paint();
      const y = lay();
      gl.uniform3f(y.X, sun.color[0] * share, sun.color[1] * share, sun.color[2] * share);
      gl.uniform2f(y.Sz, w, h);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, gb);
      gl.activeTexture(gl.TEXTURE0);
      into(onto, w, h, a.t);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      paint();
      gl.disable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    },
    /** Frees its targets: those of a set already freed are gone with it. */
    free: () => frees.forEach(free => free()),
  };
};
