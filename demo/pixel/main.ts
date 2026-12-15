// A proof of concept: the marine drawn in the 3D pixel-art style of t3ssel8r, by a pipeline of the
// demo's own (pipeline.ts) over the game's vertex stream; with `split=1` the game's renderer on
// the left, same pose and angle.
//
// Parameters:
//   scale=4          screen pixels per game pixel
//   bands=4          cel-shading bands
//   outline=0|1      outlines and crease highlights
//   palette=0|1      quantise to ramps per hue
//   angle=35         degrees round from his front, positive to his left
//   spin=1           a slow turntable (he turns, the camera and the sun stay)
//   anim=idle|run    standing, or running (he moves, the camera follows)
//   split=1          the game's render left, the pixel one right
//   lod=3            the level of detail drawn
//   debug=1|2        the view normals, or the edges (red outline, green creases)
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

await Promise.all([loadClasses(), loadWeapons()]);

const q = new URLSearchParams(location.search);
// A fake clock, as the turntable's: the same pictures from run to run.
const realNow = performance.now.bind(performance);
let now = 50_000;
performance.now = () => now;
Date.now = () => now;

const num = (k: string, d: number) => (q.has(k) ? +q.get(k)! : d);
const scale = num('scale', D.SCALE);
const bands = num('bands', D.BANDS);
const outline = q.get('outline') !== '0';
const palette = q.get('palette') === '1';
const angle = (num('angle', D.ANGLE) * Math.PI) / 180;
const pitch = (D.PITCH * Math.PI) / 180;
const spinning = q.get('spin') === '1';
const running = q.get('anim') === 'run';
const split = q.get('split') === '1';
const lod = num('lod', D.LOD);
const hex = D.TEAM;
const color = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

const world = build(MAPS.highline);
const model = createModel(world, color, lod, running ? D.RUN_SPEED : 0, {});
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
  bands,
  outline,
  palette,
  ppm: D.PPM,
  debug: num('debug', 0),
});
const rd = gameCanvas && createRenderer(gameCanvas, world, await decor(world.def));
rd?.wear(new Map([[ID, 0]]), new Map([[ID, { role: ROLE.MARINE, body: 0 }]]));

let spin = 0;
/** The game's camera: close enough for its close level, its field of view fitted to the pixel view's height. */
const AWAY = 3.5;
const FOV = (2 * Math.atan(vh / D.PPM / scale / 2 / AWAY) * 180) / Math.PI;

const draw = () => {
  const { p } = model;
  const feet: [number, number, number] = [p.x, p.y, p.z];
  const target: [number, number, number] = [p.x, p.y + D.LOOK_AT, p.z];
  const { a, n } = model.verts();
  pipe.upload(a, n);
  pipe.render(feet, target, spin, angle, pitch);
  if (rd) {
    const yaw = angle - spin;
    const eye: [number, number, number] = [
      target[0] - Math.sin(yaw) * Math.cos(pitch) * AWAY,
      target[1] + Math.sin(pitch) * AWAY,
      target[2] - Math.cos(yaw) * Math.cos(pitch) * AWAY,
    ];
    const lens = { fov: FOV - 70, roll: 0, lines: 0 };
    const f = rd.frame as (...a: unknown[]) => void;
    f(eye, yaw + Math.PI, -pitch, [p], new Map([[ID, hex]]), lens, [], ...Array(6), {
      width: vw,
      height: vh,
      now,
    });
  }
};

/** Advances `seconds` in steps of 1/60 s: the clock, his animation and the turntable. */
const advance = (seconds: number) => {
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    now += 1000 * dt;
    model.step(dt);
    if (spinning) {
      spin += (D.SPIN * Math.PI * dt) / 180;
    }
    // The game renderer animates its own runner from the same clock.
    if (i < Math.round(seconds / dt) - 1) {
      draw();
    }
  }
  draw();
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
  if (turn !== undefined) {
    spin = turn;
  }
  advance(seconds);
  return grab();
};
Object.assign(window, { pixel: { advance, grab, shot, low: [pipe.W, pipe.H] } });

advance(0.5);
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
