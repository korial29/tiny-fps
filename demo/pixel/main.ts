// A proof of concept: the marine drawn in the 3D pixel-art style of t3ssel8r, by a pipeline of the
// demo's own (pipeline.ts) over the game's vertex stream; with `split=1` the game's renderer on
// the left, same pose and angle.
//
// Parameters:
//   scale=4          screen pixels per game pixel (third person: he keeps his size on screen)
//   bands=4          cel-shading bands
//   outline=0|1      outlines and crease highlights
//   palette=0|1      quantise to ramps per hue
//   angle=35         degrees round from his front, positive to his left
//   spin=1           a slow turntable (he turns, the camera and the sun stay)
//   anim=idle|run    standing, or running (he moves, the camera follows)
//   split=1          the game's render left, the pixel one right
//   lod=3            the level of detail drawn
//   debug=1|2        the view normals, or the edges (red outline, green creases)
//   fp=1             first person on Highline: his arms and rifle, the map round him
//   turn=1           first person: the shots harness's fpturn mouse script (flicks left, right, up, down)
//   snap=1           first person: the look turned by whole low-res pixels
//   auto=0           no real-time loop: window.pixel drives it (the capture scripts)
import { createRenderer, decor } from '../../src/client/render';
import { MAPS } from '../../src/shared/maps';
import { build } from '../../src/shared/world';
import { loadClasses } from '../../src/client/classes/kit';
import { loadWeapons } from '../../src/client/weapons/kit';
import { ROLE } from '../../src/shared/kit';
import * as D from './data';
import { ID, createModel } from './model';
import { createPipeline } from './pipeline';
import { createThird } from './third';
import { createFirst } from './fp';

await Promise.all([loadClasses(), loadWeapons()]);

const q = new URLSearchParams(location.search);
// A fake clock, as the turntable's: the same pictures from run to run.
const realNow = performance.now.bind(performance);
let now = 50_000;
performance.now = () => now;
Date.now = () => now;

const num = (k: string, d: number) => (q.has(k) ? +q.get(k)! : d);
const scale = num('scale', D.SCALE);
const angle = (num('angle', D.ANGLE) * Math.PI) / 180;
const pitch = (D.PITCH * Math.PI) / 180;
const spinning = q.get('spin') === '1';
const running = q.get('anim') === 'run';
const split = q.get('split') === '1';
const fp = q.get('fp') === '1';
const turning = q.get('turn') === '1';
const hex = D.TEAM;
const color = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const colors = new Map([[ID, hex]]);

const world = build(MAPS.highline);
const scenery = await decor(world.def);
const [vw, vh] = D.VIEW;

const mk = (id: string) => {
  const c = Object.assign(document.createElement('canvas'), { id, width: vw, height: vh });
  c.style.width = `${vw}px`;
  c.style.height = `${vh}px`;
  document.getElementById('out')!.append(c);
  return c;
};
// The game's view first: on the left.
const gameCanvas = split ? mk('game') : undefined;
const pixCanvas = mk('pixel');
const pipe = createPipeline(pixCanvas, {
  scale,
  bands: num('bands', D.BANDS),
  outline: q.get('outline') !== '0',
  palette: q.get('palette') === '1',
  debug: num('debug', 0),
  crease: D.creaseOf(scale),
});
const rd = gameCanvas && createRenderer(gameCanvas, world, scenery);
rd?.wear(new Map([[ID, 0]]), new Map([[ID, { role: ROLE.MARINE, body: 0 }]]));
const frame = rd?.frame as ((...a: unknown[]) => void) | undefined;

const lod = num('lod', D.LOD);
const model = fp ? undefined : createModel(world, color, lod, running ? D.RUN_SPEED : 0, {});
const third = model && createThird(pipe, model, scale);
const snap = q.get('snap') === '1';
const first = fp ? createFirst(pipe, world, scenery, color, vw / vh, snap) : undefined;

let spin = 0;
/** The game's camera in third person: close enough for its close level, fitted to the pixel view's height. */
const AWAY = 3.5;
const FOV = (2 * Math.atan(vh / (D.PPM * D.SCALE) / 2 / AWAY) * 180) / Math.PI;

/** The game's render of the same moment (it animates its own runner, or poses his arms, each step). */
const drawGame = () => {
  if (!frame) {
    return;
  }
  const size = { width: vw, height: vh, now };
  if (first) {
    const { look, pitch: up, hand } = first.state;
    const lens = { fov: D.FP_FOV - 70, roll: 0, lines: 0, hand };
    frame(first.eye, look, up, [], colors, lens, [], first.body, ...Array(5), size);
    return;
  }
  const { p } = model!;
  const yaw = angle - spin;
  const eye = [
    p.x - Math.sin(yaw) * Math.cos(pitch) * AWAY,
    p.y + D.LOOK_AT + Math.sin(pitch) * AWAY,
    p.z - Math.cos(yaw) * Math.cos(pitch) * AWAY,
  ];
  const lens = { fov: FOV - 70, roll: 0, lines: 0 };
  frame(eye, yaw + Math.PI, -pitch, [p], colors, lens, [], ...Array(6), size);
};

/**
 * The fixed mouse script of the shots harness's fpturn camera (demo/shots.ts TURNS): [from, to,
 * yaw rad/s, pitch rad/s], seconds from the start.
 */
const TURNS = [
  [1.3, 1.65, 2.5, 0],
  [2.1, 2.45, -2.5, 0],
  [2.9, 3.15, 0, 1.2],
  [3.6, 3.85, 0, -1.2],
];
let [since, turnedYaw, turnedPitch] = [0, 0, 0];

/** Advances `seconds` in steps of 1/60 s: the clock, the animation, the turntable or the turns. */
const advance = (seconds: number) => {
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    now += 1000 * dt;
    if (first) {
      since += dt;
      for (const [a, b, yr, pr] of turning ? TURNS : []) {
        const on = Math.max(0, Math.min(since, b) - Math.max(since - dt, a));
        turnedYaw += yr * on;
        turnedPitch += pr * on;
      }
      first.step(dt, D.FP_YAW + turnedYaw, D.FP_PITCH + turnedPitch);
    } else {
      model!.step(dt);
    }
    if (spinning) {
      spin += (D.SPIN * Math.PI * dt) / 180;
    }
    drawGame();
  }
  if (first) {
    first.draw();
  } else {
    third!(spin, angle, pitch);
  }
};

/** Both views side by side in one PNG. */
const grab = () => {
  const c = Object.assign(document.createElement('canvas'), {
    width: vw * (split ? 2 : 1),
    height: vh,
  });
  const g = c.getContext('2d')!;
  if (gameCanvas) {
    g.drawImage(gameCanvas, 0, 0);
  }
  g.drawImage(pixCanvas, split ? vw : 0, 0);
  return c.toDataURL('image/png');
};

/** For the capture scripts: advance, draw and grab in one call. */
const shot = (seconds: number, turn?: number) => {
  if (turn !== undefined && !fp) {
    spin = turn;
  }
  advance(seconds);
  return grab();
};
Object.assign(window, { pixel: { advance, grab, shot, low: [pipe.W, pipe.H] } });

// Third person starts half a second in (his pose settled); first person at the turn script's start.
if (!fp) {
  advance(0.5);
}
if (q.get('auto') !== '0') {
  let last = realNow();
  const tick = () => {
    const t = realNow();
    advance(Math.min((t - last) / 1000, 0.05));
    last = t;
    requestAnimationFrame(tick);
  };
  tick();
}
document.title = 'READY';
