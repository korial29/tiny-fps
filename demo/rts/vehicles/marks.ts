// The vehicles' markers on the field (the user, 2026-12-22), drawn on the markers' canvas
// (marks.ts): a jeep's or a plane's sprite in its side's colour, a plane's link to the ground under
// it, and on a selected one its ring, its hp bar and where its order takes it.
import { TEAM_COLOR, VEHICLE } from '../../../src/shared/constants/core';
import { PLANE } from '../../../src/shared/tactics/vehicles/data';
import type { Vec3 } from '../../../src/shared/nav';
import { MARK_PX, OUTLINE } from '../data';
import { spanOf } from '../span';

/** 1 fill, 2 outline, by rows: each points down at its vehicle. */
const JEEP_MARK = [
  '...222222....',
  '..2111112....',
  '.21122112....',
  '2111111112222',
  '2111111111112',
  '2111111111112',
  '2221222212222',
  '.212....212..',
  '..2......2...',
];
const PLANE_MARK = [
  '.......2.......',
  '......212......',
  '......212......',
  '....2211122....',
  '..22111111122..',
  '221111111111122',
  '222222111222222',
  '.....21112.....',
  '....2111112....',
  '....2222222....',
];

/** Metres over its spot a jeep's, then a plane's, marker points. */
const [JEEP_UP, PLANE_UP] = [3.2, 2.5];
export const markOf = (kind: number): number => (kind === PLANE ? PLANE_UP : JEEP_UP);

/** A selected jeep's ring on the ground and a plane's round it, a plane's shadow's, metres. */
const [JEEP_RING, PLANE_RING, SHADOW_RING, END_RING, SEGS] = [3.4, 5, 1.6, 1.2, 28];
/** The hp bar's size, marker pixels, and a dash's and its gap's length. */
const [BAR_W, BAR_H, DASH] = [18, 3, 3];
const [SELECTED, GO, FIRE, SHADE] = ['#ffffff', '#7dff6a', '#ff4436', '#14161ccc'];

export interface MarkedVehicle {
  team: number;
  kind: number;
  hp: number;
  /** Where it is, and the ground under it. */
  at: Vec3;
  ground: number;
  selected: boolean;
  /** Where its order takes it, ours under way alone; `attack`: at its foe. */
  to?: Vec3;
  attack?: boolean;
}

type Spot = [number, number];

export const drawVehicles = (
  list: readonly MarkedVehicle[],
  o: {
    pen: CanvasRenderingContext2D;
    to: (x: number, y: number, z: number) => Spot | undefined;
    sprite: (rows: string[], x: number, y: number, fill: string, edge?: string) => void;
  },
) => {
  const { pen, to } = o;
  const px = (x: number, y: number, z: number): Spot | undefined => {
    const s = to(x, y, z);
    return s && [s[0] / MARK_PX, s[1] / MARK_PX];
  };
  /** A line of marker pixels, `dash` on and off. */
  const line = (a: Spot, b: Spot, dash = false) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    // Only the steps that can land on the canvas (../span.ts): the same pixels and dashes.
    const [k0, k1] = spanOf(a[0], a[1], b[0], b[1], n, pen.canvas.width, pen.canvas.height);
    for (let k = k0; k <= k1; k++) {
      if (!dash || Math.floor(k / DASH) % 2 === 0) {
        pen.fillRect(
          Math.round(a[0] + ((b[0] - a[0]) * k) / n),
          Math.round(a[1] + ((b[1] - a[1]) * k) / n),
          1,
          1,
        );
      }
    }
  };
  /** `draw` with its dark shadow a pixel under it. */
  const shadowed = (colour: string, draw: (dy: number) => void) => {
    pen.fillStyle = OUTLINE;
    draw(1);
    pen.fillStyle = colour;
    draw(0);
  };
  const ring = (x: number, y: number, z: number, r: number, colour: string) => {
    const at = Array.from({ length: SEGS + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / SEGS;
      return px(x + r * Math.sin(a), y, z + r * Math.cos(a));
    });
    shadowed(colour, dy => {
      for (let i = 0; i < SEGS; i++) {
        const [a, b] = [at[i], at[i + 1]];
        if (a && b) {
          line([a[0], a[1] + dy], [b[0], b[1] + dy]);
        }
      }
    });
  };
  const link = (a: Spot | undefined, b: Spot | undefined, colour: string) => {
    if (a && b) {
      shadowed(colour, dy => line([a[0] + dy, a[1]], [b[0] + dy, b[1]], true));
    }
  };

  for (const v of list) {
    const [x, y, z] = v.at;
    const colour = TEAM_COLOR[v.team];
    const plane = v.kind === PLANE;
    if (plane) {
      ring(x, v.ground + 0.1, z, SHADOW_RING, colour);
      link(px(x, y, z), px(x, v.ground, z), colour);
    }
    if (v.selected) {
      ring(x, plane ? y : v.ground + 0.1, z, plane ? PLANE_RING : JEEP_RING, colour);
      if (v.to) {
        const way = v.attack ? FIRE : GO;
        link(px(x, v.ground + 0.1, z), px(v.to[0], v.to[1] + 0.1, v.to[2]), way);
        ring(v.to[0], v.to[1] + 0.1, v.to[2], END_RING, way);
      }
    }
    const s = px(x, y + markOf(v.kind), z);
    if (!s) {
      continue;
    }
    const rows = plane ? PLANE_MARK : JEEP_MARK;
    o.sprite(rows, s[0], s[1], colour, v.selected ? SELECTED : OUTLINE);
    if (v.selected) {
      const [bx, by] = [Math.round(s[0] - BAR_W / 2), Math.round(s[1] - rows.length - BAR_H - 2)];
      pen.fillStyle = SHADE;
      pen.fillRect(bx - 1, by - 1, BAR_W + 2, BAR_H + 2);
      pen.fillStyle = GO;
      pen.fillRect(bx, by, Math.round((BAR_W * Math.max(0, v.hp)) / VEHICLE.HP), BAR_H);
    }
  }
};
