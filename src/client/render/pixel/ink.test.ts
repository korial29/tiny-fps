import { describe, expect, it } from 'vitest';
import { INK_SIGMA, INK_WIDE } from './data';
import { EDGES_FRAG, edgesFrag, PIXEL_LINES } from './edges';
import { KIND, twin } from './gbuffer';
import { PIXEL_GROUND, PIXEL_OUT } from '../shader/pieces';
import { UPSCALE_FRAG } from './upscale';

/** The shader's sum (upscale.ts) for a straight row of marks, one a art pixel, at `across` art pixels from the row. */
const sum = (across: number, wc: number, k: number) => {
  const y = (Math.max(wc, 1) * 0.5) / k;
  let f = 0;
  for (let i = -2; i <= 2; i++) {
    const e2 = across * across + (i + 0.5) ** 2;
    f += Math.min(wc, 1) * Math.exp((y * y - e2) / (INK_SIGMA * INK_SIGMA));
  }
  return f / (INK_SIGMA * Math.sqrt(Math.PI));
};

describe('ink width', () => {
  it('reaches 1 at half the set width from a straight row of marks, for each width', () => {
    const k = 6; // canvas pixels per art pixel
    for (const wc of [1, 2.5, INK_WIDE]) {
      const y = (Math.max(wc, 1) * 0.5) / k;
      // the marks sit at the row's centre line, a half art pixel off the pixel's centre in the other axis
      const f = sum(y, wc, k) * 1;
      expect(f).toBeGreaterThan(0.8);
      expect(f).toBeLessThan(1.2);
    }
  });
  it('is wider across the line than past its edge, and shrinks away from it', () => {
    expect(sum(0, 3, 6)).toBeGreaterThan(sum(0.5, 3, 6));
    expect(sum(0.5, 3, 6)).toBeGreaterThan(sum(1, 3, 6));
  });
  it('inks the wide line over the width the shader scales by', () => {
    expect(UPSCALE_FRAG).toContain('a*W');
    expect(INK_WIDE).toBe(1.5);
  });
});

describe('a map whose rock takes no ink (SceneryShader.bareRock)', () => {
  it('draws no line on the map and leaves every other line and map as it is', () => {
    const none = `k==${KIND.MAP}.?0.:`;
    for (const n of [1, 2]) {
      const bare = edgesFrag(PIXEL_LINES, n, true);
      expect(bare).toContain(`float w=${none}edge>gap?1.:`);
      expect(bare.replace(none, '')).toBe(edgesFrag(PIXEL_LINES, n));
    }
    expect(EDGES_FRAG).not.toContain(none);
  });
});

describe('a map whose loose ground takes no ink (SceneryShader.bareGround)', () => {
  const unmark = 'if(v.x>2.)v.x-=4.;';
  const none = `k==${KIND.MAP}.&&gr(q).x>2.?0.:`;

  it('draws no line on a marked pixel and leaves every other line and map as it is', () => {
    for (const n of [1, 2]) {
      const ground = edgesFrag(PIXEL_LINES, n, false, true);
      expect(ground).toContain(unmark);
      expect(ground).toContain(`float w=${none}edge>gap?1.:`);
      expect(ground.replace(none, '').replace(unmark, '')).toBe(edgesFrag(PIXEL_LINES, n));
    }
  });

  it('marks the pixels only in the shaders that ask for it', () => {
    const plain = `out vec4 o;void main(){${PIXEL_OUT}}`;
    const marked = twin(plain.replace(PIXEL_OUT, PIXEL_GROUND + PIXEL_OUT));
    expect(twin(plain)).not.toContain('o1.x+=');
    expect(marked).toContain('o1.x+=4.;');
  });
});
