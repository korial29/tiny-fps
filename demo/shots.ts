// The page scripts/shots/ drives (never shipped): one renderer, one fixed-size canvas, and
// `window.shots` to place a camera and read the picture back. Built from the game's own renderer.
//
// Parameters:
//   cfg={...}   JSON: { map, role, body, color, set, w, h }. `role` puts one runner high over the map
//               (as turntable.html); without it the map is drawn empty. `set` is PlayerState fields.
//
// window.shots:
//   reset(set?, speed?)       the runner back at his place; `speed` m/s makes him run on (0: on the spot)
//   fps(n)                    the fake clock's step, 1/n s (60 by default)
//   render(cam, steps)        `steps` frames of the clock's step on the fake clock, then the picture as a PNG data URL
//   cam is { orbit: { away, fov, deg, eye, at, zoom } } round the runner (as the turntable's views),
//   or { eye: [x, y, z], at: [x, y, z], fov } anywhere in the map; fov in degrees.
// A fake clock (performance.now, Date.now) is advanced 1/60 s a frame by hand: every picture is the
// same from run to run, gaits never reset, and headless Chrome is not rushed by requestAnimationFrame.
import { createRenderer, decor } from '../src/client/render';
import { warmHunter } from '../src/client/soldier/hunter';
import { MAPS } from '../src/shared/maps';
import { build } from '../src/shared/world';
import { spawn, STILL } from '../src/shared/physics';
import { KITS, ROLE } from '../src/shared/kit';
import type { PlayerState } from '../src/shared/types';
import { loadClasses } from '../src/client/classes/kit';
import { loadWeapons } from '../src/client/weapons/kit';

type Vec3 = [number, number, number];
type Cam =
  | {
      orbit: { away: number; fov: number; deg: number; eye?: number; at?: number; zoom?: number };
    }
  | { eye: Vec3; at: Vec3; fov: number };
type Config = {
  map?: string;
  role?: string;
  body?: number;
  color?: string;
  set?: Record<string, number | boolean>;
  w?: number;
  h?: number;
};

await Promise.all([loadClasses(), loadWeapons()]);

const cfg: Config = JSON.parse(new URLSearchParams(location.search).get('cfg') ?? '{}');
let now = 50_000;
performance.now = () => now;
Date.now = () => now;

const ROLES: Record<string, number> = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  astro: ROLE.ASTRONAUT,
  xeno: ROLE.XENO,
  hunter: ROLE.HUNTER,
};
const role = cfg.role === undefined ? undefined : (ROLES[cfg.role] ?? ROLE.MARINE);
const mapKey = cfg.map ?? (role === ROLE.ASTRONAUT ? 'tranquility' : 'highline');
const body = cfg.body ?? 0;
const color = cfg.color ?? '#e23b3b';
const [w, h] = [cfg.w ?? 800, cfg.h ?? 450];
let dt = 1 / 60;

const canvas = document.getElementById('gl') as HTMLCanvasElement;
canvas.width = w;
canvas.height = h;
canvas.style.width = `${w}px`;
canvas.style.height = `${h}px`;
const world = build(MAPS[mapKey]);
const rd = createRenderer(canvas, world, await decor(world.def));
if (role === ROLE.HUNTER) {
  warmHunter();
}

const id = 2;
let me: PlayerState | undefined;
const reset = (set: Record<string, number | boolean> = {}, speed = 0) => {
  if (role === undefined) {
    return;
  }
  // High over the map, as the menu's pictures: the sky behind him and no roof to clip the camera.
  me = {
    ...STILL,
    ...spawn(id, world, 0, 0, KITS[role]),
    id,
    y: 500,
    yaw: 0,
    pitch: 0,
    ...{ vx: 0, vy: 0, vz: -speed, ammo: -1, wield: false, railed: false, blade: false },
    ...(speed ? { ground: true } : {}),
    ...set,
  } as PlayerState;
  rd.wear(new Map([[id, body]]), new Map([[id, { role, body }]]));
};
reset(cfg.set);

const colors = new Map([[id, color]]);
const step = (cam: Cam) => {
  now += 1000 * dt;
  let eye: Vec3;
  let look: number;
  let pitch: number;
  let fov: number;
  if ('orbit' in cam) {
    if (!me) {
      throw new Error('an orbit camera needs a role');
    }
    me.x += me.vx * dt;
    me.z += me.vz * dt;
    const { away, deg, eye: up = 1, at = 1, zoom = 1 } = cam.orbit;
    const a = me.yaw + (deg * Math.PI) / 180;
    eye = [me.x - Math.sin(a) * away, me.y + up, me.z - Math.cos(a) * away];
    look = a + Math.PI;
    // The camera at `eye` metres looks up or down to `at` metres over his feet.
    pitch = Math.atan2(at - up, away);
    fov = cam.orbit.fov / zoom;
  } else {
    eye = cam.eye;
    const [dx, dy, dz] = [cam.at[0] - eye[0], cam.at[1] - eye[1], cam.at[2] - eye[2]];
    look = Math.atan2(-dx, -dz);
    pitch = Math.atan2(dy, Math.hypot(dx, dz));
    fov = cam.fov;
  }
  rd.frame(
    eye,
    look,
    pitch,
    me ? [me] : [],
    colors,
    { fov: fov - 70, roll: 0, lines: 0 } as never,
    [],
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    { width: w, height: h, now },
  );
};

const shots = {
  reset,
  fps: (n: number) => {
    dt = 1 / n;
  },
  render: (cam: Cam, steps = 30) => {
    for (let i = 0; i < steps; i++) {
      step(cam);
    }
    return canvas.toDataURL('image/png');
  },
};
(window as unknown as { shots: typeof shots }).shots = shots;
// The page is ready (the harness waits for this title) once the renderer is built and warm.
document.title = 'READY';
