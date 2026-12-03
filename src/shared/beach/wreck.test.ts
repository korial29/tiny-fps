import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, WEST } from '../../../test/pilot';
import {
  DECKS,
  DEPTH,
  EDGE,
  ENGINES,
  FRAME,
  HOLD,
  HULL,
  LINES,
  RINGS,
  RISE,
  SHIP,
  WING,
  ZED,
  at,
  section,
} from '../beach';
import { GRAB_MAX } from '../constants/movement';
import { GRAVITY, JUMP_SPEED, PLAYER_H, STEP_H } from '../constants/core';
import { floorAt } from '../physics';
import { ground } from '../relief';
import { ROVER } from '../rover/constants';
import { EV, KEY, MODE } from '../types';
import { world, brushes, MID, meets, pieces, red } from '../../../test/beach';

/** The pieces of a kind on a section of the hull (0 the tail, 1 the middle, 2 the nose). */
const part = (n: number, kind: string) =>
  pieces(kind, false).filter(
    p =>
      p.min[0] >= HULL.sections[n][0] &&
      p.max[0] <= HULL.sections[n][1] &&
      Math.abs((p.min[2] + p.max[2]) / 2 - MID) < 12,
  );
/** The floors of a section, bottom up: its floor, its two decks and its back. */
const floors = (n: number) => [SHIP[n].floor, ...DECKS].map(h => HULL.axis[n] + h);
const free = (x: number, y: number, z: number, h = PLAYER_H) =>
  !brushes.some(b => meets(b, x, y, z, h));

