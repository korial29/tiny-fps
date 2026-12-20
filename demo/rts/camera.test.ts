import { describe, expect, it } from 'vitest';
import { eyeOf, pan, pitchOf, tilt, zoom } from './camera';
import { HIGH, LOW, PITCH } from './data';

describe('the tactics camera', () => {
  it('stands behind and over its target, looking down at it', () => {
    const c = { x: 0, y: 10, z: 0, yaw: 0, h: 30 };
    const { pov, pitch } = eyeOf(c);
    // Yaw 0 faces -z: the eye is on +z, 30 m up.
    expect(pov[1]).toBeCloseTo(40);
    expect(pov[2]).toBeGreaterThan(0);
    expect(pov[0]).toBeCloseTo(0);
    // The ray down the look meets the target.
    expect(Math.tan(-pitch) * pov[2]).toBeCloseTo(30);
  });

  it('keeps zoom, pitch and pan within their bounds', () => {
    const c = { x: 0, y: 0, z: 0, yaw: Math.PI / 2, h: 40 };
    zoom(c, 100);
    expect(c.h).toBe(HIGH);
    zoom(c, 0.001);
    expect(c.h).toBe(LOW);
    tilt(c, 10);
    expect(pitchOf(c)).toBe(PITCH[1]);
    // Yaw π/2 faces -x: ahead is -x.
    pan(c, 0, 5, { x0: -3, z0: -3, x1: 3, z1: 3 });
    expect(c.x).toBe(-3);
    expect(c.z).toBeCloseTo(0);
  });
});
