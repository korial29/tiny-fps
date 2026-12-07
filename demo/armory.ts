// A design sheet for weapons alone (the ninja's, the user, 2026-11-30): one row per weapon, each
// seen from several angles through the game's own renderer, lit as in a match, with the vertices
// each level of detail writes.
//
// Parameters:
//   arms=shuriken,bomb,smoke,sickle,weight,yumi,arrow   the rows
//   lod=2                                    the level of detail (0 far, 1 near, 2 in hand)
//   views=0,60,120,200,290                   degrees round the weapon, from its right side
//   pitch=20                                 degrees the camera looks down on it
//   size=240                                 each picture's height in CSS pixels (4:3)
//   draw=0.8                                 the yumi's draw
import { createRenderer, decor } from '../src/client/render';
import { STRIDE, basis, place } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';
import type { Lod } from '../src/client/shape/cache';
import { MAPS } from '../src/shared/maps';
import { build } from '../src/shared/world';
import { loadClasses } from '../src/client/classes/kit';
import { loadWeapons } from '../src/client/weapons/kit';
import { kit } from '../src/client/classes/kit';

// The classes' models and the weapons' code come in their own chunks: the renderer draws them.
await Promise.all([loadClasses(), loadWeapons()]);

const q = new URLSearchParams(location.search);
let now = 50_000;
performance.now = () => now;
Date.now = () => now;

const lod = +(q.get('lod') ?? 2) as Lod;
const draw = +(q.get('draw') ?? 0.8);
const ARMS: Record<string, { v: () => number[]; size: number }> = {
  shuriken: { v: () => kit.ninja.shuriken(lod), size: 0.15 },
  bomb: { v: () => kit.ninja.bomb(lod), size: 0.12 },
  sickle: { v: () => kit.ninja.sickle(lod), size: 0.48 },
  yumi: { v: () => kit.ninja.yumi(lod, draw, true), size: 1.5 },
  arrow: { v: () => kit.ninja.arrow(lod), size: 0.9 },
  weight: { v: () => kit.ninja.weight(lod), size: 0.1 },
  smoke: { v: () => kit.ninja.smokeBomb(lod), size: 0.11 },
};
const rows = (q.get('arms') ?? 'shuriken,bomb,smoke,sickle,yumi').split(',').filter(k => ARMS[k]);
const views = (q.get('views') ?? '0,60,120,200,290').split(',').map(Number);
const down = (+(q.get('pitch') ?? 20) * Math.PI) / 180;
const size = +(q.get('size') ?? 240);

const canvas = document.getElementById('gl') as HTMLCanvasElement;
const [w, h] = [Math.round((size * 4) / 3) * 2, size * 2];
canvas.width = w;
canvas.height = h;
const world = build(MAPS.highline);
const rd = createRenderer(canvas, world, await decor(world.def));
// High over the map: the sky behind it.
const at: Vec3 = [0, 500, 0];

/** The middle of the weapon's vertices, to turn round. */
const middle = (v: number[]): Vec3 => {
  const [lo, hi] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[i + k]);
      hi[k] = Math.max(hi[k], v[i + k]);
    }
  }
  return [0, 1, 2].map(k => (lo[k] + hi[k]) / 2) as Vec3;
};

const shoot = (v: number[], span: number, deg: number) => {
  const c = middle(v);
  const a = (deg * Math.PI) / 180 - Math.PI / 2;
  const away = span * 1.6;
  const eye: Vec3 = [
    at[0] - Math.sin(a) * Math.cos(down) * away,
    at[1] + Math.sin(down) * away,
    at[2] - Math.cos(a) * Math.cos(down) * away,
  ];
  const lens = { fov: 40 - 70, roll: 0, lines: 0 };
  for (let i = 0; i < 3; i++) {
    now += 16;
    rd.frame(
      eye,
      a + Math.PI,
      -down,
      [],
      new Map(),
      lens as never,
      [],
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      out => place(out, v, at, basis(0, 0), [-c[0], -c[1], c[2]], 1),
      { width: w, height: h, now },
    );
  }
  const shot = Object.assign(document.createElement('canvas'), { width: w, height: h });
  shot.className = 'shot';
  shot.style.width = `${w / 2}px`;
  shot.style.height = `${h / 2}px`;
  shot.getContext('2d')!.drawImage(canvas, 0, 0);
  return shot;
};

const out = document.getElementById('out')!;
for (const key of rows) {
  const { v, size: span } = ARMS[key];
  const verts = v();
  const row = document.createElement('div');
  row.className = 'row';
  const tag = document.createElement('div');
  tag.className = 'tag';
  tag.textContent = `${key}\nlod ${lod}\n${(verts.length / STRIDE).toLocaleString('en')} vertices`;
  row.append(tag);
  for (const deg of views) {
    const fig = document.createElement('figure');
    const cap = document.createElement('figcaption');
    cap.textContent = `${deg}°`;
    fig.append(shoot(verts, span, deg), cap);
    row.append(fig);
  }
  out.append(row);
}
document.title = 'DONE';
