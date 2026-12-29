// WebGL2 drawing: one scene program, one buffer. The brushes are built once; the other players are
// boxes rewritten each frame into the tail of the same buffer. The sky is a fullscreen triangle at
// depth 1, the sun a directional light with an orthographic shadow map that follows the eye (layer 0
// of the shadow array), and lights.ts adds spots and points on top (the first MAX_SHADOWS shadowed
// spots get the layers after it). Everything is drawn in the one program, the depth passes with
// colour writes off. The scene goes into an offscreen target, then a second, small program (POST)
// turns it into the picture on the canvas. No DOM beyond the canvas.
import { poolAt, waterAt } from '../shared/water/pools';
import { placePieces } from './render/pieces';
import { createInstanced } from './render/instanced/instanced';
import { clamp } from '../shared/maths/clamp';
import { altitude } from '../shared/ship/pilot';
import type { World } from '../shared/world';
import { STRIDE, basis } from './mesh';
import { JOINT as J } from './rig';
import { MAX_SHADOWS, beams } from './render/lights';
import type { Light } from './render/lights';
import { FLOOR } from './beams/floor';
import { mouths, rooms, vista } from '../shared/station';
import type { Vec3 } from './mesh';
import { GRIN } from './soldier/data/runner';
import { block } from './katana/stop';
import { fend } from './katana/ward/state';
import { seen } from './render/cells';
import type { Marks } from './render/pixel/marks';
import {
  CROWD_CALM,
  FOV_DEG,
  GLOBE_FROM,
  GLOBE_IN,
  MOON_R,
  ORBIT_FADE,
  SHADOW,
  STILL,
} from './render/constants';
import { cover, inView, lit, pack, project, viewProj } from './render/camera';
import { BARE } from './render/scene';
import { createOverheadPass } from './render/cut/pass';
import { sceneryOf } from './render/scenery/decor';
import type { Renderer } from './render/types';
import { backing, lowered, through, warmSteps } from './render/shots';
import { createBuffers, tailOf } from './render/buffers';
import { createFill } from './render/fill';
import { createPrey } from './render/prey/prey';
import { createGround } from './render/ground';
import { gauze, glass, sea, smoke } from './render/blend';
import { createPortrait } from './render/portrait';
import { createWardrobe } from './render/late/wardrobe';
import { createPrograms } from './render/programs';
import { createSession } from './render/state';
import { createGpu } from './render/gpu';
import { createScars, marked } from './render/scars';
import { createOffscreen } from './render/targets';
import { classesReady } from './classes/kit';
import { arms, weaponsReady } from './weapons/kit';

export * from './render/constants';
export * from './render/shader';
export * from './render/camera';
export * from './render/level';
export * from './render/scene';
export * from './render/scenery/decor';
export * from './render/types';
export * from './render/shots';

/** `d` is the map's own scenery (decor()): without it, Tranquility and Landfall draw their brushes only. */
/** What a map without lamps of its own adds to a frame's lights (Decor.lamps). */
const NO_LAMPS: readonly Light[] = [];
/** The map's pieces never glow (placePieces()). */
const UNLIT: [] = [];

/** The pixel mode's chunk (render/pixel/), which Renderer.pixel() loads: fetched ahead, it is in by then. */
export const loadPixel = () => import('./render/pixel/pixel');

/**
 * `warm`: false leaves the builds of warmSteps() to the caller, who runs them in tasks of its own
 * after the first picture (the character screen, hud/lobby.ts).
 */
