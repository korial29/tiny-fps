import { describe, expect, it } from 'vitest';
import { CHARGE_TICKS } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { JOINT as J, rest, solve, turn } from '../rig';
import { STRIDE, dot } from '../mesh';
import { bowView, pulled, SIGHT, strain } from './view';
import { STRAIN, SWAY, VIEW } from './data/view';
import { bowSight, rested } from './bow';
import { YUMI } from './data/bow';

describe('the yumi in the own view', () => {
  it('puts the sight bead on the look at full draw', () => {
    const me = { charge: CHARGE_TICKS, mag: 1 } as PlayerState;
    const end: [number, number, number] = [0, 0, VIEW.zero];
    const v = bowView(rest(), me, [0, 0, 0], x => x, end, 1, 1, [0, 0]);
    expect(v.sight).toBe(SIGHT);
    const [r, u, f] = v.axes;
    // Camera space (right, up, forward) with the eye at the origin: the bead is on the axis.
    const bead = [0, 1, 2].map(i => v.at[i] + SIGHT[0] * r[i] + SIGHT[1] * u[i] + SIGHT[2] * f[i]);
    expect(bead[0]).toBeCloseTo(0, 2);
    expect(bead[1]).toBeCloseTo(0, 2);
    expect(bead[2]).toBeGreaterThan(0.3);
  });

  it('draws the bow at its own size at most', () => {
    expect(VIEW.size).toBeLessThanOrEqual(1);
  });

  it('keeps the sight to a few hundred vertices at the nearest level of detail', () => {
    const n = bowSight(2, SIGHT, VIEW.size).length / STRIDE;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(1000);
  });

  const full = { charge: CHARGE_TICKS, mag: 1 } as PlayerState;
  const end: [number, number, number] = [0, 0, VIEW.zero];
  const view = (me: PlayerState, stride?: { phase: number; amp: number; clock: number }) =>
    bowView(rest(), me, [0, 0, 0], x => x, end, 1, 1, [0, 0], stride);

  it('rests the arrow on the bow hand at full draw, its nock on the anchor', () => {
    const v = view(full);
    const nock = v.arrow!.at;
    // Across and up it is on the anchor; along the arrow it is within the string's 6 cm of slack
    // (the bow's reach is a little shorter than the pull).
    expect(nock[0]).toBeCloseTo(VIEW.anchor[0], 2);
    expect(nock[1]).toBeCloseTo(VIEW.anchor[1], 2);
    expect(Math.abs(nock[2] - VIEW.anchor[2])).toBeLessThan(0.07);
    // The nock is YUMI.nock above the grip along the bow's up (at VIEW.size), so the arrow clears the fist.
    const up = v.axes[1];
    const d = [0, 1, 2].map(i => nock[i] - v.at[i]);
    expect(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]).toBeCloseTo(YUMI.nock * VIEW.size, 3);
  });

  it('points the drawn arrow at the look', () => {
    const v = view(full);
    const [x, y, z] = v.tip;
    // Its head is a few centimetres past the grip, toward the look, not out under it.
    expect(z - v.at[2]).toBeGreaterThan(0.02);
    expect(z - v.at[2]).toBeLessThan(0.15);
    expect(Math.hypot(x, y) / z).toBeLessThan(0.4);
  });

  it('sways the bow with the stride, less when raised, and not at all without one', () => {
    const low = { charge: 0, mag: 1 } as PlayerState;
    const move = (me: PlayerState) => {
      const [a, b] = [0.25, 0.75].map(phase => view(me, { phase, amp: 1, clock: 0 }).at);
      return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    };
    expect(move(low)).toBeGreaterThan(0.01);
    expect(move(full)).toBeGreaterThan(0);
    expect(move(full)).toBeLessThan(move(low));
    const still = view(low, { phase: 0.3, amp: 0, clock: 0 });
    expect(still.at).toEqual(view(low).at);
  });

  it('keeps the right elbow right of the eye and below it through the whole draw', () => {
    for (let c = 0; c <= CHARGE_TICKS; c++) {
      const q = rest();
      // The eye a little above the head joint, in the rig's own space.
      const head = solve(q).pos[J.HEAD];
      const eye: [number, number, number] = [head[0], head[1] + 0.1, head[2]];
      // Camera space (right, up, forward) as the own view maps it facing -z, the rig's way: mapped
      // as is, the view looked back over the rig's shoulder.
      bowView(
        q,
        { charge: c, mag: 1 } as PlayerState,
        eye,
        ([a, b, f]) => [a, b, -f],
        end,
        1,
        1,
        [0, 0],
      );
      const elbow = solve(q).pos[J.ARM_R + 1];
      // Right of the eye to mid-draw (it went left there); it only comes to the eye's line near the
      // anchor, the hand at the jaw. With the forearm behind the hand along the arrow (ALONG), it
      // may come within a centimetre of the eye's line from mid-draw.
      // As the bow comes up (2026-12-10) it may pass under the eye, out of the view: more than 60
      // degrees below the look.
      const [x, y, ahead] = [elbow[0] - eye[0], elbow[1] - eye[1], eye[2] - elbow[2]];
      const unseen = Math.atan2(-y, ahead) > Math.PI / 3;
      expect(unseen || x > (pulled(c) < 0.6 ? -0.01 : -0.05)).toBe(true);
      expect(y).toBeLessThan(0);
    }
  });

  it('lays the draw hand along the arrow, its back square to the bow, through the draw', () => {
    // The user, 2026-12-09: the hand was turned to the screen. The fingers run along the arrow
    // and the back of the hand faces out of the bow's plane, within 15 degrees, nocked or laying.
    const cos = Math.cos((15 * Math.PI) / 180);
    for (const me of [
      { charge: 0, mag: 1 },
      { charge: 20, mag: 1 },
      { charge: CHARGE_TICKS, mag: 1 },
      { charge: 0, mag: 0, reload: 2 },
    ]) {
      const q = rest();
      const v = bowView(q, me as PlayerState, [0, 1.7, 0], x => x, end, 1, 1, [0, 0]);
      const r = solve(q).rot[J.HAND_R];
      expect(dot(turn(r, [0, -1, 0]), v.axes[2])).toBeGreaterThan(cos);
      expect(Math.abs(dot(turn(r, [1, 0, 0]), v.axes[0]))).toBeGreaterThan(cos);
    }
  });

  it('keeps the first-person stride sway small', () => {
    // The user, 2026-12-09: the sway of the bow while running was too wide; it is a fifth of the old one.
    expect(SWAY.across).toBeLessThanOrEqual(0.007);
    expect(SWAY.down).toBeLessThanOrEqual(0.006);
    expect(SWAY.ahead).toBeLessThanOrEqual(0.003);
    expect(SWAY.roll).toBeLessThanOrEqual(0.02);
    expect(SWAY.nod).toBeLessThanOrEqual(0.013);
  });

  it('carries the bow with the left hand while it is taken out', () => {
    const low = { charge: 0, mag: 1 } as PlayerState;
    const [a, b] = [1, 0.5].map(take => {
      const q = rest();
      const v = bowView(q, low, [0, 0, 0], x => x, end, take, 1, [0, 0]);
      return { v, hand: solve(q).pos[J.HAND_L] };
    });
    expect(b.v.at).not.toEqual(a.v.at);
    // The bow keeps its distance from the hand: it moved with it.
    const gap = (o: typeof a) =>
      Math.hypot(...([0, 1, 2].map(i => o.v.at[i] - o.hand[i]) as number[]));
    expect(gap(b)).toBeCloseTo(gap(a), 4);
    // With take 1 the view is the same whatever the pose it starts from.
    expect(bowView(rest(), low, [0, 0, 0], x => x, end, 1, 1, [0, 0]).at).toEqual(a.v.at);
  });

  it('rests the arrow against the right of the limb', () => {
    const [x, , z] = rested(0.5);
    expect(x).toBeGreaterThan(0);
    expect(z).toBeLessThan(0);
    // It passes YUMI.side right of the grip at the grip's own height along the heading.
    expect(x * (0.5 / -z)).toBeCloseTo(YUMI.side, 6);
  });

  it('strains not at all at rest and within the amplitudes at full effort', () => {
    const k = 1 + STRAIN.tremor;
    for (let t = 0; t < 20; t += 0.37) {
      const none = strain(t, 0);
      expect(none.at[0]).toBeCloseTo(0, 9);
      expect(none.at[1]).toBeCloseTo(0, 9);
      expect(Math.abs(none.roll) + Math.abs(none.nod)).toBe(0);
      const s = strain(t, 1);
      expect(Math.abs(s.at[0])).toBeLessThanOrEqual(STRAIN.across * k + 1e-9);
      expect(Math.abs(s.at[1])).toBeLessThanOrEqual(STRAIN.down * k + 1e-9);
      expect(Math.abs(s.roll)).toBeLessThanOrEqual(STRAIN.roll * k + 1e-9);
      expect(Math.abs(s.nod)).toBeLessThanOrEqual(STRAIN.nod * k + 1e-9);
    }
  });
});
