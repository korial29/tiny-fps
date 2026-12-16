// Draws the map: a still picture built once a show (the world, the paths already walked), then
// each frame the few things that move: glints, stars, windows, lava, the nodes, the walking dots
// and the hero.
import type { Campaign } from '../../../src/client/campaign/state';
import { BLINK_RATE, FLAG_RISE, H, LEGS, NODES, PAL, STEP_RATE, W } from './data';
import { dotsOf, nodeStates, walkAt } from './logic';
import type { Dot, NodeState } from './logic';
import { hash, imageOf } from './pixels';
import { heroOf, heroRows, PLATE } from './sprites';
import { inSpace } from './terrain';
import { world } from './world';

export interface Scene {
  role: number;
  /** The node the hero stands on, or walks to. */
  stage: number;
  states: NodeState[];
  /** The leg the hero walks, from the stage just won. */
  walk?: number;
  /** The walking leg's dots. */
  dots: Dot[];
  /** The world and every path walked before this show. */
  still: HTMLCanvasElement;
}

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/** A dot of the path: light, in a dark rounded halo so it reads over any ground. */
const dot = (g: CanvasRenderingContext2D, d: Dot) => {
  g.fillStyle = PAL.halo;
  g.fillRect(d.x - 2, d.y - 1, 4, 2);
  g.fillRect(d.x - 1, d.y - 2, 2, 4);
  g.fillStyle = PAL.shadow;
  g.fillRect(d.x - 1, d.y + 2, 3, 1);
  g.fillRect(d.x + 2, d.y - 1, 1, 3);
  g.fillStyle = PAL.dot;
  g.fillRect(d.x - 1, d.y - 1, 2, 2);
};

/** The scene for a campaign; `walk` is the leg to walk now, after a win. */
export const sceneOf = (c: Campaign, walk?: number): Scene => {
  const still = canvasOf(W, H);
  const g = still.getContext('2d')!;
  g.putImageData(imageOf(world().base), 0, 0);
  // The legs walked before: up to the current stage, less the one walked now.
  const walked = walk ?? c.stage;
  for (let i = 0; i < walked && i < LEGS.length; i++) {
    dotsOf(LEGS[i]).forEach(d => dot(g, d));
  }
  return {
    role: c.role,
    stage: c.stage,
    states: nodeStates(c),
    walk,
    dots: walk === undefined ? [] : dotsOf(LEGS[walk]),
    still,
  };
};

const sprites = new Map<string, HTMLCanvasElement>();

/**
 * A hero's frame as a canvas, made once: 18 x 18, the sprite in the middle with a faint light
 * rim round it, so a dark hero still stands out on dark streets.
 */
const heroCanvas = (
  role: number,
  moon: boolean,
  step: number,
  flip: boolean,
): HTMLCanvasElement => {
  const key = `${role}${moon}${step}${flip}`;
  let c = sprites.get(key);
  if (!c) {
    const s = heroOf(role, moon);
    const rows = heroRows(s, step);
    c = canvasOf(18, 18);
    const g = c.getContext('2d')!;
    const paint = (dx: number, dy: number, colour?: string) =>
      rows.forEach((row, y) => {
        for (let x = 0; x < 16; x++) {
          const ch = row[flip ? 15 - x : x];
          if (ch != '.') {
            g.fillStyle = colour ?? s.legend[ch];
            g.fillRect(x + 1 + dx, y + 1 + dy, 1, 1);
          }
        }
      });
    g.globalAlpha = 0.5;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      paint(dx, dy, PAL.rim);
    }
    g.globalAlpha = 1;
    paint(0, 0);
    sprites.set(key, c);
  }
  return c;
};

const PLATES: Record<NodeState | 'lit', [rim: string, face: string, shade: string]> = {
  won: [PAL.wonPlateHi, PAL.wonPlate, PAL.wonPlateDark],
  current: [PAL.nowPlateHi, PAL.nowPlate, PAL.nowPlateDark],
  lit: [PAL.lit, PAL.nowPlateHi, PAL.nowPlate],
  locked: [PAL.lockPlate, PAL.lockPlateDark, PAL.lockPlateShade],
};

const plate = (g: CanvasRenderingContext2D, x: number, y: number, look: NodeState | 'lit') => {
  const [H_, M, D] = PLATES[look];
  const colours: Record<string, string> = { k: PAL.outline, H: H_, M, D };
  PLATE.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] != '.') {
        g.fillStyle = colours[row[i]];
        g.fillRect(x - 4 + i, y - 3 + j, 1, 1);
      }
    }
  });
};