describe('LANDFALL, the wreck', () => {
  it('is three sections of hull on the centre line, each level, its back 12 m over the ground it lies in', () => {
    const want = [-0.9, 1.25, 2.5];
    for (const [n, [x0, x1]] of HULL.sections.entries()) {
      const c = HULL.axis[n];
      expect(c - (HULL.r - HULL.sunk)).toBeCloseTo(want[n], 0);
      // The sand or the bed clear of the furrow, at the section's middle.
      const [x, z] = [(x0 + x1) / 2, MID + 28];
      expect(Math.abs(c + HULL.r - (2 * HULL.r - HULL.sunk) - at(x, z))).toBeLessThan(0.6);
      // Built from end to end, the nose as far as the wall in the trees: the rest of it is drawn only.
      const { cut } = SHIP[n];
      expect(cut[0][0]).toBe(x0);
      expect(cut.at(-1)![1]).toBe(Math.min(x1, EDGE.east + 2));
      for (let k = 1; k < cut.length; k++) {
        expect(cut[k][0]).toBe(cut[k - 1][1]);
      }
      expect(Math.max(...part(n, 'deck').map(p => p.max[1]))).toBe(c + HULL.r);
    }
    // The tail tapers to the stern and the nose to the trees; the middle is whole.
    expect(SHIP.map(s => s.cut.map(c => c[2]))).toEqual([[0.7, 0.76, 0.9, 1], [1], [1, 0.85]]);
  });

  it("has a round section: 7 m at the belt, a keel under it, a flat back 2.5 m either side of the line, within 0.3 m of the blockout's", () => {
    expect([-7, 0, 7, 8].map(section)).toEqual([0, HULL.r, HULL.spine, HULL.spine]);
    for (const [h, w] of [
      [-6, 4.1],
      [-4, 5.98],
      [-2, 6.76],
      [2.5, 6.69],
      [5, 5.51],
      [6, 4.49],
      [6.5, 3.6],
    ]) {
      expect(Math.abs(section(h) - w), `at ${h}`).toBeLessThan(0.3);
    }
    for (let h = -7; h < 7; h += 0.25) {
      expect(section(h + 0.25) > section(h), `at ${h}`).toBe(h < 0);
    }
    expect(RINGS).toEqual(LINES.map(h => [h, section(h)]));
    expect(LINES.at(-1)).toBe(HULL.r);
    expect(DECKS.every(h => LINES.includes(h))).toBe(true);
  });

  it('is a shell of boxes on that section, mirrored: each box of skin within 0.55 m of it and as thick as the skin, the stern solid', () => {
    for (const [n, { cut }] of SHIP.entries()) {
      const c = HULL.axis[n];
      const skin = part(n, 'skin');
      expect(skin.length).toBeGreaterThan(20);
      for (const p of skin) {
        const [, , s, solid] = cut.find(([a, b]) => p.min[0] >= a && p.max[0] <= b)!;
        const [near, out] = [p.min[2] - MID, p.max[2] - MID].map(Math.abs).sort((a, b) => a - b);
        if (solid) {
          expect(p.min[2] + p.max[2]).toBe(ZED);
          continue;
        }
        for (const y of [p.min[1], p.max[1]]) {
          expect(Math.abs(out - s * section(y - c)), `${p.min}`).toBeLessThan(0.55);
        }
        expect(out - near).toBeGreaterThanOrEqual(HULL.skin - 1e-9);
        expect(out - near).toBeLessThan(HULL.skin + 1.3);
      }
      // The back: flat, the spine either side of the line where the section is whole.
      const back = part(n, 'deck').filter(p => p.max[1] === c + HULL.r);
      expect(Math.max(...back.map(p => p.max[2] - MID))).toBe(HULL.spine);
    }
    // Over the belt each box of skin stands in from the one under it by less than 0.75 m, and from
    // 5 m up they are half a metre high: stairs to the back, not a shoulder to be left on.
    const up = LINES.filter(h => h >= 0);
    const wide = up.slice(1).map((b, k) => section((up[k] + b) / 2));
    for (let k = 2; k < wide.length - 1; k++) {
      expect(wide[k - 1] - wide[k]).toBeLessThan(0.75);
      expect(wide[k - 1] - wide[k]).toBeGreaterThan(0);
    }
    for (const h of [5.5, 6, 6.5, 7]) {
      expect(LINES).toContain(h - 0.5);
    }
  });

  it('gives no hold to climb it from the sand: its flanks widen up to the belt, and jumps at them fall back', () => {
    for (let k = 1; LINES[k] <= 0; k++) {
      expect(section(LINES[k])).toBeGreaterThan(section(LINES[k - 1]));
    }
    // A jump and a second one against the flank, clear of the tears: back on the sand.
    for (const [x, z] of [
      [46, MID + 9],
      [62, MID + 12.5],
      [73, MID + 9],
      [83, MID + 10.5],
      [93, MID + 9.5],
    ]) {
      const s = red().put(x, ground(world, x, z), z, NORTH);
      const y0 = s.p.y;
      for (let k = 0; k < 240; k++) {
        s.step(KEY.FORWARD | (k % 24 < 2 ? KEY.JUMP : 0), NORTH);
        expect(s.p.y).toBeLessThan(y0 + 2.7);
      }
      expect(s.p.z).toBeGreaterThan(MID + 5);
      expect(s.modes.has(MODE.HANG)).toBe(false);
    }
  });

  it('has a back to walk on each section past the holes in it, and steps of skin down its shoulders to the fairing', () => {
    for (const [n, [x0, x1]] of HULL.sections.entries()) {
      const y = HULL.axis[n] + HULL.r;
      const from = Math.min(x1 - 1, EDGE.east - 2);
      // Along the rim left beside each hole.
      const s = red().put(from, y, MID + 1.9, WEST);
      s.goTo(x0 + 2, MID + 1.9, { sprint: true });
      expect(s.p.x).toBeLessThan(x0 + 2.5);
      expect(s.p.y).toBe(Math.fround(y));
      expect(s.modes).toEqual(new Set([MODE.GROUND]));
    }
    // Off the middle's back over the wing's root, at a crouch: four steps of half a metre, then
    // onto the fairing's ledge under them, unhurt.
    const s = red().put(60, HULL.axis[1] + HULL.r, MID, SOUTH);
    const seen: number[] = [];
    for (let k = 0; k < 400 && s.p.z < MID + 9; k++) {
      s.step(KEY.FORWARD | KEY.CROUCH, SOUTH);
      if (s.p.ground && seen.at(-1) !== s.p.y) {
        seen.push(s.p.y);
      }
    }
    expect(seen).toEqual([13.25, 12.75, 12.25, 11.75, 11.25, 8.5]);
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(s.hard).toBeLessThan(12);
    // And back up from the ledge: the two boxes of skin over it are a jump each, then the steps.
    const up = red().put(60, 8.5, MID + 9, NORTH);
    for (let k = 0; k < 480 && up.p.y < 13.25; k++) {
      up.step(KEY.FORWARD | (up.p.ground && k % 5 === 0 ? KEY.JUMP : 0), NORTH);
    }
    expect(up.p.y).toBe(13.25);
    expect(up.modes.has(MODE.HANG)).toBe(false);
  });

  it('is hollow: a floor and two decks in each section under its back, a body standing anywhere on them, 2.9 m of room at least', () => {
    expect(floors(1)).toEqual([HOLD.floor, 4.5, 8.5, 13.25]);
    expect(floors(0)).toEqual([-0.75, 2.25, 6.25, 11]);
    expect(floors(2)).toEqual([2.5, 5.75, 9.75, 14.5]);
    // The tail's floor is awash: under the water, in a runner's depth.
    expect(floors(0)[0]).toBeLessThan(FRAME.water);
    expect(floors(0)[0]).toBeGreaterThan(DEPTH + 0.5);
    for (const [n, { cut, holes, crates }] of SHIP.entries()) {
      const ys = floors(n);
      const whole = cut.filter(c => c[2] === 1);
      const [x0, x1] = [whole[0][0], Math.min(whole.at(-1)![1], EDGE.east)];
      let stood = 0;
      for (let k = 0; k < 3; k++) {
        expect(ys[k + 1] - ys[k]).toBeGreaterThanOrEqual(3);
        for (let x = x0 + 0.75; x < x1 - 1; x += 1.5) {
          for (const v of [-3.5, -1.75, 0, 1.75, 3.5]) {
            const hole = holes.some(
              ([d, a, b, half]) =>
                d === k - 1 && x > a - 0.5 && x < b + 0.5 && Math.abs(v) < half + 0.5,
            );
            const crate = crates.some(
              ([a, d]) => d === k - 1 && x > a - 0.5 && x < a + 2 && Math.abs(v) < 1.2,
            );
            const jam =
              k === 0 && pieces('jam', false).some(p => x > p.min[0] - 0.5 && x < p.max[0] + 0.5);
            if (!hole && !crate && !jam) {
              const room = k < 2 ? ys[k + 1] - ys[k] - 0.3 : 2.5;
              expect(
                free(x, ys[k], MID + v, room - 1e-3),
                `section ${n}, ${x}, ${ys[k]}, ${v}`,
              ).toBe(true);
              const floor = floorAt(world, x, MID + v, ys[k] + 0.1);
              expect(floor >= ys[k] && floor < ys[k] + 0.8, `${n}, ${x}, ${v}: ${floor}`).toBe(
                true,
              );
              stood++;
            }
          }
        }
      }
      expect(stood).toBeGreaterThan(45);
    }
    // The hold as it was: its floor, 9 m wide inside, and over the sand under it.
    expect(HOLD.half).toBeCloseTo(section(SHIP[1].floor) - HULL.skin, 1);
    expect(free(59, HOLD.floor, MID + HOLD.half - 0.45)).toBe(true);
    expect(free(52, HOLD.floor, MID + HOLD.half + 0.45)).toBe(false);
    expect(HOLD.ceil - HOLD.floor).toBe(HOLD.lintel);
    for (let x = 45; x < 74; x += 1) {
      expect(ground(world, x, MID)).toBeLessThan(HOLD.floor);
    }
  });

  it('is open at its broken ends over the lowest floor, onto the two gaps, jammed shut on it, and shut at the stern', () => {
    const [tail, mid, nose] = HULL.sections;
    for (const [n, x, open] of [
      [0, tail[0] + 0.5, false],
      [0, tail[1] - 0.5, true],
      [1, mid[0] + 0.5, true],
      [1, mid[1] - 0.5, true],
      [2, nose[0] + 0.5, true],
    ] as const) {
      const ys = floors(n);
      // (The middle's gallery is torn away at its west end: the deck under it shows there.)
      for (const y of n === 1 && x < 48 ? [ys[1]] : ys.slice(1, 3)) {
        expect(free(x, y, MID), `section ${n} at ${x}, ${y}`).toBe(open);
        if (open) {
          expect(free(x + (x < HULL.sections[n][0] + 1 ? -1 : 1), y, MID)).toBe(true);
        }
      }
      // The lowest floor: crushed shut from it to the deck over it, skin to skin.
      expect(free(x, ys[0], MID, 0.5), `section ${n} at ${x}, ${ys[0]}`).toBe(false);
    }
    const jams = pieces('jam', false);
    expect(jams.map(p => [p.min[0], p.max[0]])).toEqual([
      [35, 36],
      [44, 45],
      [73, 74],
      [82, 83],
    ]);
    for (const p of jams) {
      const n = HULL.sections.findIndex(([a, b]) => p.min[0] >= a && p.max[0] <= b);
      expect(p.min[1]).toBe(floors(n)[0]);
      expect(p.max[1]).toBeCloseTo(HULL.axis[n] + LINES[1], 6);
      for (const v of [-4, 0, 4]) {
        expect(free((p.min[0] + p.max[0]) / 2, p.min[1], MID + v, 0.5)).toBe(false);
      }
    }
  });

  it('is torn in both flanks at the height of a deck: each tear a way through the skin for a body, the hold with its two doors', () => {
    expect(SHIP.map(s => s.tears.length)).toEqual([2, 3, 1]);
    for (const [n, { tears, floor }] of SHIP.entries()) {
      const c = HULL.axis[n];
      for (const [x0, x1, h0, h1] of tears) {
        const door = n === 1 && x0 === HOLD.door[0];
        expect(x1 - x0).toBeGreaterThanOrEqual(3);
        expect(h1 - h0).toBeGreaterThan(door ? PLAYER_H + 0.1 : PLAYER_H + 0.6);
        expect(door ? LINES : [floor, ...DECKS]).toContain(h0);
        expect(LINES).toContain(h1);
        for (const side of [1, -1]) {
          for (let v = 4; v <= 7.5; v += 0.25) {
            for (const x of [x0 + 0.45, (x0 + x1) / 2, x1 - 0.45]) {
              expect(free(x, c + h0, MID + side * v), `${x}, ${c + h0}, ${v}`).toBe(true);
            }
          }
          // The skin either side of it.
          expect(free(x0 - 0.5, c + h0, MID + side * section(h0))).toBe(false);
        }
      }
    }
    // The doors of the hold, their sills a metre over its floor and out of a jump's reach from the
    // sand before them: a jump and a pull up (the user, 2026-11-26).
    expect(HOLD.door).toEqual([57.5, 60.5, LINES[0], LINES[1]]);
    const sill = HULL.axis[1] + LINES[0];
    expect(sill - HOLD.floor).toBe(1);
    for (const side of [1, -1]) {
      const out = ground(world, 59, MID + side * 7);
      expect(sill - out).toBeGreaterThan(STEP_H + JUMP_SPEED ** 2 / (2 * GRAVITY));
      expect(sill - out).toBeLessThan(GRAB_MAX);
    }
    // A container against the middle's flank under the tear of its lower deck, and a float under the tail's.
    const [box] = pieces('container').filter(p => p.min[2] < MID + 8);
    // (The deck a jump from its top: the sand before the hold's door is lower, and it with it.)
    expect(box.max[1]).toBeGreaterThan(4.5 - STEP_H - JUMP_SPEED ** 2 / (2 * GRAVITY));
    expect(box.max[1] - ground(world, 51, MID + 11)).toBeLessThan(2.8);
    expect(pieces('float').filter(p => p.min[2] < MID + 8)).toHaveLength(1);
  });

  it('has holes in its floors, offset from one level to the next, a crate under the edge of each to climb by', () => {
    for (const [n, { holes, crates }] of SHIP.entries()) {
      const [x0, x1] = HULL.sections[n];
      expect(holes.map(h => h[0]).sort()).toEqual(n === 1 ? [0, 0, 1, 1, 2, 2] : [0, 1, 2]);
      for (const [d, a, b, half] of holes) {
        expect(a).toBeGreaterThanOrEqual(x0);
        expect(b).toBeLessThanOrEqual(x1);
        expect(b - a).toBeGreaterThanOrEqual(3);
        expect(half).toBeGreaterThanOrEqual(2);
        // Nothing under it but the level below: a body falls through, and none of the next level's is over it,
        // but where the middle's west end is torn through its gallery and its back.
        const y = HULL.axis[n] + DECKS[d];
        expect(free((a + b) / 2, y - 1, MID, 2)).toBe(true);
        for (const [e, p, q] of holes) {
          expect(e !== d + 1 || q <= a || p >= b || p === x0, `${n}: ${a} and ${p}`).toBe(true);
        }
      }
      // One crate a level, on the line, under the end of a hole of the floor above.
      expect(crates.map(c => c[1])).toEqual([-1, 0, 1]);
      const ys = floors(n);
      for (const [x, d] of crates) {
        const [p] = part(n, 'crate').filter(q => q.min[0] === x);
        expect(p.min[1]).toBe(ys[d + 1]);
        expect(p.max[1] - p.min[1]).toBeCloseTo([1, 1.4, 2][d + 1], 9);
        expect(p.min[2] + p.max[2]).toBe(ZED);
        const over = holes.filter(([e, a, b]) => e === d + 1 && a < x && b > x + 1.5);
        expect(over).toHaveLength(1);
        expect(Math.min(x - over[0][1], over[0][2] - x - 1.5)).toBeLessThan(0.31);
        // The hands reach the edge from it (GRAB_MAX of 2.4 m after a jump of 1.2 m), and the body hangs clear of it (HANG_H of 2 m).
        const up = ys[d + 2] - p.max[1];
        expect(up).toBeLessThan(3.4);
        expect(up).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('has a fairing along each flank from the belt to the upper deck: on the middle section a ledge 4.4 m wide under the wing, into the gallery', () => {
    for (const [n, { fair }] of SHIP.entries()) {
      const c = HULL.axis[n];
      const mine = part(n, 'fairing');
      expect(mine).toHaveLength(4 * fair.length);
      expect(Math.max(...mine.map(p => p.max[1]))).toBe(c + DECKS[1]);
      expect(Math.min(...mine.map(p => p.min[1]))).toBe(c);
      expect(Math.max(...mine.map(p => p.max[2] - MID))).toBeCloseTo(
        HULL.r + Math.max(...fair.map(f => f[2])),
        9,
      );
    }
    // Thinner on the tail and on the nose.
    expect(SHIP.map(s => Math.max(...s.fair.map(f => f[2])))).toEqual([3, 4.4, 2.7]);
    // The ledge: walked from end to end, and through the tear onto the gallery, level.
    const s = red().put(56, 8.5, MID + 9, EAST);
    s.goTo(70, MID + 9.5, { sprint: true });
    s.goTo(67.5, MID + 3, { sprint: true });
    expect(s.p.z).toBeLessThan(MID + 3.5);
    expect(s.p.y).toBe(8.5);
    expect(s.modes).toEqual(new Set([MODE.GROUND]));
  });

  it("lays red's wing from the ledge down to the sand in three pieces, swept and tapered, two breaks of a metre in it and two rails through each", () => {
    const rows = pieces('wingpiece').sort((a, b) => a.min[2] - b.min[2]);
    const lip = MID + HULL.r + 4.4;
    const groups: (typeof rows)[] = [[]];
    for (const p of rows) {
      if (groups.at(-1)!.length && p.min[2] - groups.at(-1)!.at(-1)!.max[2] > 1e-6) {
        groups.push([]);
      }
      groups.at(-1)!.push(p);
    }
    expect(groups.map(l => l.length)).toEqual([15, 24, 12]);
    // The first piece is attached: against the fairing's lip, level with its ledge, as wide as the root.
    expect(rows[0].min[2]).toBe(lip);
    expect(rows[0].max[1]).toBe(8.5);
    expect(Math.abs(rows[0].min[0] - WING.root[0])).toBeLessThan(0.5);
    expect(Math.abs(rows[0].max[0] - WING.root[1])).toBeLessThan(0.5);
    // The tip: on the sand, a step up from it, a third as wide.
    const tip = rows.at(-1)!;
    expect(tip.max[2]).toBeCloseTo(lip + WING.span * 47.5 + 0.4, 9);
    expect(tip.max[1] - ground(world, 55, tip.max[2] + 0.5)).toBeLessThanOrEqual(STEP_H);
    expect(tip.max[1] - ground(world, 55, tip.max[2] + 0.5)).toBeGreaterThan(0);
    expect(tip.max[0] - tip.min[0]).toBeLessThan(4);
    for (const [n, l] of groups.entries()) {
      const [, , , y0, y1] = WING.pieces[n];
      expect(l[0].max[1]).toBeCloseTo(y0, 9);
      expect(l.at(-1)!.max[1]).toBeCloseTo(y1, 9);
      for (let k = 1; k < l.length; k++) {
        const drop = l[k - 1].max[1] - l[k].max[1];
        // A slope under the feet, not stairs: the drawn wing's top lies within half a row's rise of every row's.
        expect(drop).toBeGreaterThan(0.1);
        expect(drop).toBeLessThanOrEqual(RISE + 1e-9);
        // The outline: no row over 1.5 m out of the last at either edge.
        expect(Math.abs(l[k].min[0] - l[k - 1].min[0])).toBeLessThan(1.5);
        expect(Math.abs(l[k].max[0] - l[k - 1].max[0])).toBeLessThan(1.9);
      }
      // Swept: the trailing edge's rows start further east as the wing runs out.
      expect(l.at(-1)!.min[0]).toBeGreaterThan(l[0].min[0]);
    }
    // The breaks, a stride and shorter than the buggy's wheelbase (the user, 2026-11-27), and the rails
    // through them: 0.45 m wide, level with the lower lip, a step from the other.
    const rails = pieces('rail').sort((a, b) => a.min[2] - b.min[2]);
    expect(rails).toHaveLength(4);
    for (const [n, [a, b]] of [
      [groups[0].at(-1)!, groups[1][0]],
      [groups[1].at(-1)!, groups[2][0]],
    ].entries()) {
      expect(b.min[2] - a.max[2]).toBeCloseTo(0.98, 9);
      expect(b.min[2] - a.max[2]).toBeLessThan(ROVER.A);
      expect(Math.abs(a.max[1] - b.max[1])).toBeLessThan(STEP_H);
      for (const [k, r] of rails.slice(2 * n, 2 * n + 2).entries()) {
        expect(r.min[2]).toBeCloseTo(a.max[2], 9);
        expect(r.max[2]).toBeCloseTo(b.min[2], 9);
        expect(r.max[0] - r.min[0]).toBeCloseTo(0.45, 9);
        expect((r.min[0] + r.max[0]) / 2).toBeCloseTo(WING.rails[k], 9);
        expect(r.max[1]).toBe(Math.min(a.max[1], b.max[1]));
        for (const p of [a, b]) {
          expect(r.min[0]).toBeGreaterThan(p.min[0] + 0.4);
          expect(r.max[0]).toBeLessThan(p.max[0] - 0.4);
        }
      }
    }
    // Free of the sand: no bank under it, every row as thin as the wing, 0.6 m at most (the user, 2026-11-26).
    for (const p of rows) {
      expect(p.max[1] - p.min[1], `row at z ${p.min[2]}`).toBeLessThanOrEqual(0.6 + 1e-9);
      expect(p.max[1] - p.min[1], `row at z ${p.min[2]}`).toBeGreaterThanOrEqual(0.15 - 1e-9);
    }
    // The outline is the map's: every row between its two edges at its span, less its shear.
    for (const l of [WING.lead, WING.trail]) {
      expect(l[0][1]).toBe(0);
      expect(l.at(-1)).toEqual([54, 47.5]);
    }
  });

  it('has an engine fallen on the sand beside the wreck near the waterline, askew, not walked through, and one awash in the lagoon off the tail', () => {
    const [[x, z, r, l, skew], [x2, z2]] = ENGINES;
    const strips = pieces('fallen').sort((a, b) => a.min[0] - b.min[0]);
    expect(strips).toHaveLength(6);
    expect(x - FRAME.shore).toBeLessThan(10);
    expect(z - MID).toBeGreaterThan(HULL.r + 10);
    // 15 m of it along x and 12 m along z: 19 m long at 38 degrees.
    expect(strips.at(-1)!.max[0] - strips[0].min[0]).toBeCloseTo(l * 0.788, 0);
    expect(skew).toBeCloseTo(Math.tan((38 * Math.PI) / 180), 2);
    for (const [k, p] of strips.entries()) {
      expect((p.min[2] + p.max[2]) / 2).toBeCloseTo(z + skew * ((p.min[0] + p.max[0]) / 2 - x), 9);
      expect(p.max[2] - p.min[2]).toBeCloseTo(2 * r + 0.4, 9);
      expect(p.max[1] - ground(world, p.min[0], p.min[2])).toBeGreaterThan(3);
      expect(k === 0 || p.min[0] === strips[k - 1].max[0]).toBe(true);
    }
    // Run at from the camp's side and from the hull's: stopped by it.
    for (const [from, yaw] of [
      [z + 8, NORTH],
      [z - 8, SOUTH],
    ]) {
      const s = red().put(x, ground(world, x, from), from, yaw);
      s.run(180, KEY.FORWARD | KEY.SPRINT, yaw);
      expect(Math.abs(s.p.z - z)).toBeGreaterThan(r);
      expect((s.p.z - z) * (from - z)).toBeGreaterThan(0);
    }
    expect(x2).toBeLessThan(HULL.sections[0][0]);
    expect(ground(world, x2, z2)).toBeLessThan(DEPTH - 1);
    expect(pieces('engine')[0].max[1]).toBeGreaterThan(1);
  });
});
