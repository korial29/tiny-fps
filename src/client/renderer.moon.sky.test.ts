// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ORBIT } from '../shared/constants/core';
import { MOON } from '../shared/moon';
import { ground } from '../shared/relief';
import { build } from '../shared/world';
import type { World } from '../shared/world';
import { createEffects } from './play/effects';
import { HEAVENS } from './moonscape';
import { FOG_LAYER, FOG_RISE, MAX_TINTS, createRenderer, decor, fogRef } from './render';
import { RING } from './render/buffers';
import { shaded } from '../../test/shaders';
import { ROOM, hooks, rig, set } from './renderer.moon.setup';

describe('createRenderer', () => {
  hooks();

  describe('atmosphere', () => {
    it('draws the moon’s globe past the relief from a little height, and fades the crater into it over the seam', () => {
      const ob = (w: World, y: number) => {
        const rd = createRenderer(rig.canvas, w);
        rig.calls.length = 0;
        rd.frame([80, y, 140], 0, 0, [], new Map(), createEffects(), []);
        return rig.calls.find(c => (c[1] as { u?: string } | undefined)?.u == 'Ob')!.slice(2);
      };
      const moon = build({ ...ROOM.def, relief: MOON.relief, seam: ORBIT.SEAM });
      expect(ob(moon, 2)).toEqual([0, 0, 0, 0]);
      // Over the rim: the globe at its own height, the relief's edge fading into it.
      const [globe, fade, edge] = ob(moon, 90) as number[];
      expect(globe * 1_737_400).toBeCloseTo(90, 0);
      expect([fade, edge]).toEqual([0, 1]);
      // While the crater fades, the globe is seen from the true height: the two move as one (the user, 2027-01-02).
      const fading = ob(moon, ORBIT.SEAM + ORBIT.FADE / 2) as number[];
      expect(fading[0] * 1_737_400).toBeCloseTo(ORBIT.SEAM + ORBIT.FADE / 2, 0);
      // In orbit: seen from kilometres up, the crater gone into it.
      const high = ob(moon, ORBIT.TOP - 60) as number[];
      expect(high[0] * 1_737_400).toBeGreaterThan(5_000);
      expect(high.slice(1, 3)).toEqual([1, 1]);
      // A map with no relief never has one.
      expect(ob(ROOM, ORBIT.SEAM + 300)).toEqual([0, 0, 0, 0]);
    });

    it('sends each frame’s vertices to the frame’s buffer, also after a footprint was stamped from the prints’ own', () => {
      const moon = build({ ...ROOM.def, relief: MOON.relief, scenery: 'moon' });
      const rd = createRenderer(rig.canvas, moon);
      const plant = { x: 2, y: ground(moon, 2, 2), z: 2, yaw: 0, side: 1, n: 0 };
      const body = { id: 1, plant, draw: () => {}, whirl: () => {}, chain: () => {} };
      // Every call since the renderer was made: what is bound outlives a frame.
      rig.calls.length = 0;
      let bound: unknown;
      let at = 0;
      /** A frame: the buffer bound for its first upload (its vertices), and whether it stamped a print. */
      const frame = () => {
        rd.frame([2, 3, 2], 0, 0, [], new Map(), createEffects(), [], body as never);
        let to: unknown;
        let sent = false;
        for (const c of rig.calls.slice(at)) {
          if (c[0] == 'bindBuffer') {
            bound = c[2];
          } else if (c[0] == 'bufferSubData' && !sent) {
            sent = true;
            to = bound;
          }
        }
        const stamped = rig.calls.slice(at).some(c => c[0] == 'drawArraysInstanced');
        at = rig.calls.length;
        return [to, stamped] as const;
      };
      frame();
      // The frame's buffers are taken in turn: frame n writes to the n-th modulo RING, each its own.
      const ring = Array.from({ length: RING }, () => frame());
      expect(ring.map(r => r[1])).toEqual(Array(RING).fill(false));
      const buffers = ring.map(r => r[0]);
      expect(new Set(buffers).size).toBe(RING);
      // A step: its print is stamped in this frame, from the prints' queue.
      plant.n = 1;
      expect(frame()).toEqual([buffers[0], true]);
      // The frame after it: its vertices still go to the frame's buffer, not into that queue, where
      // they do not fit and the bodies stayed as they were before the step.
      expect(frame()[0]).toBe(buffers[1]);
    });

    it('draws the moon’s stars in the sky, and its Earth wherever the eye is, at the same angle: they are infinitely far', async () => {
      const sn = (w: World) => {
        rig.calls.length = 0;
        createRenderer(rig.canvas, w, shaded(w.def));
        return rig.calls.find(c => (c[1] as { u?: string } | undefined)?.u == 'Sn')?.[2];
      };
      expect(sn(build(MOON))).toBe(1);
      expect(sn(ROOM)).toBe(0);
      const rd = createRenderer(rig.canvas, build(MOON), await decor(MOON));
      for (const eye of [
        [80, 2, 200],
        [-150, 600, 400],
      ] as [number, number, number][]) {
        rig.calls.length = 0;
        rd.frame(eye, 0, 0, [], new Map(), createEffects(), []);
        const moved = rig.calls.filter(
          c =>
            (c[1] as { u?: string } | undefined)?.u == 'R' &&
            [4, 5, 6].some(k => (c[2] as number[])[k] !== 0),
        );
        expect(moved.length).toBeGreaterThan(0);
        expect([...(moved[0][2] as number[])].slice(4, 7)).toEqual(
          eye.map((v, k) => v - HEAVENS[k]),
        );
      }
    });

    it('declares the fog, palette and daylight uniforms in the shader', () => {
      createRenderer(rig.canvas, ROOM);
      const frag = rig.calls
        .filter(c => c[0] == 'shaderSource')
        .map(c => String(c[2]))
        .find(s => s.includes('sampler2DArray'))!;
      expect(frag).toContain(`G[${MAX_TINTS}]`);
      expect(frag).toContain('H[5]');
      expect(frag).not.toMatch(/undefined|NaN|\[object/);
    });

    it('sets the height of the fog layer to the lowest roof, and integrates the layer along the ray', () => {
      createRenderer(rig.canvas, ROOM);
      const frag = rig.calls
        .filter(c => c[0] == 'shaderSource')
        .map(c => String(c[2]))
        .find(s => s.includes('sampler2DArray'))!;
      expect(frag).toContain('uniform float U;');
      expect(frag).toContain(`#define FY ${FOG_LAYER}\n`);
      expect(frag).toContain(`FY*exp(${FOG_RISE}*(U-E.y))`);
      // The world pass and the rocket pass each set it.
      expect(set('U').map(c => c.slice(2))).toEqual([[fogRef(ROOM.def)], [fogRef(ROOM.def)]]);
    });
  });
});
