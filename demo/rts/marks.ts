// The tactics view's markers: a chevron in the team's colour over each runner, a gold diamond over
// the hero, in screen pixels (MARK_PX CSS pixels a pixel of theirs), so that a fighter reads at 70 m
// as at 15. Drawn on a canvas of their own over the game's, nearest-neighbour: crisp in either render.
// Lot 1 (2026-12-19) adds the selected squad's white outline, the squads' numbers, the control
// points' rings and capture bars, the move flag and the selection box; lot 1d (2026-12-20) the
// cursors (cursors.ts) and the orders' acknowledgements in place of the flag; lot 2 (2026-12-20) the
// reinforcements' light columns, a placeholder till the dropship.
import { project, viewProj } from '../../src/client/render/camera';
import { FOV_DEG } from '../../src/client/render/constants';
import { TEAM_COLOR } from '../../src/shared/constants/core';
import type { Vec3 } from '../../src/shared/nav';
import type { PlayerState } from '../../src/shared/types';
import { HERO_COLOR, MARK_PX, OUTLINE, POINT_R } from './data';
import type { Point } from './points';
import { outlined, SHAPES } from './cursors';
import type { CursorKind } from './cursors';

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
/** The acknowledgements: a move's ring, metres, shrinking to its last; an attack's flashes a second. */
const [ACK_R0, ACK_R1, ACK_SEGS, ACK_FLASH, MOVE_ACK, ATTACK_ACK] = [
  2.2,
  0.8,
  24,
  6,
  '#7dff6a',
  '#ff4436',
];
/**
 * A drop's light column: metres high, marker pixels wide, its alpha at the foot (pulsing, full in
 * the last BEAM_LAST seconds), pulses a second.
 */