export const createRenderer = (
  canvas: HTMLCanvasElement,
  world: World,
  d = BARE,
  warm = true,
): Renderer => {
  // Before the builds below: with no WebGL2 they would be seconds for nothing.
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
  if (!gl) {
    throw new Error('WebGL2 is not available');
  }
  // The classes' models are drawn from here on: their chunk must be in (classes/kit.ts loadClasses()).
  if (!classesReady()) {
    throw new Error('createRenderer: the classes are not loaded, await loadClasses() first');
  }
  // So are the weapons' and vehicles' (weapons/kit.ts loadWeapons()).
  if (!weaponsReady()) {
    throw new Error('createRenderer: the weapons are not loaded, await loadWeapons() first');
  }
  const S = createSession();
  // The runners' skins, armour, cuts, hair and the xeno, built now (warmSteps()): a frame of
  // the match would stall on them. Done already when play/entry.ts ran the steps one task each.
  if (warm) {
    warmSteps(undefined, false, world.def).forEach(through);
  }
  /** The canvas's size: Targets.full's (the pixel mode's Ultra), else backing()'s. */
  const backed = (w: number, h: number) => T.full?.(w, h) ?? backing(w, h, devicePixelRatio);
  const size = () => backed(canvas.clientWidth, canvas.clientHeight);
  // What is drawn is the world plus a city, a street and the runner's red; the physics knows only `world`.
  const drawn = sceneryOf(world, d);
  const ground = drawn.v;
  /** Where the frame's vertices start. The frame reads this, not `ground`: a match would keep its 50 MB. */
  const groundN = ground.length / STRIDE;
  const P = createPrograms(gl, world, d, drawn.detail?.material);
  const { uni, use, moving, still } = P;
  const B = createBuffers(gl, ground, tailOf(world.def));
  const G = createGround(gl, d, drawn, P);
  const { heavensN, seaN, smokeN, glassN, grassN, after, panes, paned, grass, map } = G;
  /** What the map draws by instance, at the distances its scenery declares (render/instanced/). */
  const copies =
    drawn.instanced && d.instances
      ? createInstanced(gl, d.instances, drawn.instanced, P, B)
      : undefined;
  const { veilN, veil } = G;
  const T = createOffscreen(gl, world, d);
  const F = createFill(world, d, S, P);
  const { v, pieces, bodyPieces, mapPieces, glowPieces, glowRanges } = F;
  const { sun } = world.def;
  const sunDir = sun.dir.map(v => v / Math.hypot(...sun.dir)) as Vec3;
  /**
   * The caves' sun on a picture (portrait()), from Highline's height: from straight over a head, as theirs is, it laid a
   * shade like a beard on the pilot's jaw (the user, 2026-12-29).
   */
  const lowSun = world.def.caves && lowered(sunDir, 0.64);
  const X = createGpu(gl, world, size, sunDir, P, B, T, copies, d.grain, d.city, d);
  const puffs = arms.createPuffPass(gl, world, sunDir, T);
  const scars = createScars(gl, world, marked(G.opaque, drawn), B, P, T);
  let vp = new Float32Array(16);
  /** The true view, where the pixel mode draws at another (Art.lens): what project() reads. */
  let sight = vp;
  /** The pixel mode's take on each frame while it is on: the foes, the camera (render/pixel/marks.ts). */
  let marks: Marks | undefined;

  /** The crowd's state (Renderer.setCrowd()): excitement, its wave's start and the clock's first frame, s. */
  const stands = { excite: CROWD_CALM, ola: -1e9, t0: undefined as number | undefined };

  const place = (depth = false) =>
    placePieces(gl, uni, pieces, glowPieces, B.main, B.kept, B.none, depth);
  /** The map's pieces, with the program in use: the map's or the shadows'. */
  const placeMap = (depth = false) =>
    placePieces(gl, uni, mapPieces, UNLIT, B.main, B.kept, B.none, depth);
  const hunt = createPrey(gl, world, S, P, F, (from, to) =>
    placePieces(gl, uni, pieces, glowPieces, B.main, B.kept, B.none, true, from, to),
  );

  const setup = () => {
    X.setup();
    puffs.setup();
    P.fresh();
    scars.setup();
  };
  setup();

  const onLost = (e: Event) => {
    e.preventDefault();
    S.lost = true;
  };
  const onRestored = () => {
    setup();
    S.lost = false;
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  /** What the roster's players are drawn in, built at once before the match and a slice a frame in it. */
  const late = createWardrobe(S, world, P);
  /** The last anti-aliasing mode asked for (Renderer.aa()), set once its pass is in. */
  let smoothing = Promise.resolve();
  /** A page's overhead camera's work in each frame (overhead.ts): the sun, the fog, the cut-away. */
  const aim = createOverheadPass(world, P, sunDir);

  const api: Renderer = {
    frame(
      eye,
      yaw,
      pitch,
      others,
      colors,
      fx,
      lights,
      body,
      ctf,
      tracer,
      rovers = [],
      self,
      more,
      view,
    ) {
      // A portrait's frame (S.posing) is not the match's.
      if (!S.posing) {
        late.frame();
      }
      const css = view ?? { width: canvas.clientWidth, height: canvas.clientHeight };
      const [cw, ch] = backed(css.width, css.height);
      // The scene's size: the canvas's, or less in the pixel mode (Targets.low).
      const [w, h] = S.posing && S.poseAt ? S.poseAt : (T.low?.(css.width, css.height) ?? [cw, ch]);
      if (S.lost || !w || !h) {
        return false;
      }
      // A picture is drawn into a corner of the screen as it is (portrait()).
      if (!(S.posing && S.poseAt) && (canvas.width != cw || canvas.height != ch)) {
        canvas.width = cw;
        canvas.height = ch;
      }
      if (T.made[0] != w || T.made[1] != h) {
        T.build(w, h);
      }
      const fov = Math.tan(((FOV_DEG + fx.fov) * Math.PI) / 360);
      // The pixel mode draws at its look snapped to whole art pixels, through a lens widened to its
      // target's margins (Art.lens); project() keeps the true view, the canvas's.
      const [look, tilt, tan] = T.art?.lens?.(yaw, pitch, fx.roll, fov, h) ?? [yaw, pitch, fov];
      vp = viewProj(eye, look, tilt, w / h, fx.roll, tan);
      sight = T.art?.lens ? viewProj(eye, yaw, pitch, css.width / css.height, fx.roll, fov) : vp;
      // The levels of detail switch where a piece spans as many drawn pixels as in the classic picture.
      S.reach = T.art && !S.posing ? Math.min(1, h / ch) : 1;
      // What glows a pixel mode's pixel wide at least (beams/floor.ts): half of one, a metre off.
      FLOOR.k = T.art ? (T.art.trace * tan) / h : 0;
      // How far the eye is under the sea's sheet (the map's water, drawn a LIFT over it), over a hand's breadth.
      // A pool's own (WorldDef.pools) is clearer than the sea.
      const pool = waterAt(world.def, eye[0], eye[2]);
      const under =
        pool === undefined
          ? 0
          : Math.min(Math.max((pool + 0.05 - eye[1]) / 0.1, 0), 1) *
            (1 - (poolAt(world.def, eye[0], eye[2])?.clear ?? 0));
      // The frame's vertices, into the store the last frame left.
      v.length = 0;
      pieces.length = 0;
      mapPieces.length = 0;
      const now = (view?.now ?? performance.now()) / 1000;
      // Radio and menu portraits share the renderer, but have their own animation.
      const dt = S.posing ? 0 : Math.max(0, Math.min(0.1, now - (S.clock ?? now)));
      if (!S.posing) {
        S.clock = now;
      }
      // The frame's vertices, then the level's and the others' to the GPU.
      const [right, up, fwd] = basis(look, tilt, fx.roll);
      F.run(
        eye,
        fwd,
        yaw,
        pitch,
        others,
        colors,
        fx,
        body,
        ctf,
        tracer,
        rovers,
        self,
        more,
        now,
        dt,
        X.prints,
        vp,
      );
      const { crowd, own, beamAt, bodyAt } = F;
      B.upload(v);
      // The headlights of the rovers that are driven, after the lights given.
      // Only the lights that reach into the view: the GPU pays for each on every fragment, and a
      // spot's cone lies inside the sphere of its range as a point's light does.
      lit.length = 0;
      for (const l of lights) {
        if (inView(vp, l.p, l.range)) {
          lit.push(l);
        }
      }
      for (const l of beams(rovers.filter(r => !r.ship))) {
        if (inView(vp, l.p, l.range)) {
          lit.push(l);
        }
      }
      for (const l of d.lamps?.(eye) ?? NO_LAMPS) {
        if (inView(vp, l.p, l.range)) {
          lit.push(l);
        }
      }
      const pk = pack(lit);
      // Then the map's searchlights' maps, of its still scenery alone.
      const maps =
        d.search?.aim(vp, S.posing ? undefined : ctf?.pools, pk.m, pk.maps, MAX_SHADOWS) ?? pk.maps;
      const first = groundN;
      const sunM = aim(eye, yaw);
      // The footprints' map follows the eye; a portrait's eye is elsewhere and leaves it be.
      if (X.prints && !S.posing) {
        X.prints.pass(dt, eye[0], eye[2]);
        gl.bindVertexArray(B.main);
        // A stamped print leaves its own queue bound: the next frame's vertices would go into it,
        // be refused for its size, and the bodies be drawn from the frame before the first step.
        gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
        P.fresh();
      }
      // The crowd's clock, excitement and wave (Decor.crowd), before the shadow maps it moves in
      // too: seconds since the first frame, for float32 to keep the sines smooth all match long.
      if (d.crowd) {
        stands.t0 ??= now;
        uni('uniform4f', 'Cw', now - stands.t0, stands.excite, stands.ola - stands.t0, 0);
      }
      // Layer 0: the sun, once; then one layer per mapped light.
      uni('uniform1f', 'Z', -1);
      // Unit 1 is unbound meanwhile: sampling a map the framebuffer writes is a feedback loop.
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, X.depth);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      use(P.shade);
      const sunny = d.sunlit?.seen(vp, eye) ?? true;
      for (let i = 0; i <= maps; i++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, X.shadows, 0, i);
        const lm = i ? pk.m.subarray(i * 16 - 16, i * 16) : sunM;
        uni('uniformMatrix4fv', 'm', false, lm);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        if (sunny) {
          map(lm, eye, true);
        }
        if (i > pk.maps) {
          continue;
        }
        // The near copies drawn by instance (Landfall's palms), fading out with their near mesh;
        // then from after the undergrowth, which casts nothing: the glass, the smoke, the sea, what moves.
        copies?.draw(lm, eye, true);
        gl.drawArrays(gl.TRIANGLES, after, first - after + beamAt / STRIDE);
        place(true);
        if (mapPieces.length) {
          placeMap(true);
        }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      use(P.land);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, X.shadows);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.msaa);
      gl.viewport(0, 0, w, h);
      uni('uniformMatrix4fv', 'm', false, vp);
      uni('uniformMatrix4fv', 'W', false, sunM);
      if (X.prints) {
        uni('uniform2f', 'Fc', X.prints.cx, X.prints.cz);
      }
      uni('uniform3fv', 'E', eye);
      if (lowSun) {
        uni('uniform3fv', 'O', S.posing ? lowSun : sunDir);
      }
      X.mirror(eye[0], eye[2]);
      uni('uniform1f', 'T', now);
      uni('uniform1f', 'Z', 1);
      hunt.mark(crowd, colors, own, eye);
      // A picture (portrait()) marks no foe: only a match's enemies get their team's outline, and none in
      // the caves (the user, 2026-12-29: no red line on them, for the immersion).
      marks?.(
        uni,
        ...([
          S.posing || world.def.caves ? [] : crowd,
          colors,
          own,
          eye,
          right,
          up,
          S.gilded,
        ] as const),
        ...([fwd, tan, w / h, hunt.line] as const),
      );
      uni('uniform1i', 'Q', pk.n);
      uni('uniform4fv', 'A', pk.a);
      uni('uniform4fv', 'B', pk.b);
      uni('uniform4fv', 'K', pk.k);
      uni('uniformMatrix4fv', 'M', false, pk.m);
      if (d.search) {
        uni('uniform4fv', 'Sl', d.search.sl);
      }
      // Over the edge of space the crater fades into the moon's globe, drawn with the sky.
      const high = S.posing || world.def.seam === undefined ? 0 : eye[1] - world.def.seam;
      // From a little height the globe is the ground past the relief's edge, where that edge fades.
      const low = S.posing || !world.relief ? 0 : clamp((eye[1] - GLOBE_FROM) / GLOBE_IN);
      const globe = low > 0 || high > 0 ? Math.max(altitude(eye[1]), 1) / MOON_R : 0;
      const fade = clamp(high / ORBIT_FADE);
      const edge = high > 0 ? 1 : low;
      uni('uniform4f', 'Ob', globe, fade, edge, 0);
      // The view ray of each pixel from the camera's axes, for the sky and the globe.
      const rays = [right.map(c => c * tan * (w / h)), up.map(c => c * tan), fwd].flat();
      // In the station's rooms space shows only through the hangar's mouths and the command room's window: the sky's pixels
      // elsewhere are behind a wall, and the GPU would still shade them (the globe's craters).
      const { station } = world.def;
      const sky =
        station &&
        station.kind !== 'bunker' &&
        rooms(station).some(([lo, hi]) => eye.every((c, i) => c > lo[i] && c < hi[i]))
          ? cover(vp, [...mouths(station), ...vista(station)], w, h)
          : [0, 0, w, h];
      // The globe at half the frame's size, read by the sky and the crater fading into it on unit 2
      // (the composite of the last frame left it empty): its craters, shaded on every pixel, were
      // two thirds of a frame's GPU looking down from orbit, 38 ms at 320 m.
      if (globe && T.orb && sky && P.globed) {
        gl.activeTexture(gl.TEXTURE2);
        use(P.globed);
        uni('uniform3fv', 'J', rays);
        uni('uniform1f', 'Y', 2);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.orb.f);
        gl.viewport(0, 0, T.orb.w, T.orb.h);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(sky[0] >> 1, sky[1] >> 1, (sky[2] >> 1) + 2, (sky[3] >> 1) + 2);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
        uni('uniform1f', 'Y', 0);
        use(P.land);
        gl.bindTexture(gl.TEXTURE_2D, T.orb.t);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.msaa);
        gl.viewport(0, 0, w, h);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // The undergrowth and the copies by instance first (Landfall's palms): they stand in front
      // of the forest's mass and the hills, so the depth test throws out what they hide before it
      // is shaded (overdraw).
      if (grassN) {
        grass(vp, eye);
      }
      copies?.draw(vp, eye);
      if (heavensN) {
        // The Earth goes with the eye, so it is as far as the stars, and never fades into the globe.
        const sky0 = first - heavensN;
        map(vp, eye, false, S.reach);
        const [x, y, z] = d.heavens ?? [0, 0, 0];
        uni('uniform4fv', 'R', [0, 0, 0, 1, eye[0] - x, eye[1] - y, eye[2] - z, 1]);
        uni('uniform4f', 'Ob', globe, fade, edge, 1);
        gl.drawArrays(gl.TRIANGLES, sky0, heavensN);
        uni('uniform4fv', 'R', STILL);
        uni('uniform4f', 'Ob', globe, fade, edge, 0);
      } else {
        map(vp, eye, false, S.reach);
      }
      // The marks of shots, before what moves: a body or a door in front covers them.
      if (!S.posing) {
        scars.draw(vp, eye);
      }
      // What moves, with the code of its own materials and none of the map's (fragOf()).
      if (bodyAt || pieces.length) {
        // The pixel mode draws the line itself (pixel/edges.ts), in its foes' line's place.
        if (!T.art && !S.posing) {
          hunt.contours(vp, fwd, eye, first, w, h);
        }
        moving();
        if (bodyAt) {
          let start = 0;
          for (const [a, b, gp, fu, au] of glowRanges) {
            gl.drawArrays(gl.TRIANGLES, first + start / STRIDE, (a - start) / STRIDE);
            uni('uniform1f', 'Gp', gp);
            uni('uniform1f', 'Fu', fu);
            uni('uniform1f', 'Au', au);
            gl.drawArrays(gl.TRIANGLES, first + a / STRIDE, (b - a) / STRIDE);
            uni('uniform1f', 'Gp', 0);
            uni('uniform1f', 'Fu', 0);
            uni('uniform1f', 'Au', 0);
            start = b;
          }
          gl.drawArrays(gl.TRIANGLES, first + start / STRIDE, (bodyAt - start) / STRIDE);
        }
        place();
        still();
      }
      if (mapPieces.length) {
        placeMap();
      }
      if (seaN) {
        sea(gl, uni, first, seaN);
      }
      // The sky after the world, at depth 1: shaded only where nothing stands in front of it.
      uni('uniform3fv', 'J', rays);
      uni('uniform1f', 'Y', 1);
      if (sky) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(sky[0], sky[1], sky[2], sky[3]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
      }
      uni('uniform1f', 'Y', 0);
      if (veilN) {
        gauze(
          gl,
          () => use(P.shade),
          () => use(P.land),
          () => veil(vp),
          T.layers,
        );
      }
      if (glassN && seen(panes, vp, paned)) {
        glass(gl, uni, first - seaN - smokeN - glassN, glassN, T.layers);
      }
      if (smokeN) {
        smoke(gl, first - seaN - smokeN, smokeN, T.layers);
      }
      if (
        tracer &&
        !S.posing &&
        puffs.draw(tracer.rockets, vp, eye, [right, up, fwd], S.seeing || !!S.hunterMode)
      ) {
        gl.bindVertexArray(B.main);
        gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
        P.fresh();
      }
      if (v.length > bodyAt || bodyPieces.length) {
        // Last, over a cleared depth: the body never sinks into a wall.
        if (!view?.amid) {
          gl.clear(gl.DEPTH_BUFFER_BIT);
        }
        // The own body keeps the vision's filter but lists no enemy: standing inside an enemy's
        // cylinder, its arms and weapon would glow as his (the user, 2026-11-24).
        if (hunt.n()) {
          uni('uniform1i', 'Vn', 1);
        }
        // Nor, in the pixel mode, the yellow line of a prey it reaches into (pixel/gbuffer.ts).
        if (marks && S.seeing) {
          uni('uniform1i', 'Fn', 0);
        }
        moving();
        // A double damage running: the own arms and weapon in its red, as the others see him.
        uni('uniform1f', 'Fu', +!!view?.fury);
        if (v.length > bodyAt) {
          gl.drawArrays(gl.TRIANGLES, first + bodyAt / STRIDE, (v.length - bodyAt) / STRIDE);
        }
        if (bodyPieces.length) {
          gl.bindVertexArray(B.kept);
          for (const { m, q, t, k, w } of bodyPieces) {
            uni('uniform1f', 'Ak', +(w ?? 0));
            uni('uniform4fv', 'R', [...q, ...t, k]);
            gl.drawArrays(gl.TRIANGLES, m.first, m.count);
          }
          uni('uniform1f', 'Ak', 0);
          uni('uniform4fv', 'R', STILL);
          gl.bindVertexArray(B.main);
        }
        uni('uniform1f', 'Fu', 0);
        still();
        if (hunt.n()) {
          uni('uniform1i', 'Vn', hunt.n() + 1);
        }
      }
      T.resolve(w, h, fx.lines, under);
      P.fresh();
      return true;
    },
    project: (x, y, z) => project(sight, x, y, z),
    steps: id => S.runners.get(id)?.gait.steps,
    muzzle: id => S.runners.get(id)?.tip,
    head: id => S.runners.get(id)?.s?.pos[J.HEAD],
    middle: id => {
      const at = S.runners.get(id)?.s?.pos;
      return (
        at &&
        ([0, 1, 2].map(
          i => (at[J.HEAD][i] + at[J.PELVIS][i] + (at[J.FOOT_L][i] + at[J.FOOT_R][i]) / 2) / 3,
        ) as Vec3)
      );
    },
    wear: (b, l = new Map(), colors, own) => late.wear(b, l, colors, own),
    pin: (id, f, curls, trophy) => {
      const r = S.runners.get(id);
      if (r) {
        [r.pin, r.pinned, r.trophy] = [f, curls, trophy];
      }
    },
    vision: on => (S.seeing = on),
    hunterVision: (mode, targets, cold = []) => {
      S.hunterMode = mode;
      S.hunterTargets = targets;
      S.hunterCold = cold;
    },
    edge: on => (S.keen = on),
    gild: ids => (S.gilded = ids),
    setCrowd: (excite, ola = -1e9) => {
      stands.excite = excite;
      stands.ola = ola;
    },
    parried: (id, late, met) => {
      const r = S.runners.get(id);
      if (r && met) {
        fend(r.ward, met, late);
      } else if (r) {
        // At its block as the ball meets the blade where he is drawn, `late` s behind.
        r.parry = arms.PARRY_IN - late;
      }
    },
    blocked: id => {
      const r = S.runners.get(id);
      if (r) {
        block(r.flow, true);
      }
    },
    cheer: ids =>
      ids.forEach(id => {
        const r = S.runners.get(id);
        if (r) {
          r.grin = GRIN;
        }
      }),
    portrait: (into, p, build, color, look, shot) => portrait(into, p, build, color, look, shot),
    // Its own chunk (render/pixel/), loaded on the first call: the calls land in their order.
    pixel: on => loadPixel().then(m => void (marks = m.pixel(gl, T, P, on))),
    // FXAA's and SMAA's passes in their own chunk (render/aa/), loaded on the first: in call order.
    aa: mode =>
      (smoothing = smoothing
        .then(() =>
          mode === 'fxaa' || mode === 'smaa'
            ? import('./render/aa/aa').then(
                m => m.smoother(gl, T, mode),
                // A chunk that failed to load: the picture as drawn, unsmoothed.
                () => undefined,
              )
            : undefined,
        )
        .then(s => T.antialias(mode, s))),
    marks: scars.set,
    destroy() {
      late.stop();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  const portrait = createPortrait({
    canvas,
    size,
    S,
    T,
    sunDir,
    frame: api.frame,
    posable: late.posable,
  });
  return api;
};
