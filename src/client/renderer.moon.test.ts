// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { MOON } from '../shared/moon';
import { TEX } from '../shared/types';
import { SHINE } from './mesh';
import { HAZE, MAX_TINTS, createRenderer, decor, fogOf, palette } from './render';
import { city } from './city/drawn';
import { shaded } from '../../test/shaders';
import { ROOM, SKY, brush, clear, fogs, hooks, rig, set, worldOf } from './renderer.moon.setup';

describe('createRenderer', () => {
  hooks();

  describe('atmosphere', () => {
    it('has no fog when the world sets none, and clears with the horizon', () => {
      createRenderer(rig.canvas, ROOM);
      expect(fogs().at(-1)).toEqual([...SKY[1], 0]);
      expect(clear()).toEqual([...SKY[1], 1]);
    });

    it('takes the fog density from the world, its colour pulled toward the horizon', () => {
      const fog: [number, number, number, number] = [0.5, 0.25, 0.125, 0.04];
      createRenderer(rig.canvas, worldOf({ fog }));
      const got = fogs().at(-1)!;
      expect(got).toEqual(fogOf(worldOf({ fog }).def));
      expect(got[3]).toBe(0.04);
      for (const i of [0, 1, 2]) {
        expect(got[i]).toBeCloseTo(fog[i] + (SKY[1][i] - fog[i]) * HAZE);
      }
    });

    it('uploads the tint palette, white first and padded with white', async () => {
      const tint: [number, number, number] = [0.5, 0.25, 1];
      const w = worldOf({ brushes: [brush({ tint })] });
      // A map drawn as the city: Highline's chunk brings its skyline (Decor.city).
      createRenderer(rig.canvas, w, await decor(w.def));
      const pal = Array.from(set('G').at(-1)![2] as Float32Array);
      expect(pal).toHaveLength(MAX_TINTS * 3);
      expect(pal.slice(0, 6)).toEqual([1, 1, 1, ...tint]);
      // The caps of the distant towers follow, the rest is white.
      const used = palette(city(w)).flat().map(Math.fround);
      expect(used.length).toBeGreaterThan(6);
      expect(pal.slice(0, used.length)).toEqual(used);
      expect(pal.slice(used.length).every(v => v == 1)).toBe(true);
    });

    it('reflects the sky in the glass layer and in polished metal, and nowhere else', () => {
      // With the moon's chunk's shader code (Decor.shader): its globe and craters.
      createRenderer(rig.canvas, ROOM, shaded(MOON));
      const frag = rig.calls
        .filter(c => c[0] == 'shaderSource')
        .map(c => String(c[2]))
        .find(s => s.includes('sampler2DArray'))!;
      expect(frag).toContain(`abs(L-${TEX.GLASS}.)`);
      expect(frag).toContain(`abs(L-(${SHINE}))`);
      // The sky without the moon's globe: a reflection of it is not worth its cost on every pixel.
      expect(frag).toMatch(/r=reflect\(-V,m\),k=K1\(r,0\.\)/);
      // The sky pass and the crater fading into the globe share one call of the one function (two
      // copies of it cost three astronauts at 3 m 1.2 ms of GPU), which reads the globe off its
      // half-size texture: the globe itself is shaded once, by its own pass.
      expect(frag.match(/K0\(/g)).toHaveLength(2);
      expect(frag.match(/mg\(d,/g)).toHaveLength(1);
      expect(frag).toContain('#ifdef ORB\nvec3 d=normalize(P);bool t;o=vec4(mg(d,');
      expect(frag).toContain('texture(Og,gl_FragCoord.xy*.5/vec2(textureSize(Og,0)))');
      // A pixel faded through into the globe skips the ground's shading; one partly faded mixes in
      // what was read. A crater cell looks at the neighbours on its near side alone: 4 on the
      // ground, 8 on the globe (the user's lag in orbit).
      expect(frag).toContain('if(fa>=1.&&C.z>-1.3){o=vec4(gk,1);return;}');
      expect(frag).toContain('if(fa>.002)o.rgb=mix(o.rgb,gk,fa)');
      expect(frag).toMatch(/vec3 ct\(vec2 q,float s,float D[^)]*\)\{[^}]*for\(int j=0;j<4;j\+\+\)/);
      expect(frag).toMatch(/vec4 cr\(vec3 p,float s\)\{[^}]*for\(int j=0;j<8;j\+\+\)/);
    });

    it('lets the sun’s shadow go past the sides of its window and past its depth: from high up, the ground under it is no dark square', () => {
      createRenderer(rig.canvas, ROOM);
      const frag = rig.calls
        .filter(c => c[0] == 'shaderSource')
        .map(c => String(c[2]))
        .find(s => s.includes('sampler2DArray'))!;
      expect(frag).toContain('max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5))');
    });
  });
});
