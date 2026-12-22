import { describe, expect, it } from 'vitest';
import { BEACH, FRAME, HULL, ZED } from '../../shared/beach';
import { HIGHLINE } from '../../shared/map';
import { MAPS } from '../../shared/maps';
import { ground } from '../../shared/relief';
import { noise } from '../../shared/maths/noise';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { STRIDE } from '../mesh';
import { GRANITE } from './granite';
import { BARE, decor, frag, scenery } from '../render';
import { LUMPS, STREWN } from './data';
import { LIFT, REFRACT, SAND, SEA } from './data';
import { lagoon, shore } from './shore';
import { CHOP, GRAIN, WATER, WET } from './water';
import { fragAs, shaded } from '../../../test/shaders';

/** The beach of docs/BEACH.md as a relief: the bed 3 m down at the sea's edge, the sand 2.5 m up at the trees, a little rough. */
const at = (x: number, z: number) =>
  (x < 0
    ? -3 + x / 10
    : x < FRAME.shore
      ? (3 * (x - FRAME.shore)) / FRAME.shore
      : (2.5 * Math.min(x - FRAME.shore, 60)) / 60) +
  (x > 34 ? 0.3 * (noise(x / 9, z / 9, 3) - 0.5) : 0);
/** The scene's fragment shader with Landfall's code (its chunk's, Decor.shader). */
const FRAG = frag(shaded(BEACH));

const SLOPED: WorldDef = {
  ...BEACH,
  brushes: BEACH.brushes.filter(b => b.min[1] > -30),
  relief: { hole: [0, 0, 0, 0], bound: [55, 100, 95, 160], cell: 4, at },
};

/** The triangles of `v` on the layer `layer`, each as its three corners (x, y, z, c.x). */
const triangles = (v: number[], layer: number) => {
  const out: number[][][] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    if (v[i + 8] === layer) {
      out.push([0, 1, 2].map(k => [0, 1, 2, 6].map(m => v[i + k * STRIDE + m])));
    }
  }
  return out;
};

/** The value `m` (1 the height, 3 c.x) of the triangles of `tris` over (x, z): one for each that covers it. */
const over = (tris: number[][][], x: number, z: number, m: number) =>
  tris.flatMap(([a, b, c]) => {
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    return u >= 0 && v >= 0 && u + v <= 1 ? [u * a[m] + v * b[m] + (1 - u - v) * c[m]] : [];
  });

/** Points all over the play area, off the lattice's lines. */
const POINTS = Array.from({ length: 150 }, (_, i) => [
  FRAME.sea + 0.37 + ((i * 7.31) % (FRAME.east - FRAME.sea - 1)),
  0.53 + ((i * 13.77) % (ZED - 1)),
]);

