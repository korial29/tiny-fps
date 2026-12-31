// The special attacks of the guards' chief on the page: his moves and what flies, by the clock run between two snapshots.
import { afterEach, describe, expect, it } from 'vitest';
import { CRESCENT, SLAM, SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import {
  crescentAt,
  flightOf,
  flown,
  lengthOf,
  opensAt,
  ringAt,
} from '../../../shared/caves/chief/state';
import type { Duel } from '../../../shared/caves/chief/state';
import { ROOFTOPS } from '../../../shared/map';
import { build } from '../../../shared/world';
import { fakeGl } from '../../../../test/fake-gl';
import { STILL } from '../../../shared/physics';
import { attackOn, specialOn } from '../attack';
import { setGuards } from '../state';
import { special, tellDuel } from './clock';
import { chargeAt, lightAt } from './blade';
import { bursts } from './bursts';
import { him } from './him';
import { specialLights } from './lights';
import { SHADERS } from '../going/glsl';
import { shadersOf } from './glsl';
import { createSpecials } from './pass';

const duel = (over: Partial<Duel> = {}): Duel => ({
  ...{ hp: 50, of: 100, act: 0, t: 0, low: false, rings: [], blades: [] },
  ...over,
});
afterEach(() => {
  tellDuel(undefined, 0);
  setGuards();
});

describe('the clock', () => {
  it('goes on between two snapshots and is over with the fight', () => {
    tellDuel(duel({ act: SPECIAL.SLAM, t: 10 }), 0.016);
    expect(special()).toMatchObject({ act: SPECIAL.SLAM, t: 10 });
    tellDuel(duel({ act: SPECIAL.SLAM, t: 10 }), 0.05);
    expect(special().t).toBeCloseTo(13);
    tellDuel(duel({ act: SPECIAL.WHIRL, t: 2 }), 0.016);
    expect(special().t).toBe(2);
    tellDuel(undefined, 0.016);
    expect(special().act).toBe(0);
  });
});

describe('his moves', () => {
  it('go by their own seconds, a kind each, and are over with the attack', () => {
    const kinds = [SPECIAL.SLAM, SPECIAL.CRESCENT, SPECIAL.WHIRL].map(act => {
      for (const low of [false, true]) {
        const end = lengthOf(act, low);
        expect(specialOn(act, end, low)).toMatchObject({ at: 1, low });
        expect(specialOn(act, 30, low)!.t).toBeCloseTo(0.5);
        const a = specialOn(act, opensAt(act, low), low)!;
        expect(a.at).toBeCloseTo(a.strike);
      }
      return specialOn(act, 0, false)!.kind;
    });
    expect(kinds).toEqual(['slam', 'crescent', 'whirl']);
    expect(specialOn(SPECIAL.NONE, 5, false)).toBeUndefined();
  });

  it('are the chief’s alone', () => {
    setGuards([3, 4], [4]);
    tellDuel(duel({ act: SPECIAL.CRESCENT, t: 20 }), 0);
    const p = {
      ...STILL,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      yaw: 0,
      pitch: 0,
      ground: true,
      halberd: true,
      wield: true,
    };
    expect(attackOn(undefined, { ...p, id: 4 }, 0)?.kind).toBe('crescent');
    expect(attackOn(undefined, { ...p, id: 3 }, 0)).toBeUndefined();
  });
});

describe('his blade', () => {
  it('charges through a warning, lets go at the blow, and is nearly out while he is out of breath', () => {
    for (const [act, at] of [
      [SPECIAL.SLAM, SLAM.strike],
      [SPECIAL.CRESCENT, CRESCENT.warn],
    ]) {
      expect(chargeAt(act, 0, false)).toBe(0);
      expect(chargeAt(act, at - 1, false)).toBe(1);
      expect(chargeAt(act, at + 30, false)).toBe(0);
    }
    expect(chargeAt(SPECIAL.SLAM, SLAM.strike + SLAM.gap - 1, true)).toBe(1);
    expect(chargeAt(SPECIAL.NONE, 10, false)).toBe(0);
    const over = WHIRL.warn + WHIRL.ticks;
    expect(lightAt(SPECIAL.WHIRL, over - 1)).toBe(1);
    for (let t = over + 10; t < over + WHIRL.after - 16; t++) {
      expect(lightAt(SPECIAL.WHIRL, t)).toBeLessThan(0.5);
    }
    expect(lightAt(SPECIAL.WHIRL, over + WHIRL.after)).toBe(1);
  });
});

describe('the programs', () => {
  it('have his teleport out of the caves only where it is given (going/), the palace none of it', () => {
    const [plain, leaving] = [shadersOf(), shadersOf(SHADERS)];
    for (const of of ['wave', 'flat', 'bit'] as const) {
      plain[of].forEach((text, i) => {
        expect(text).not.toMatch(/undefined|inward/);
        expect(leaving[of][i]).not.toContain('undefined');
        expect(leaving[of][i].length).toBeGreaterThan(text.length);
      });
    }
  });
});

describe('what flies', () => {
  const made = (layers = 2) => {
    const { gl, seen } = fakeGl();
    const pass = createSpecials(gl, build(ROOFTOPS), { layers, art: undefined });
    pass.setup();
    const draw = () => {
      [seen.draws, seen.vertices, seen.uses] = [0, 0, 0];
      return pass.draw(new Float32Array(16), [0, 1.6, 9], [], 0, false);
    };
    // The first makes the driver's pipelines.
    draw();
    return { seen, draw };
  };
  const ring = (t: number) => ({ ...ringAt({ x: 5, y: 1, z: 5 }), t });
  const blade = (t: number, back = false) => ({
    ...crescentAt({ x: 0, y: 1, z: 0 }, 0, back),
    t,
  });

  it('asks nothing of GL without any', () => {
    const { seen, draw } = made();
    for (const d of [undefined, duel(), duel({ act: SPECIAL.SLAM, t: 20 })]) {
      tellDuel(d, 0);
      expect(draw()).toBe(false);
      expect(seen.uses).toBe(0);
    }
    expect(specialLights()).toHaveLength(0);
  });

  it('is there at once for a page that comes in the middle, and costs little at the most', () => {
    const { seen, draw } = made();
    tellDuel(duel({ rings: [ring(60), ring(9)], blades: [blade(60), blade(12)] }), 0);
    him.seen = true;
    expect(draw()).toBe(true);
    expect(specialLights().length).toBeLessThanOrEqual(2);
    tellDuel(
      duel({
        act: SPECIAL.WHIRL,
        t: 90,
        rings: [ring(60), ring(9)],
        blades: [blade(60), blade(12)],
      }),
      0,
    );
    him.seen = true;
    draw();
    expect(seen.draws).toBeLessThanOrEqual(30);
    expect(seen.vertices).toBeLessThan(60000);
  });

  it('bursts where a crescent sent back meets him, not one that has flown its way or turned', () => {
    bursts.forEach(b => (b.t = Infinity));
    tellDuel(duel({ blades: [blade(20)] }), 0);
    tellDuel(duel({ blades: [blade(1, true)] }), 0.016);
    expect(bursts.some(b => b.t < 1)).toBe(false);
    tellDuel(duel({ blades: [blade(20, true)] }), 0.016);
    tellDuel(duel(), 0.016);
    const [b] = bursts.filter(o => o.t < 1);
    expect(b.gold).toBe(true);
    expect(b.z).toBeCloseTo(-flown(20, true), 0);
    bursts.forEach(o => (o.t = Infinity));
    tellDuel(duel({ blades: [blade(flightOf(false) - 1)] }), 0);
    tellDuel(duel(), 0.016);
    expect(bursts.some(o => o.t < 1)).toBe(false);
  });
});
