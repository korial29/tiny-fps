// The tactics view's markers: a chevron in the team's colour over each runner, a gold diamond over
// the hero, in screen pixels (MARK_PX CSS pixels a pixel of theirs), so that a fighter reads at 70 m
// as at 15. Drawn on a canvas of their own over the game's, nearest-neighbour: crisp in either render.
// Lot 1 (2026-12-19) adds the selected squad's white outline, the squads' numbers, the control
// points' rings and capture bars, the move flag and the selection box.
import { project, viewProj } from '../../src/client/render/camera';
import { FOV_DEG } from '../../src/client/render/constants';
import { TEAM_COLOR } from '../../src/shared/constants/core';
import type { Vec3 } from '../../src/shared/nav';
import type { PlayerState } from '../../src/shared/types';
import { HERO_COLOR, MARK_PX, OUTLINE, POINT_R } from './data';
import type { Point } from './points';

/** 1 fill, 2 outline, by rows: the chevron points down at the runner, the diamond at the hero. */
const CHEVRON = ['2222222', '2111112', '.21112.', '..212..', '...2...'];
const DIAMOND = [
  '....2....',
  '...212...',
  '..21112..',
  '.2111112.',
  '211111112',
  '.2111112.',
  '..21112..',
  '...212...',
  '....2....',
];
/** The move flag: a pole and its pennant, its foot at the bottom row's left. */
const FLAG = ['2222.', '21112', '21112', '2222.', '2....', '2....', '2....', '2....'];
/** A 3 × 5 font for the points' letters and the squads' numbers. */
const GLYPHS: Record<string, string[]> = {
  A: ['111', '1.1', '111', '1.1', '1.1'],
  B: ['11.', '1.1', '11.', '1.1', '11.'],
  C: ['111', '1..', '1..', '1..', '111'],
  '1': ['.1.', '11.', '.1.', '.1.', '111'],
  '2': ['11.', '..1', '.1.', '1..', '111'],
  '3': ['11.', '..1', '.1.', '..1', '11.'],
};
/** Metres over the feet the mark stands on: over the head. */
const HEAD = 2.3;
/** Metres over a point its bar stands, its width and height in marker pixels, the ring's segments. */
const [BAR_UP, BAR_W, BAR_H, RING] = [3.5, 24, 4, 40];
const [SELECTED, NEUTRAL, SHADE] = ['#ffffff', '#d9d4c7', '#14161ccc'];

export interface View {
  pov: [number, number, number];
  yaw: number;
  pitch: number;
  fov: number;
}

/** What the tactics layer adds over the runners. */
export interface Overlay {
  points: readonly Point[];
  /** Ids of the selected squad's fighters. */
  selected: ReadonlySet<number>;
  /** A number over a fighter: his squad's key, over the first one up of each of the hero's squads. */
  labels: ReadonlyMap<number, number>;
  /** The last order's spot, while its flag stands. */
  flag?: Vec3;
  /** The selection box being dragged, CSS pixels. */
  box?: [number, number, number, number];
}

type Project = (x: number, y: number, z: number) => [number, number] | undefined;

/** The view's projection to CSS pixels, or undefined behind the eye. */
export const projector = (view: View): Project => {
  const tan = Math.tan(((FOV_DEG + view.fov) * Math.PI) / 360);
  const vp = viewProj(view.pov, view.yaw, view.pitch, innerWidth / innerHeight, 0, tan);
  return (x, y, z) => {
    const s = project(vp, x, y, z);
    return s && [s[0] * innerWidth, s[1] * innerHeight];
  };
};

/** Where a runner's marker points, CSS pixels. */
export const headOf = (to: Project, p: PlayerState) => to(p.x, p.y + HEAD, p.z);