describe('the shore', () => {
  it('draws the sand on the triangles that are walked on', () => {
    const world = build(SLOPED);
    const sand = triangles(shore(SLOPED), SAND);
    for (const [x, z] of POINTS) {
      const ys = over(sand, x, z, 1);
      // One sheet at the height of the ground, no hole: two triangles only where the point is on their edge.
      expect(ys.length).toBeGreaterThan(0);
      for (const y of ys) {
        expect(y).toBeCloseTo(ground(world, x, z), 5);
      }
    }
  });

  it('lays the sea over the bed, each vertex knowing how deep it is', () => {
    const world = build(SLOPED);
    const sea = triangles(lagoon(SLOPED), SEA);
    expect(sea.every(t => t.every(p => p[1] === FRAME.water + LIFT))).toBe(true);
    for (const [x, z] of POINTS) {
      const ds = over(sea, x, z, 3);
      // Over all of the bed; a square of the waterline reaches over dry sand, the depth under 0 there.
      expect(ds.length).toBeGreaterThan(ground(world, x, z) < FRAME.water ? 0 : -1);
      for (const d of ds) {
        expect(d).toBeCloseTo(FRAME.water + LIFT - ground(world, x, z), 5);
      }
    }
    // No sea over the dry sand by the trees.
    expect(over(sea, FRAME.trees, ZED / 2 + 40, 3)).toHaveLength(0);
  });

  it('goes on past the play area, to the far clip, the bed falling out to sea', () => {
    for (const def of [SLOPED, BEACH]) {
      const v = shore(def).concat(lagoon(def));
      const [xs, zs] = [0, 2].map(m => v.filter((_, i) => i % STRIDE === m));
      expect(Math.min(...xs)).toBeLessThan(FRAME.sea - 1000);
      expect(Math.max(...xs)).toBeGreaterThan(FRAME.east + 1000);
      expect(Math.min(...zs)).toBeLessThan(-1000);
      expect(Math.max(...zs)).toBeGreaterThan(ZED + 1000);
      expect(v.every(Number.isFinite)).toBe(true);
    }
    const sand = triangles(shore(SLOPED), SAND);
    expect(over(sand, FRAME.sea - 300, ZED / 2, 1)[0]).toBeLessThan(-20);
    // The beach carries on north and south: dry sand past the headland.
    expect(over(sand, FRAME.trees - 10, ZED + 300, 1)[0]).toBeGreaterThan(1);
  });

  it('keeps under the flat slab while the map has no relief', () => {
    const flat = { ...BEACH, relief: undefined };
    const sand = triangles(shore(flat), SAND);
    expect(sand.length).toBeGreaterThan(0);
    expect(sand.every(t => t.every(p => p[1] < FRAME.water && p[1] > FRAME.water - 0.1))).toBe(
      true,
    );
    // Sea from the open water to the waterline, none over the strand.
    const sea = triangles(lagoon(flat), SEA);
    expect(over(sea, FRAME.sea + 5, ZED / 2, 3)[0]).toBeGreaterThan(1);
    expect(over(sea, FRAME.shore + 15, ZED / 2, 3)).toHaveLength(0);
  });

  it('stays a small share of the level', () => {
    for (const def of [SLOPED, BEACH]) {
      const n = (shore(def).length + lagoon(def).length) / STRIDE;
      expect(Number.isInteger(n / 3)).toBe(true);
      // Landfall's includes the sand drawn round the bunker's hatch (shore.ts, around()).
      expect(n).toBeLessThan(70_000);
    }
    // Built once for a map.
    expect(shore(SLOPED)).toBe(shore(SLOPED));
  });

  it('strews charred lumps along the track of the landing, on the sand, none under the hull', () => {
    const world = build(BEACH);
    const v = shore(BEACH);
    const lumps: number[][] = [];
    for (let i = 0; i < v.length; i += STRIDE) {
      // Lit paint darker than the far island's.
      if (v[i + 8] === -1 && v[i + 6] < 0.08) {
        lumps.push(v.slice(i, i + 3));
      }
    }
    expect(lumps.length).toBeGreaterThan(500);
    expect(lumps.flat().every(Number.isFinite)).toBe(true);
    expect(lumps.length).toBeLessThanOrEqual(LUMPS * 24);
    for (const [x, y, z] of lumps) {
      const d = Math.abs(z - ZED / 2);
      expect(d).toBeLessThan(STREWN + 1);
      expect(x).toBeGreaterThan(FRAME.shore);
      expect(x).toBeLessThan(HULL.sections[2][1] + 1);
      expect(Math.abs(y - ground(world, x, z))).toBeLessThan(0.6);
      // A lump by a section's broken end may reach a hand under it.
      expect(d < HULL.r && HULL.sections.some(([a, b]) => x > a + 1 && x < b - 1)).toBe(false);
    }
  });

  it('ends the scenery with the sea, which the renderer draws apart', () => {
    const sea = lagoon(SLOPED);
    const v = scenery(build(SLOPED), { ...BARE, sand: shore(SLOPED), sea });
    expect(v.slice(-sea.length)).toEqual(sea);
    // Nothing else on the sea's layer: only that range is blended.
    expect(v.slice(0, -sea.length).filter((_, i) => i % STRIDE === 8)).not.toContain(SEA);
  });
});

