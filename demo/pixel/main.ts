// A proof of concept: the marine drawn in the 3D pixel-art style of t3ssel8r, by a pipeline of the
// demo's own (pipeline.ts) over the game's vertex stream; with `split=1` the game's renderer on
// the left, same pose and angle.
//
// Parameters:
//   scale=2          screen pixels per game pixel (third person: he keeps his size on screen)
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
//   mode=game|pixel  which one shows first (keys: P swaps them, [ and ] step the scale 2 to 4)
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

const out = document.getElementById('out')!;
out.style.position = 'relative';
const mk = (id: string) => {
  const c = Object.assign(document.createElement('canvas'), { id, width: vw, height: vh });
  c.style.width = `${vw}px`;
  c.style.height = `${vh}px`;
  out.append(c);
  return c;
};
// The game's view first: on the left with `split=1`; else one of the two shows (`P` swaps them).
const gameCanvas = mk('game');
const pixCanvas = mk('pixel');
let mode = q.get('mode') === 'game' ? 'game' : 'pixel';
let scale = num('scale', D.DEFAULT_SCALE);
const label = Object.assign(document.createElement('div'), { id: 'mode' });
label.style.cssText =
  'position:absolute;left:6px;top:6px;padding:2px 6px;background:#000a;color:#fff;font:12px/1.4 ui-monospace,monospace';
out.append(label);

let rd: ReturnType<typeof createRenderer> | undefined;
/** The game's renderer, made the first time it shows (it takes a while to warm up). */
const game = () => {
  if (!rd) {
    rd = createRenderer(gameCanvas, world, scenery);
    rd.wear(new Map([[ID, 0]]), new Map([[ID, { role: ROLE.MARINE, body: 0 }]]));
  }
  return rd.frame as (...a: unknown[]) => void;
};

const lod = num('lod', D.LOD);
const model = fp ? undefined : createModel(world, color, lod, running ? D.RUN_SPEED : 0, {});
const snap = q.get('snap') === '1';
const first = fp ? createFirst(world, scenery, color, vw / vh) : undefined;
/** The pixel view at each scale, made the first time that scale shows. */
const pixels = new Map<number, { draw: () => void; low: number[] }>();
const pixel = () => {
  let v = pixels.get(scale);
  if (!v) {
    const pipe = createPipeline(pixCanvas, {
      scale,
      bands: num('bands', D.BANDS),
      outline: q.get('outline') !== '0',
      palette: q.get('palette') === '1',
      debug: num('debug', 0),
      crease: D.creaseOf(scale),
    });
    const third = model && createThird(pipe, model, scale);
    const draw = first ? first.view(pipe, snap) : () => third!(spin, angle, pitch);
    pixels.set(scale, (v = { draw, low: [pipe.W, pipe.H] }));
  }
  return v;
};
const shows = (which: string) => split || mode === which;
const show = () => {
  gameCanvas.style.display = shows('game') ? '' : 'none';
  pixCanvas.style.display = shows('pixel') ? '' : 'none';
  label.textContent = split
    ? `game | pixel x${scale}`
    : mode === 'game'
      ? 'game'
      : `pixel x${scale}`;
};

let spin = 0;
/** The game's camera in third person: close enough for its close level, fitted to the pixel view's height. */
const AWAY = 3.5;
const FOV = (2 * Math.atan(vh / (D.PPM * D.SCALE) / 2 / AWAY) * 180) / Math.PI;

/** The game's render of the same moment (it animates its own runner, or poses his arms, each step). */
const drawGame = () => {
  if (!shows('game')) {
    return;
  }
  const frame = game();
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
 * The fixed mouse script of the shots harness's fpturn camera (demo/shots/state.ts TURNS): [from, to,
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
  if (shows('pixel')) {
    pixel().draw();
  }
};

// `P` swaps the game's render and the pixel one; `[` and `]` step the pixel's scale (2 to 4).
const SCALES = [2, 3, 4];
addEventListener('keydown', e => {
  const at = SCALES.indexOf(scale);
  if (e.code === 'KeyP' && !split) {
    mode = mode === 'game' ? 'pixel' : 'game';
  } else if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
    const to = (at < 0 ? 2 : at) + (e.code === 'BracketLeft' ? -1 : 1);
    scale = SCALES[Math.min(Math.max(to, 0), SCALES.length - 1)];
  } else {
    return;
  }
  show();
  // Redrawn at once, the clock still.
  advance(0);
});

/** Both views side by side in one PNG. */
const grab = () => {
  const c = Object.assign(document.createElement('canvas'), {
    width: vw * (split ? 2 : 1),
    height: vh,
  });
  const g = c.getContext('2d')!;
  if (shows('game')) {
    g.drawImage(gameCanvas, 0, 0);
  }
  if (shows('pixel')) {
    g.drawImage(pixCanvas, split ? vw : 0, 0);
  }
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
Object.assign(window, {
  pixel: { advance, grab, shot, low: () => pixel().low, state: () => ({ mode, scale }) },
});
show();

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