/** The mark of a stage won: a flag beside its plate, `k` of the way up its pole. */
const flag = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
  g.fillStyle = PAL.outline;
  g.fillRect(x + 5, y - 9, 3, 11);
  g.fillStyle = PAL.pole;
  g.fillRect(x + 6, y - 9, 1, 10);
  const top = Math.round(y - 2 - 6 * k);
  g.fillStyle = PAL.outline;
  g.fillRect(x + 7, top - 1, 6, 5);
  g.fillStyle = PAL.flag;
  g.fillRect(x + 7, top, 5, 3);
  g.fillStyle = PAL.flagHi;
  g.fillRect(x + 7, top, 5, 1);
};

/** Ambient life: glints on the sea, twinkling stars, windows going on and off, flickering lava. */
const ambient = (g: CanvasRenderingContext2D, t: number) => {
  const w = world();
  w.glints.forEach((p, i) => {
    const phase = (t * 0.7 + hash(i, 1)) % 1;
    if (phase < 0.18) {
      g.fillStyle = PAL.shimmer;
      g.fillRect(p.x + (phase < 0.09 ? 0 : 1), p.y, 2, 1);
    }
  });
  w.stars.forEach((p, i) => {
    if (hash(i, Math.floor(t * 3 + hash(i, 2) * 3), 3) < 0.2) {
      g.fillStyle = PAL.starDim;
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  w.windows.forEach((p, i) => {
    if (hash(i, Math.floor(t * 0.6 + hash(i, 4) * 5), 5) < 0.12) {
      g.fillStyle = PAL.windowOff;
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  g.fillStyle = PAL.lavaHi;
  w.lava.forEach((p, i) => {
    if (hash(i, Math.floor(t * 5), 6) < 0.25) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // Beacons blink once a second, each at its own time.
  g.fillStyle = PAL.beacon;
  w.beacons.forEach((p, i) => {
    if ((t + hash(i, 7)) % 1 < 0.35) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // The rift's highlights swirl round its rim.
  g.fillStyle = PAL.swirl;
  w.swirl.forEach(p => {
    if (Math.cos(p.a * 2 - t * 1.6) > 0.94) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // Embers rise from the lava and fade.
  g.fillStyle = PAL.ember;
  w.embers.forEach((p, i) => {
    const k = (t * 0.4 + hash(i, 8)) % 1;
    if (k < 0.8) {
      g.fillRect(p.x + Math.round(Math.sin(t * 2 + i) * 1.2), p.y - Math.round(k * 14), 1, 1);
    }
  });
};

/**
 * Draws the scene at `t` seconds since it showed. `still` is the reduced-motion picture: no
 * ambient life, the current node lit, the hero standing on it.
 */
export const drawScene = (g: CanvasRenderingContext2D, s: Scene, t: number, still = false) => {
  g.drawImage(s.still, 0, 0);
  if (!still) {
    ambient(g, t);
  }
  const walking = s.walk !== undefined && !still;
  const at = walking ? walkAt(LEGS[s.walk!], t) : undefined;
  if (at) {
    s.dots.filter(d => d.at <= at.walked).forEach(d => dot(g, d));
  }
  const lit = still || Math.floor(t * BLINK_RATE * 2) % 2 == 0;
  NODES.forEach((n, i) => {
    let state = s.states[i];
    // The node walked to waits locked until the hero gets there.
    if (at && !at.done && i == s.stage) {
      state = 'locked';
    }
    plate(g, n.x, n.y, state == 'current' && lit ? 'lit' : state);
    if (state == 'won') {
      const rising = walking && i == s.walk;
      flag(g, n.x, n.y, rising ? Math.min(1, t / FLAG_RISE) : 1);
    }
  });
  const home = NODES[s.stage];
  const x = Math.round(at ? at.x : home.x);
  const moving = !!at?.moving;
  const bob = !moving && !still && Math.floor(t * BLINK_RATE) % 2 == 1 ? 1 : 0;
  const y = Math.round(at ? at.y : home.y) - bob;
  const moon = inSpace(x, y);
  // A soft shadow under his feet.
  const feet = Math.round(at ? at.y : home.y) - 1;
  g.fillStyle = PAL.shadow;
  g.fillRect(x - 4, feet - 1, 9, 3);
  g.fillRect(x - 5, feet, 11, 1);
  const step = moving ? 1 + (Math.floor(t * STEP_RATE) % 2) : 0;
  // His feet on the back half of the plate, its front showing.
  g.drawImage(heroCanvas(s.role, moon, step, !!at?.left), x - 9, y - 17);
};
