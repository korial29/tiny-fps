import { expect, it } from 'vitest';
import { discReach, discBladesAt, discFold, discOpen, discVertices, drawDisc } from './disc';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { Verts } from '../verts';
import { DISC_SCALE, DISC_DRAW, DISC_OPEN } from './data/disc';
import { DISC_BLADE } from './model/constants';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const drawn = (lod: 0 | 1 | 2, open?: number) => {
  const out: number[] = [];
  drawDisc(out, [0, 0, 0], X, Y, Z, lod, open);
  return out;
};
/** The farthest a vertex of `v` from `from` on is from the hub, in the disc's plane. */
const reach = (v: number[], from = 0) => {
  let far = 0;
  for (let i = from; i < v.length; i += STRIDE) {
    far = Math.max(far, Math.hypot(v[i], v[i + 1]));
  }
  return far;
};
/** The blades' tips and the collars' rim from the hub, as built (the model stretches the disc). */
const TIP = reach(discVertices(2), discBladesAt(2));
const RIM = reach(discVertices(2).slice(0, discBladesAt(2)));

it.each([0, 1, 2] as const)('keeps the six blades last in the disc (lod %i)', lod => {
  const v = discVertices(lod);
  const at = discBladesAt(lod);
  expect(v.length - at).toBe(6 * 6 * DISC_BLADE.steps[lod] * 3 * STRIDE);
  // Before them the hub, its rings and the collars, all within the collars' radius; the blades
  // reach the tips.
  expect(reach(v.slice(0, at))).toBeLessThan(0.45 * TIP);
  expect(reach(v, at)).toBeGreaterThan(0.9 * TIP);
  expect(TIP).toBeGreaterThan((DISC_BLADE.root + DISC_BLADE.reach) * DISC_SCALE);
  // Each blade starts at its collar: no blade triangle was left among the hub's.
  for (let i = at; i < v.length; i += 3 * STRIDE) {
    const far = Math.max(
      ...[0, 1, 2].map(k => Math.hypot(v[i + k * STRIDE], v[i + k * STRIDE + 1])),
    );
    expect(far).toBeGreaterThan(0.7 * RIM);
  }
});

it('draws the open disc as it is built, at a place and in a frame', () => {
  expect(drawn(1)).toEqual(discVertices(1));
  expect(drawn(1, 1)).toEqual(discVertices(1));
  // Into the frame's typed store as into an array.
  const frame = new Verts();
  drawDisc(frame, [1, 2, 3], Y, Z, X, 1, 0.5);
  const list: number[] = [];
  drawDisc(list, [1, 2, 3], Y, Z, X, 1, 0.5);
  expect(frame.slice(0, frame.length)).toEqual(list);
  expect(list).toHaveLength(discVertices(1).length);
});

it.each([0, 1, 2] as const)('folds the blades in to the rim of the hub (lod %i)', lod => {
  const at = discBladesAt(lod);
  const [open, folded] = [drawn(lod, 1), drawn(lod, 0)];
  // The hub and the collars do not move.
  expect(folded.slice(0, at)).toEqual(open.slice(0, at));
  expect(reach(open, at)).toBeGreaterThan(0.9 * TIP);
  expect(reach(folded, at)).toBeLessThan(RIM);
  // Folded they lie under the hub's face, and their normals are still unit.
  for (let i = at; i < folded.length; i += STRIDE) {
    expect(folded[i + 2]).toBeLessThan(0.006 * DISC_SCALE);
    expect(Math.hypot(folded[i + 3], folded[i + 4], folded[i + 5])).toBeCloseTo(1, 3);
  }
  // Half out, in between.
  const half = reach(drawn(lod, 0.5), at);
  expect(half).toBeGreaterThan(1.3 * RIM);
  expect(half).toBeLessThan(0.8 * TIP);
});

it('slides each tip out along the blade’s own curve', () => {
  const { root, reach: length, sweep, bend } = DISC_BLADE;
  for (const open of [0, 0.25, 0.5, 0.75, 1]) {
    const [c, s, size] = discFold(open);
    // The tip's radius, and how far along the blade that radius is: its angle there is the tip's
    // own less the turn.
    const r = size * (root + length);
    const u = (r - root) / length;
    expect(Math.atan2(s, c)).toBeCloseTo(sweep * (1 - u ** bend), 6);
  }
  expect(discFold(1)).toEqual([1, 0, 1]);
  // The turn is back toward each blade's root: against the sweep, which runs clockwise in the
  // disc's own frame (its y is down the model's).
  const at = discBladesAt(2);
  const [open, half] = [drawn(2, 1), drawn(2, 0.5)];
  let tip = at;
  for (let i = at; i < at + 36 * DISC_BLADE.steps[2] * STRIDE; i += STRIDE) {
    if (Math.hypot(open[i], open[i + 1]) > Math.hypot(open[tip], open[tip + 1])) {
      tip = i;
    }
  }
  const turned = open[tip] * half[tip + 1] - open[tip + 1] * half[tip];
  expect(turned).toBeGreaterThan(0);
});

it('unfolds quickly once the disc is up, a little past the stops, and settles', () => {
  expect(discOpen(0)).toBe(0);
  expect(discOpen(DISC_OPEN.at)).toBe(0);
  const end = DISC_OPEN.at + DISC_OPEN.over;
  expect(end).toBeLessThan(0.7);
  expect(discOpen(end)).toBe(1);
  expect(discOpen(60)).toBe(1);
  let [last, most] = [0, 0];
  for (let t = DISC_OPEN.at; t <= end; t += DISC_OPEN.over / 50) {
    const k = discOpen(t);
    most = Math.max(most, k);
    // Out all the way without a step back, but the settling from the overshoot.
    expect(k).toBeGreaterThan(last < 1 ? last - 1e-9 : 1 - 1e-9);
    last = k;
  }
  expect(most).toBeGreaterThan(1.02);
  expect(most).toBeLessThan(1.06);
});

it('takes the disc at the hip first, and unfolds it only once the arm is up', () => {
  expect(discReach(0)).toBe(0);
  expect(discReach(DISC_DRAW.grab)).toBe(1);
  expect(discReach(DISC_DRAW.up)).toBe(0);
  expect(discReach(60)).toBe(0);
  expect(discReach(DISC_DRAW.grab / 2)).toBeCloseTo(0.5);
  expect(DISC_OPEN.at).toBeGreaterThanOrEqual(DISC_DRAW.up);
  expect(discOpen(DISC_DRAW.up)).toBe(0);
});