const [BEAM_UP, BEAM_W, BEAM_ALPHA, BEAM_LAST, BEAM_PULSE] = [40, 5, 0.9, 3, 2];
/** Marker pixels from the facing arrow's tip to its barbs. */
const ARROW_HEAD = 4;
/** The cursors with their outlines, made once. */
const CURSORS = Object.fromEntries(
  Object.entries(SHAPES).map(([k, s]) => [k, { ...outlined(s), fill: s.fill }]),
) as Record<CursorKind, ReturnType<typeof outlined> & { fill: string }>;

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
  /** The last order's acknowledgement, `t` 0 to 1 through it: a ring at the spot, the target flashing. */
  ack?: { kind: 'move' | 'attack'; at: Vec3; t: number };
  /** The facing arrow of a right drag, CSS pixels: from the move's spot the way it is to face. */
  face?: [number, number, number, number];
  /** The selected squad's places (its fighters' orders): its formation or its cover, on the ground. */
  places?: readonly Vec3[];
  /** Our cursor, CSS pixels, drawn over everything. */
  cursor?: { at: [number, number]; kind: CursorKind };
  /** The reinforcements under way that we see: a light column at each, `left` seconds to land. */
  drops?: readonly { at: Vec3; team: number; left: number }[];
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
  /** An outlined shape with its hot spot at (x, y), marker pixels. */
  const stamp = (
    k: { rows: string[]; hot: [number, number] },
    x: number,
    y: number,
    fill: string,
  ) => {
    const [x0, y0] = [Math.floor(x) - k.hot[0], Math.floor(y) - k.hot[1]];
    k.rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') {
          pen.fillStyle = row[i] === '1' ? fill : OUTLINE;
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
  /** A drop's light column in its team's colour, fading upward, brighter as it nears. */
  const beam = (to: Project, d: { at: Vec3; team: number; left: number }) => {
    const [a, b] = [to(...d.at), to(d.at[0], d.at[1] + BEAM_UP, d.at[2])];
    if (!a || !b) {
      return;
    }
    const pulse = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * BEAM_PULSE * 2 * Math.PI);
    const strength = d.left <= BEAM_LAST ? 1 : 0.55 + 0.25 * pulse;
    const [x0, y0, y1] = [a[0] / MARK_PX, a[1] / MARK_PX, b[1] / MARK_PX];
    const n = Math.max(1, Math.round(y0 - y1));
    // The team's colour round a white core, fading as it rises.
    for (let k = 0; k < n; k++) {
      pen.globalAlpha = BEAM_ALPHA * strength * Math.sqrt(1 - k / n);
      const x = Math.round(x0 + ((b[0] - a[0]) / MARK_PX) * (k / n));
      pen.fillStyle = TEAM_COLOR[d.team];
      pen.fillRect(x - (BEAM_W >> 1), Math.round(y0) - k, BEAM_W, 1);
      pen.fillStyle = '#ffffff';
      pen.fillRect(x, Math.round(y0) - k, 1, 1);
    }
    pen.globalAlpha = Math.min(1, 0.6 + 0.4 * strength);
    pen.fillStyle = '#ffffff';
    pen.fillRect(Math.round(x0) - 2, Math.round(y0) - 1, 5, 2);
    pen.globalAlpha = 1;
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
      overlay?.drops?.forEach(d => beam(to, d));
      for (const v of overlay?.places ?? []) {
        const s = to(v[0], v[1] + 0.05, v[2]);
        if (s) {
          const [x, y] = [Math.round(s[0] / MARK_PX), Math.round(s[1] / MARK_PX)];
          pen.fillStyle = OUTLINE;
          pen.fillRect(x - 2, y - 2, 4, 4);
          pen.fillStyle = MOVE_ACK;
          pen.fillRect(x - 1, y - 1, 2, 2);
        }
      }
      const ack = overlay?.ack;
      if (ack?.kind === 'move') {
        const r = ACK_R0 + (ACK_R1 - ACK_R0) * ack.t;
        const ring: ([number, number] | undefined)[] = [];
        for (let i = 0; i <= ACK_SEGS; i++) {
          const a = (2 * Math.PI * i) / ACK_SEGS;
          const s = to(ack.at[0] + r * Math.sin(a), ack.at[1] + 0.1, ack.at[2] + r * Math.cos(a));
          ring.push(s && [s[0] / MARK_PX, s[1] / MARK_PX]);
        }
        for (const [dy, col] of [
          [1, OUTLINE],
          [0, MOVE_ACK],
        ] as const) {
          pen.fillStyle = col;
          for (let i = 0; i < ACK_SEGS; i++) {
            const [a, b] = [ring[i], ring[i + 1]];
            if (a && b) {
              line([a[0], a[1] + dy], [b[0], b[1] + dy]);
            }
          }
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
      // The attack's target: the red reticle over him, flashing.
      if (ack?.kind === 'attack' && Math.floor(ack.t * ACK_FLASH * 2) % 2 === 0) {
        const s = to(ack.at[0], ack.at[1] + 1, ack.at[2]);
        if (s) {
          stamp(CURSORS.attack, s[0] / MARK_PX, s[1] / MARK_PX, ATTACK_ACK);
        }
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
      const f = overlay?.face;
      if (f) {
        const [x0, y0, x1, y1] = f.map(v => v / MARK_PX);
        const n = Math.hypot(x1 - x0, y1 - y0) || 1;
        const [ux, uy] = [(x1 - x0) / n, (y1 - y0) / n];
        // The head's two barbs, ARROW_HEAD marker pixels back from the tip, either side.
        const barb = (k: number): [number, number] => [
          x1 - ux * ARROW_HEAD - uy * ARROW_HEAD * k,
          y1 - uy * ARROW_HEAD + ux * ARROW_HEAD * k,
        ];
        for (const [d, col] of [
          [1, OUTLINE],
          [0, MOVE_ACK],
        ] as const) {
          pen.fillStyle = col;
          for (const [a, b] of [
            [
              [x0, y0],
              [x1, y1],
            ],
            [barb(1), [x1, y1]],
            [barb(-1), [x1, y1]],
          ] as [number, number][][]) {
            line([a[0] + d, a[1] + d], [b[0] + d, b[1] + d]);
            line([a[0], a[1] + d], [b[0], b[1] + d]);
          }
        }
      }
      const c = overlay?.cursor;
      if (c) {
        const k = CURSORS[c.kind];
        stamp(k, c.at[0] / MARK_PX, c.at[1] / MARK_PX, k.fill);
      }
    },
    clear() {
      pen.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
};
