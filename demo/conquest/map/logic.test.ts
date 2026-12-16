import { describe, expect, it } from 'vitest';
import { STAGES } from '../../../src/client/campaign/data';
import { begin, record } from '../../../src/client/campaign/state';
import type { Campaign } from '../../../src/client/campaign/state';
import { ROLE } from '../../../src/shared/kit';
import { DOT_CLEAR, DOT_GAP, H, LEGS, NODES, W, WALK_DELAY, WALK_SPEED } from './data';
import { dotsOf, leftAt, lengthOf, nodeStates, pointAt, walkAt, walkOf, walkTime } from './logic';

const steps = (c: Campaign, ...won: boolean[]) => won.reduce((k, w) => record(k, w), c);
const c0 = begin(ROLE.MARINE, 2);

describe('the map data', () => {
  it('has a node a stage and the palace, each leg joining two nodes in order', () => {
    expect(NODES).toHaveLength(STAGES.length + 1);
    expect(LEGS).toHaveLength(NODES.length - 1);
    LEGS.forEach((leg, i) => {
      expect(leg[0]).toEqual(NODES[i]);
      expect(leg[leg.length - 1]).toEqual(NODES[i + 1]);
    });
  });

  it('keeps every corner on the canvas', () => {
    for (const p of LEGS.flat()) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(W);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThan(H);
    }
  });
});

describe('nodeStates', () => {
  it('starts with the first stage to play and the rest locked', () => {
    expect(nodeStates(c0)).toEqual(['current', 'locked', 'locked', 'locked', 'locked']);
  });

  it('marks the stages won, then the next one, whatever the defeats', () => {
    expect(nodeStates(steps(c0, true, false, true))).toEqual([
      'won',
      'won',
      'current',
      'locked',
      'locked',
    ]);
  });

  it('keeps the palace locked once every stage is won', () => {
    expect(nodeStates(steps(c0, true, true, true, true))).toEqual([
      'won',
      'won',
      'won',
      'won',
      'locked',
    ]);
  });
});

describe('paths', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 40 },
  ];

  it('measures and walks a polyline, held at its ends', () => {
    expect(lengthOf(square)).toBe(70);
    expect(pointAt(square, 15)).toMatchObject({ x: 15, y: 0, dx: 1, dy: 0 });
    expect(pointAt(square, 50)).toMatchObject({ x: 30, y: 20, dx: 0, dy: 1 });
    expect(pointAt(square, -5)).toMatchObject({ x: 0, y: 0 });
    expect(pointAt(square, 99)).toMatchObject({ x: 30, y: 40 });
  });

  it('spreads the dots evenly, clear of both nodes', () => {
    for (const leg of LEGS) {
      const dots = dotsOf(leg);
      const len = lengthOf(leg);
      expect(dots.length).toBeGreaterThan(5);
      expect(dots[0].at).toBeCloseTo(DOT_CLEAR);
      expect(dots[dots.length - 1].at).toBeCloseTo(len - DOT_CLEAR);
      const gap = dots[1].at - dots[0].at;
      expect(gap).toBeGreaterThan(DOT_GAP - 1);
      expect(gap).toBeLessThan(DOT_GAP + 1);
      dots.forEach(d => expect(Number.isInteger(d.x) && Number.isInteger(d.y)).toBe(true));
    }
  });

  it('faces the way the path last went sideways', () => {
    expect(leftAt(square, 50)).toBe(false);
    const back = [...square, { x: 0, y: 40 }, { x: 0, y: 80 }];
    expect(leftAt(back, 90)).toBe(true);
    expect(leftAt(back, 130)).toBe(true);
  });
});

describe('walkOf', () => {
  it('walks the leg from the stage just won to the next', () => {
    expect(walkOf(steps(c0, true), true)).toBe(0);
    expect(walkOf(steps(c0, true, false, true), true)).toBe(1);
  });

  it('does not walk after a defeat, at the start, or with no stage left', () => {
    expect(walkOf(c0, true)).toBeUndefined();
    expect(walkOf(steps(c0, true), false)).toBeUndefined();
    expect(walkOf(steps(c0, true, true, true, true), true)).toBeUndefined();
    expect(walkOf({ ...steps(c0, true), lives: 0 }, true)).toBeUndefined();
  });
});

describe('walkAt', () => {
  const leg = LEGS[0];
  const len = lengthOf(leg);

  it('waits on the won node while the flag rises', () => {
    expect(walkAt(leg, 0)).toMatchObject({ ...NODES[0], walked: 0, moving: false, done: false });
    expect(walkAt(leg, WALK_DELAY)).toMatchObject({ walked: 0, moving: false });
  });

  it('walks at the set speed and arrives on the next node', () => {
    const mid = walkAt(leg, WALK_DELAY + 1);
    expect(mid.walked).toBeCloseTo(WALK_SPEED);
    expect(mid.moving).toBe(true);
    expect(walkTime(leg)).toBeCloseTo(WALK_DELAY + len / WALK_SPEED);
    expect(walkAt(leg, walkTime(leg) + 1)).toMatchObject({
      ...NODES[1],
      walked: len,
      moving: false,
      done: true,
    });
  });

  it('shows the dots behind the hero only', () => {
    const at = walkAt(leg, WALK_DELAY + 0.5);
    const shown = dotsOf(leg).filter(d => d.at <= at.walked);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(dotsOf(leg).length);
  });
});