describe("the beach's shader", () => {
  it('is compiled only into the land of the beach', () => {
    expect(fragAs(BEACH, 'LAND')).toContain('\n#define BEACH\n');
    expect(fragAs(BEACH, 'FLESH')).not.toContain('#define BEACH');
    expect(fragAs(HIGHLINE, 'LAND')).not.toContain('#define BEACH');
    expect(fragAs(MAPS.tranquility, 'LAND')).not.toContain('#define BEACH');
  });

  it("paints the rocks in granite only once Landfall's chunk has brought it: not in the main bundle", async () => {
    const rock = `if(abs(L-${TEX.ROCK}.)<.5)`;
    expect(FRAG).not.toContain(rock);
    expect(fragAs(BEACH, 'LAND')).not.toContain(rock);
    const d = await decor(BEACH);
    expect(d.rock).toBe(GRANITE);
    expect(fragAs(BEACH, 'LAND', d.rock)).toContain(`\n#define BEACH\n`);
    expect(fragAs(BEACH, 'LAND', d.rock)).toContain(rock + GRANITE);
  });

  it('has none of the moon, relief or not', () => {
    expect(fragAs(BEACH)).not.toContain('#define MOON');
    expect(fragAs(SLOPED)).not.toContain('#define MOON');
    expect(fragAs(MAPS.tranquility)).toContain('#define MOON');
  });

  it('keeps every line of it under BEACH', () => {
    // The blocks nested in BEACH (a generated beach's sea and char switches, the landing dune's TURF) go first.
    const rest = FRAG.replace(/#ifndef \w+\n[\s\S]*?#endif\n/g, '')
      .replace(/#ifdef TURF\n[\s\S]*?#endif\n/g, '')
      .replace(/#ifdef BEACH\n[\s\S]*?#endif\n/g, '');
    for (const word of ['T*.55', 'bw', 'Z>1.5', 'L<-4.5', `${SAND}`, 'cz<40.']) {
      expect(rest).not.toContain(word);
    }
    // The sea is told from the rest by its layer, which the depth passes leave out.
    expect(SEA).toBeLessThan(-4.5);
    expect(FRAG).toContain(`abs(L-(${SAND}))`);
    // The burnt track runs along the hull's line, hottest under the middle section and at the nose's end.
    expect(FRAG).toContain(`cz=abs(q.y-${ZED / 2}.)`);
    expect(FRAG).toContain(`abs(q.x-${(HULL.sections[1][0] + HULL.sections[1][1]) / 2}.)`);
    expect(FRAG).toContain(`abs(q.x-${HULL.sections[2][1] - 2}.)`);
    // Its ash is another ground: plates between cracks, which take the sand's bump and mirror away.
    for (const word of ['h3(vec3(o,3))', 'h=cb*mix(h,', 'bw=mix(bw,gl,a)']) {
      expect(fragAs(BEACH, 'LAND')).toContain(word);
      expect(rest).not.toContain(word);
    }
  });

  it("draws the caustics only under shallow, close water, and lets the sun's shadow stop them", () => {
    expect(GRAIN).toContain('if(dp>0.&&dp<6.&&pw<.1)');
    expect(GRAIN).toContain('lc=');
  });

  it('has no repeating caustics tile, no gloss on the submerged bed and a capped mirrored sky', () => {
    const from = GRAIN.indexOf('if(dp>0.&&dp<6.&&pw<.1)');
    const caustics = GRAIN.slice(from, GRAIN.indexOf('bw*=(.35', from));
    // The old warp of sines repeated every 2.4 m (mod 2pi at a scale of 2.6) and drew a grid.
    expect(caustics).not.toMatch(/mod\(|sin\(|for\(/);
    expect(caustics.match(/gn\(/g)?.length).toBeGreaterThanOrEqual(4);
    // The bed loses its wet gloss (bw) by 10 cm under the water line.
    expect(GRAIN).toContain('bw*=(.35+.65*smoothstep(wl+.12,wl,y))*(1.-smoothstep(0.,.1,dp))');
    // The sky mirrored in the wet sand and in the sea is capped, so the sun's disc is no white fleck.
    expect(WET).toContain('min(k,1.)');
    expect(WATER('0.')).toContain('min(K1(r,0.),1.)');
  });

  it('grains the sand with gradient noise, not value noise, below 1 m', () => {
    for (const k of ['q*2.2', 'q*6.', 'q*28.', 'q*37.', 'q*170.']) {
      expect(GRAIN).not.toContain(`vn(${k}`);
    }
    expect(GRAIN).toContain('gn(');
    expect(FRAG).toContain('float gn(vec2 p){');
  });

  it('computes each grain octave only where its weight is not 0', () => {
    for (const k of ['13', '36', '90', '170', '420']) {
      expect(GRAIN).toMatch(
        new RegExp(
          `if\\(pw\\*${k}\\.<1\\.\\)[^;]*smoothstep\\(\\.4,1\\.,pw\\*${k}\\.\\)[^;]*gn\\(`,
        ),
      );
    }
    // Five octaves, the dunes' mounds, the colour patches, the caustics' warp (2) and their creases (2).
    expect(GRAIN.match(/gn\(/g)).toHaveLength(11);
    expect(GRAIN.indexOf('if(y<.42){')).toBeLessThan(GRAIN.indexOf('if(dp>0.&&dp<6.&&pw<.1)'));
  });

  it('keeps the caustics in the shader', () => {
    expect(WET).toContain('lc*sv*');
    // The beach program declares lc where it runs the grain, so Landfall's shader assembles.
    expect(fragAs(BEACH)).toContain('lc=0.');
  });
});

describe("the sea's chop", () => {
  const water = WATER('0.');

  it('is unrolled: no loop, seven waves, the two finest only near the eye', () => {
    expect(water).not.toMatch(/for\s*\(/);
    expect(water.match(/gd\+=/g)).toHaveLength(7);
    const near = water.slice(water.indexOf('if(ds<18.)'));
    expect(near.match(/gd\+=/g)).toHaveLength(2);
  });

  it('keeps the constants of the loop it replaced', () => {
    expect(CHOP).toHaveLength(7);
    CHOP.forEach((v, i) => {
      const k = 0.6 * Math.exp(0.66 * i);
      const a = (i - 2) * 0.8;
      expect(v.k).toBeCloseTo(k, 9);
      expect(v.dx).toBeCloseTo(Math.cos(a), 9);
      expect(v.dz).toBeCloseTo(Math.sin(a), 9);
      expect(v.speed).toBeCloseTo(1.3 * Math.sqrt(k), 9);
      expect(v.phase).toBeCloseTo(5 * a, 9);
    });
  });

  it('bends the seabed only where the water is shallower than REFRACT.FADE[1]', () => {
    expect(REFRACT).toEqual({ BEND: 1.5, HOLD: 0.8, FADE: [1.5, 5] }); // the user's look, 2026-12-09
    expect(GRAIN).toContain('if(dp>0.&&dp<5.&&pw<.1)');
    expect(GRAIN).toContain('1.-smoothstep(1.5,5.,dp)');
    expect(GRAIN).toContain('q-=gd*1.5*rh;');
  });
});
