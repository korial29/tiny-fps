// The teleport of the guards' chief (docs/CAVES.md "He gets away"): all by the scene's clock, nothing of it before, after nor elsewhere.
import { afterEach, describe, expect, it } from 'vitest';
import { fakeGl } from '../../../../test/fake-gl';
import { SCENE_TICKS } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { ROOFTOPS } from '../../../shared/map';
import { build } from '../../../shared/world';
import { CHARGE, VANISH } from '../../caves/cast/escape.data';
import { STRIDE } from '../../mesh';
import { ID } from '../../render/store';
import type { Draw } from '../../render/store';
import { VERT } from '../../render/shader/vert';
import { Verts } from '../../verts';
import { GOING } from '../data/going';
import { SPECIALS as S } from '../specials/data';
import { createSpecials } from '../specials/pass';
import { grids } from '../specials/shape';
import { FOLD_GLSL, foldIn } from './fold';
import {
  beat,
  drawnIn,
  drunk,
  folded,
  gathered,
  going,
  goingLight,
  seenGoing,
  tellGoing,
} from './state';

const END = SCENE_TICKS.escape / TICK_HZ - VANISH;
const strong = (t: number) => goingLight(t, 0, 0, 0, 0)?.color[0] ?? 0;
afterEach(() => void (going.on = false));

describe('its clock', () => {
  it('has the field gather from CHARGE to VANISH, and all of it gone before the scene is over', () => {
    expect(VANISH - CHARGE).toBeCloseTo(GOING.gathers);
    expect(GOING.over).toBeLessThan(END);
    expect([seenGoing(-1.01), seenGoing(-0.9), seenGoing(1.2), seenGoing(END)]).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it('quickens, and folds him wholly, in the last 0.1 to 0.15 s alone', () => {
    expect(drawnIn(-0.1) - drawnIn(-0.3)).toBeGreaterThan(1.5 * (drawnIn(-0.7) - drawnIn(-0.9)));
    expect([gathered(-1), gathered(0)]).toEqual([0, 1]);
    expect([folded(-0.15), folded(0)]).toEqual([0, 1]);
    expect(folded(-0.1)).toBeGreaterThan(0);
  });

  it('has its light grow, burst once as he is gone, and die away; none before nor after', () => {
    expect(strong(-0.2)).toBeGreaterThan(1.8 * strong(-0.6));
    expect(strong(0)).toBeGreaterThan(3 * strong(-0.2));
    for (let t = 0; t < GOING.over; t += 0.02) {
      expect(strong(t + 0.02), `${t}`).toBeLessThan(strong(t));
    }
    expect(strong(0.1)).toBeLessThan(strong(0) / 2);
    expect(strong(1)).toBeLessThan(0.1);
    expect([strong(-1.1), strong(END)]).toEqual([0, 0]);
  });

  it('beats, but never strobes: under a fifth of its light, three times a second at the most', () => {
    let [last, turns] = [beat(-1), 0];
    let up = true;
    for (let t = -1; t < 0; t += 1 / 240) {
      const now = beat(t);
      expect(Math.abs(now - 1)).toBeLessThan(0.2);
      if (now > last !== up) {
        [up, turns] = [now > last, turns + 1];
      }
      last = now;
    }
    expect(turns).toBeLessThanOrEqual(6);
  });

  it('drinks some of the daylight, never most of it, and gives it back at the burst', () => {
    expect(drunk(-0.2)).toBeGreaterThan(drunk(-0.8));
    expect(drunk(-0.2)).toBeLessThan(0.5);
    expect([drunk(-1), drunk(0), drunk(1)]).toEqual([0, 0, 0]);
  });
});

describe('him, folded', () => {
  const heart = [2, 1, -3];
  const at = () => {
    const v = new Verts();
    const rest = Array.from({ length: STRIDE - 3 }, () => 5);
    v.push(...[9, 9, 9], ...rest);
    v.push(...[2.5, 2, -3.5], ...rest);
    const piece = (): Draw => ({ m: { first: 0, count: 3 }, q: ID, t: [0, 0, 0], k: 1 });
    return { v, pieces: [piece(), piece()] };
  };

  it('is left as he is until then, and all but him always', () => {
    const [was, { v, pieces }] = [at(), at()];
    foldIn(v, STRIDE, pieces, 1, heart, 0);
    expect(v.a).toEqual(was.v.a);
    expect(pieces[1].o).toBeUndefined();
    foldIn(v, STRIDE, pieces, 1, heart, 1);
    expect(v.slice(0, STRIDE)).toEqual(was.v.slice(0, STRIDE));
    expect(pieces[0].o).toBeUndefined();
  });

  it('comes to one point, his width before his height, his colours as they were', () => {
    const { v, pieces } = at();
    foldIn(v, STRIDE, pieces, 1, heart, 0.5);
    expect(v.slice(STRIDE, STRIDE + 4)).toEqual([2.25, 1.75, -3.25, 5]);
    expect([...pieces[1].o!]).toEqual([...heart, 0.5]);
    foldIn(v, STRIDE, pieces, 1, heart, 1);
    expect(v.slice(STRIDE, STRIDE + 3)).toEqual(heart);
  });

  it('is folded by the shader where a map brings the code, and nowhere else', () => {
    expect(FOLD_GLSL).toContain('#define FOLD\n');
    expect(VERT).toContain('#ifdef FOLD\nfold();\n#endif');
    expect(VERT).not.toContain('Fd');
  });
});

describe('what is drawn of it', () => {
  it('costs little, is forgotten once drawn, and asks nothing of GL the rest of the time', () => {
    const { gl, seen } = fakeGl();
    const pass = createSpecials(gl, build(ROOFTOPS), { layers: 2, art: undefined });
    pass.setup();
    const draw = () => {
      [seen.draws, seen.vertices, seen.uses] = [0, 0, 0];
      return pass.draw(new Float32Array(16), [0, 1.6, 4], [], 0, false);
    };
    // The first makes the driver's pipelines.
    draw();
    for (let t = -0.99; t < GOING.over; t += 0.05) {
      tellGoing(t, 0, 0, 0);
      expect(draw(), `${t}`).toBe(true);
      expect(seen.draws).toBeLessThanOrEqual(8);
      expect(seen.vertices).toBeLessThan(6000);
      expect(draw()).toBe(false);
    }
    for (const t of [-1.2, END]) {
      tellGoing(t, 0, 0, 0);
      expect(draw()).toBe(false);
      expect(seen.uses).toBe(0);
    }
  });

  it('has a row of the crescent’s grid an arc, where the shader takes them', () => {
    expect(grids().ring).toBe(6 * S.ring.sides * (S.ring.rows + 2));
    expect(grids().blade).toBe(6 * S.blade.n * S.blade.rows);
  });
});