export const createMarks = (
  canvas: HTMLCanvasElement,
  teamOf: (id: number) => number | undefined,
) => {
  const pen = canvas.getContext('2d')!;
  const sprite = (rows: string[], x: number, y: number, fill: string, edge = OUTLINE) => {
    const w = rows[0].length;
    // Its point at (x, y): the bottom row's middle.
    const [x0, y0] = [Math.round(x) - (w >> 1), Math.round(y) - rows.length];
    rows.forEach((row, j) => {
      for (let i = 0; i < w; i++) {
        if (row[i] !== '.') {
          pen.fillStyle = row[i] === '1' ? fill : edge;
          pen.fillRect(x0 + i, y0 + j, 1, 1);
        }
      }
    });
  };
  /** A glyph with a dark shadow, its top left at (x, y). */
  const glyph = (c: string, x: number, y: number, fill: string) => {
    for (const [d, col] of [
      [1, OUTLINE],
      [0, fill],
    ] as const) {
      GLYPHS[c]?.forEach((row, j) => {
        for (let i = 0; i < 3; i++) {
          if (row[i] === '1') {
            pen.fillStyle = col;
            pen.fillRect(Math.round(x) + i + d, Math.round(y) + j + d, 1, 1);
          }
        }
      });
    }
  };
  /** A line of marker pixels from a to b. */
  const line = (a: [number, number], b: [number, number]) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let k = 0; k <= n; k++) {
      pen.fillRect(
        Math.round(a[0] + ((b[0] - a[0]) * k) / n),
        Math.round(a[1] + ((b[1] - a[1]) * k) / n),
        1,
        1,
      );
    }
  };
  const fit = () => {
    const [w, h] = [Math.ceil(innerWidth / MARK_PX), Math.ceil(innerHeight / MARK_PX)];
    if (canvas.width !== w || canvas.height !== h) {
      [canvas.width, canvas.height] = [w, h];
    }
    return [w, h];
  };
  /** A control point: its ring on the ground, its bar and letter over it. */
  const point = (to: Project, p: Point, k: number) => {
    const ring: ([number, number] | undefined)[] = [];
    for (let i = 0; i <= RING; i++) {
      const a = (2 * Math.PI * i) / RING;
      const s = to(p.at[0] + POINT_R * Math.sin(a), p.at[1] + 0.1, p.at[2] + POINT_R * Math.cos(a));
      ring.push(s && [s[0] / MARK_PX, s[1] / MARK_PX]);
    }
    const colour = p.owner >= 0 ? TEAM_COLOR[p.owner] : NEUTRAL;
    for (const [dy, col] of [
      [1, OUTLINE],
      [0, colour],
    ] as const) {
      pen.fillStyle = col;
      for (let i = 0; i < RING; i++) {
        const [a, b] = [ring[i], ring[i + 1]];
        if (a && b) {
          line([a[0], a[1] + dy], [b[0], b[1] + dy]);
        }
      }
    }
    const s = to(p.at[0], p.at[1] + BAR_UP, p.at[2]);
    if (!s) {
      return;
    }
    const [x, y] = [Math.round(s[0] / MARK_PX - BAR_W / 2), Math.round(s[1] / MARK_PX)];
    pen.fillStyle = SHADE;
    pen.fillRect(x - 1, y - 1, BAR_W + 2, BAR_H + 2);
    const fill = Math.round((Math.abs(p.bar) * BAR_W) / 2);
    pen.fillStyle = TEAM_COLOR[p.bar > 0 ? 0 : 1];
    // The bar runs from its middle: red's to the left, blue's to the right.
    pen.fillRect(p.bar > 0 ? x + BAR_W / 2 - fill : x + BAR_W / 2, y, fill, BAR_H);
    pen.fillStyle = NEUTRAL;
    pen.fillRect(x + BAR_W / 2, y - 1, 1, BAR_H + 2);
    glyph('ABC'[k], x + BAR_W / 2 - 1, y - 7, colour);
  };
  return {
    draw(
      view: View,
      others: readonly PlayerState[],
      me: PlayerState | undefined,
      overlay?: Overlay,
    ) {
      const [w, h] = fit();
      pen.clearRect(0, 0, w, h);
      const to = projector(view);
      const at = (p: PlayerState) => {
        const s = headOf(to, p);
        return s && [s[0] / MARK_PX, s[1] / MARK_PX];
      };
      overlay?.points.forEach((p, k) => point(to, p, k));
      if (overlay?.flag) {
        const s = to(...overlay.flag);
        if (s) {
          sprite(FLAG, s[0] / MARK_PX + 2, s[1] / MARK_PX, HERO_COLOR);
        }
      }
      const label = (p: PlayerState, s: number[], up: number) => {
        const n = overlay?.labels.get(p.id);
        if (n !== undefined) {
          const fill = overlay!.selected.has(p.id) ? SELECTED : NEUTRAL;
          glyph(String(n + 1), s[0] - 1, s[1] - up, fill);
        }
      };
      for (const p of others) {
        const team = teamOf(p.id);
        const s = !p.down && team !== undefined ? at(p) : undefined;
        if (s) {
          const edge = overlay?.selected.has(p.id) ? SELECTED : OUTLINE;
          sprite(CHEVRON, s[0], s[1], TEAM_COLOR[team!], edge);
          label(p, s, 12);
        }
      }
      const s = me && !me.down ? at(me) : undefined;
      if (s) {
        const edge = overlay?.selected.has(me!.id) ? SELECTED : OUTLINE;
        sprite(DIAMOND, s[0], s[1], HERO_COLOR, edge);
        label(me!, s, 16);
      }
      const b = overlay?.box;
      if (b) {
        pen.fillStyle = SELECTED;
        const [x0, y0, x1, y1] = b.map(v => Math.round(v / MARK_PX));
        const corners: [number, number][] = [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ];
        corners.forEach((c, i) => line(c, corners[(i + 1) % 4]));
      }
    },
    clear() {
      pen.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
};
