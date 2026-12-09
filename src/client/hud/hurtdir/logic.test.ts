import { describe, expect, it } from 'vitest';
import { ARCS, FADE } from './data';
import { apart, bearing, createArcs } from './logic';

describe('bearing', () => {
  it('puts a foe ahead at the top, to the right at 90, behind at 180, to the left at -90', () => {
    // Yaw 0 faces -z; the foe stands 10 m off the origin.
    expect(bearing(0, 0, 0, 0, -10)).toBeCloseTo(0);
    expect(bearing(0, 0, 0, 10, 0)).toBeCloseTo(90);
    expect(Math.abs(bearing(0, 0, 0, 0, 10))).toBeCloseTo(180);
    expect(bearing(0, 0, 0, -10, 0)).toBeCloseTo(-90);
  });

  it('turns with the look: a positive yaw turns left, so a foe at -z drifts to the right', () => {
    expect(bearing(0, 0, Math.PI / 2, 0, -10)).toBeCloseTo(90);
    // Facing +x (yaw -90 degrees), a foe at +x is ahead.
    expect(bearing(0, 0, -Math.PI / 2, 10, 0)).toBeCloseTo(0);
  });

  it('is measured from the own position', () => {
    expect(bearing(5, 5, 0, 5, -5)).toBeCloseTo(0);
  });
});

describe('apart', () => {
  it('wraps round 180', () => {
    expect(apart(170, -170)).toBe(20);
    expect(apart(-10, 10)).toBe(20);
  });
});

describe('arcs', () => {
  const live = (s: ReturnType<typeof createArcs>) => s.arcs.filter(a => a.age < FADE);

  it('refreshes the arc within 20 degrees and adds one beyond', () => {
    const s = createArcs();
    s.hit(0, -10, 0, 0, 0);
    s.tick(0.5);
    // 10 degrees off: same arc, back to age 0, at the new point.
    s.hit(Math.sin(Math.PI / 18) * 10, -Math.cos(Math.PI / 18) * 10, 0, 0, 0);
    expect(live(s)).toHaveLength(1);
    expect(live(s)[0].age).toBe(0);
    s.hit(10, 0, 0, 0, 0);
    expect(live(s)).toHaveLength(2);
  });

  it('compares the directions as they are now, after the player turned', () => {
    const s = createArcs();
    s.hit(0, -10, 0, 0, 0);
    // The player has turned right; the old foe now sits at -90, a new one at 90 is another arc.
    s.hit(10, 0, 0, 0, -Math.PI / 2);
    expect(live(s)).toHaveLength(2);
  });

  it('fades out after FADE seconds and clears', () => {
    const s = createArcs();
    s.hit(0, -10, 0, 0, 0);
    s.tick(FADE - 0.1);
    expect(live(s)).toHaveLength(1);
    s.tick(0.2);
    expect(live(s)).toHaveLength(0);
    s.hit(0, -10, 0, 0, 0);
    s.clear();
    expect(live(s)).toHaveLength(0);
  });

  it('replaces the oldest when all the slots are taken', () => {
    const s = createArcs();
    for (let i = 0; i < ARCS; i++) {
      s.hit(Math.sin(i * 1.5) * 10, -Math.cos(i * 1.5) * 10, 0, 0, 0);
      s.tick(0.1);
    }
    s.hit(0, 10, 0, 0, 0);
    expect(live(s)).toHaveLength(ARCS);
    expect(live(s).filter(a => a.age == 0)).toHaveLength(1);
  });
});
