// The sidebar's radar (the user, 2026-12-21, after Dune 2000): the map from above, north (-z) up,
// its floors shaded by their height, with the control points, the fighters our side sees, the drops
// and what the camera shows. A click on it moves the camera, a right click orders the selected
// squads there (control.ts). The terrain is painted once; the rest at each draw.
import { TEAM_COLOR } from '../../src/shared/constants/core';
import { floorAt } from '../../src/shared/physics';
import type { World } from '../../src/shared/world';
import type { Box, Rts } from './camera';
import type { Side } from './link/types';
import type { View } from './marks';
import { radarVehicle } from './vehicles/radar';
import { spotOf } from './vehicles/spot';
import { rayOf } from './pick';

/** The radar's size, CSS pixels, and its canvas pixels to one of them. */
export const [RADAR_W, RADAR_H] = [276, 292];
const SCALE = 2;
/** Metres under and over the fights' level that the shades span. */
const [UNDER, OVER] = [14, 14];
/** Metres past which the view's outline is cut (its far corners may look over the horizon). */
const FAR = 160;
const [NEUTRAL, OUTLINE, CAMERA] = ['#e8e4da', '#0b0d12', '#fff'];
/** The void's and the sea's, 0 to 255 a channel. */
const [VOID, SEA] = [
  [11, 13, 18],
  [23, 52, 73],
];

/** How `box` lies in the radar: metres to radar pixels, and its corner. */
export interface Fit {
  k: number;
  x: number;
  z: number;
}

/** `box` whole in the radar, in its middle, its shape kept. */
export const fitOf = (box: Box): Fit => {
  const k = Math.min(RADAR_W / (box.x1 - box.x0), RADAR_H / (box.z1 - box.z0));
  return {
    k,
    x: (box.x0 + box.x1) / 2 - RADAR_W / 2 / k,
    z: (box.z0 + box.z1) / 2 - RADAR_H / 2 / k,
  };
};

/** A world spot on the radar, and back. */
export const toRadar = (f: Fit, x: number, z: number): [number, number] => [
  (x - f.x) * f.k,
  (z - f.z) * f.k,
];
export const fromRadar = (f: Fit, u: number, v: number): [x: number, z: number] => [
  f.x + u / f.k,
  f.z + v / f.k,
];

/** A floor's shade at `y` metres over the fights' level, 0 to 255 a channel. */
const shade = (y: number): readonly number[] => {
  const t = Math.max(0, Math.min(1, (y + UNDER) / (UNDER + OVER)));
  return [32 + 128 * t, 36 + 122 * t, 46 + 100 * t];
};

/** The map from above, a pixel a CSS pixel: the floor under each, its sea and its void. */
const terrain = (world: World, f: Fit, level: number): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [RADAR_W, RADAR_H];
  const pen = c.getContext('2d')!;
  const img = pen.createImageData(RADAR_W, RADAR_H);
  const { floor, water } = world.def;
  for (let v = 0; v < RADAR_H; v++) {
    for (let u = 0; u < RADAR_W; u++) {
      const [x, z] = fromRadar(f, u + 0.5, v + 0.5);
      const y = floorAt(world, x, z, level + OVER);
      const wet = water !== undefined && !(y > water);
      const colour = wet ? SEA : y > floor ? shade(y - level) : VOID;
      img.data.set([...colour, 255], (v * RADAR_W + u) * 4);
    }
  }
  pen.putImageData(img, 0, 0);
  return c;
};

export const createRadar = (o: {
  canvas: HTMLCanvasElement;
  world: World;
  box: Box;
  cam: Rts;
  side: Side;
  view: () => View | undefined;
  selected: () => readonly { ids: readonly number[] }[];
  /** The selected vehicles. */
  motor: () => readonly { slot: number }[];
  /** CSS pixels of the window's right side the sidebar covers. */
  covered: number;
}) => {
  const { canvas, side } = o;
  const fit = fitOf(o.box);
  const level = o.cam.y;
  [canvas.width, canvas.height] = [RADAR_W * SCALE, RADAR_H * SCALE];
  const pen = canvas.getContext('2d');
  let ground: HTMLCanvasElement | undefined;

  const dot = (x: number, z: number, r: number, fill: string, edge = OUTLINE) => {
    const [u, v] = toRadar(fit, x, z);
    pen!.fillStyle = edge;
    pen!.fillRect(u - r - 1, v - r - 1, 2 * r + 2, 2 * r + 2);
    pen!.fillStyle = fill;
    pen!.fillRect(u - r, v - r, 2 * r, 2 * r);
  };

  /** What the camera shows of the fights' level, the sidebar's share left out. */
  const camera = (view: View) => {
    const aspect = innerWidth / innerHeight;
    const right = 1 - o.covered / innerWidth;
    pen!.strokeStyle = CAMERA;
    pen!.lineWidth = 1;
    pen!.beginPath();
    for (const [sx, sy] of [
      [0, 0],
      [right, 0],
      [right, 1],
      [0, 1],
    ]) {
      const [e, d] = rayOf(view, sx, sy, aspect);
      const s = d[1] < 0 ? Math.min(FAR, (level - e[1]) / d[1]) : FAR;
      pen!.lineTo(...toRadar(fit, e[0] + d[0] * s, e[2] + d[2] * s));
    }
    pen!.closePath();
    pen!.stroke();
  };

  // Painted in idle time, under the requisition, not when the match starts.
  const paint = () => (ground ??= terrain(o.world, fit, level));
  if (pen) {
    (globalThis.requestIdleCallback ?? setTimeout)(paint);
  }

  return {
    draw() {
      const view = o.view();
      if (!pen || !view) {
        return;
      }
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.scale(SCALE, SCALE);
      pen.imageSmoothingEnabled = false;
      pen.drawImage(paint(), 0, 0);
      pen.font = 'bold 9px monospace';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      side.points().forEach((p, k) => {
        dot(p.at[0], p.at[2], 6, p.owner >= 0 ? TEAM_COLOR[p.owner] : NEUTRAL);
        const [u, v] = toRadar(fit, p.at[0], p.at[2]);
        pen.fillStyle = p.owner >= 0 ? '#fff' : OUTLINE;
        pen.fillText('ABC'[k], u, v + 0.5);
      });
      const chosen = new Set(o.selected().flatMap(s => s.ids));
      for (const sq of side.squads()) {
        for (const id of sq.ids) {
          const p = side.sees(side.team(), id) ? side.alive(id) : undefined;
          if (p) {
            dot(p.x, p.z, 1.5, TEAM_COLOR[sq.team], chosen.has(id) ? CAMERA : OUTLINE);
          }
        }
      }
      const driven = new Set(o.motor().map(v => v.slot));
      // Ours, and the enemy's only while the frame carries them (the fog).
      for (const v of side.vehicles().filter(v => v.state === 'up')) {
        const [x, , z] = spotOf(v, side.alive);
        const edge = v.team === side.team() && driven.has(v.slot) ? CAMERA : OUTLINE;
        radarVehicle(pen, v.kind, toRadar(fit, x, z), TEAM_COLOR[v.team], edge);
      }
      // The drops on their way, blinking where they land: the enemy's under a radar of ours only.
      if (performance.now() % 600 < 350) {
        for (const d of side.drops()) {
          if (d.team === side.team() || side.onRadar(side.team(), d.at)) {
            dot(d.at[0], d.at[2], 3, '#f2c94c', TEAM_COLOR[d.team]);
          }
        }
      }
      camera(view);
    },
  };
};
