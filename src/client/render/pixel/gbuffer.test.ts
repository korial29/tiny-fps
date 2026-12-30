import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { build } from '../../../shared/world';
import highline from '../../highline/highline';
import { PIXEL, VISION, createPrograms } from '../programs';
import { PIXEL_OUT } from '../shader/pieces';
import { FLAT_PIECES } from '../shader/flat';
import { flatFrag } from '../detail/flat';
import { LEAVES } from '../../palms/leaves';
import { NOTHING } from '../constants';
import { KIND, NAMES, oct, twin, unoct } from './gbuffer';
import { FOES } from './data';

/** o1's numbers as RGBA16F keeps them. */
const half = (x: number) => Math.f16round(x);

describe('the G-buffer encoding', () => {
  it('folds a normal into two numbers and back', () => {
    const normals: number[][] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (let i = 0; i < 200; i++) {
      const a = (i * 2.399963) % (2 * Math.PI);
      const z = 1 - (2 * (i + 0.5)) / 200;
      const r = Math.sqrt(1 - z * z);
      normals.push([r * Math.cos(a), r * Math.sin(a), z]);
    }
    for (const n of normals) {
      const p = oct(n);
      expect(Math.max(...p.map(Math.abs))).toBeLessThanOrEqual(1);
      const back = unoct(p);
      back.forEach((x, i) => expect(x).toBeCloseTo(n[i], 9));
      // In half floats a normal still turns by under a degree.
      const kept = unoct(p.map(half));
      const cos = kept.reduce((s, x, i) => s + x * n[i], 0);
      expect(cos).toBeGreaterThan(Math.cos(Math.PI / 180));
    }
  });

  it('keeps the distance to the outline step and the kind whole, with how much it faces', () => {
    for (const d of [0.3, 1, 7.5, 40, 119]) {
      // A tenth of the outline's step at that distance, at most.
      expect(Math.abs(half(d) - d)).toBeLessThan((0.12 + 0.06 * d) / 10);
    }
    for (const k of [KIND.MAP, KIND.BODY, KIND.FOE, KIND.FOE + FOES - 1]) {
      for (const f of [0, 0.35, 0.5, 0.99]) {
        const w = half(k + f);
        expect(Math.floor(w)).toBe(k);
        expect(Math.abs(w - k - f)).toBeLessThan(1 / 64);
        expect(w).toBeGreaterThan(NOTHING);
      }
    }
    // The frame's clear (alpha 1) and the sky's early return (0) read as nothing.
    expect(Math.max(0, 1)).toBeLessThan(NOTHING);
  });
});

describe('the PIXEL twins', () => {
  /** Each fragment shader compiled, by program, through a context that does nothing. */
  const sources = () => {
    const frags: string[] = [];
    let shader = 0;
    const gl = new Proxy(
      {
        createShader: (type: number) => ({ type, id: shader++ }),
        shaderSource: (s: { type: number }, src: string) => {
          if (s.type == 2) {
            frags.push(src);
          }
        },
        FRAGMENT_SHADER: 2,
        VERTEX_SHADER: 1,
      } as Record<string, unknown>,
      {
        get: (t, p) =>
          typeof p === 'string' && p in t
            ? t[p]
            : typeof p === 'string' && /^[A-Z_0-9]+$/.test(p)
              ? 4
              : () => ({}),
      },
    ) as unknown as WebGL2RenderingContext;
    const P = createPrograms(gl, build(MAPS.highline), highline());
    P.build();
    return { P, frags };
  };

  it('leaves the classic programs and the vision twins without a line of the mode', () => {
    const { P, frags } = sources();
    P.sightOf(P.land);
    P.sightOf(P.bodies);
    expect(frags.length).toBeGreaterThan(4);
    for (const f of frags) {
      expect(f).toContain(PIXEL_OUT);
      expect(f.match(/\bo1\b|\bFe\b|layout\(location.{0,40}/)?.[0]).toBeUndefined();
    }
  });

  it("links a vision twin with the mode's code while it is on, the one a vision frame draws with", () => {
    const { P, frags } = sources();
    P.pix = [twin, NAMES];
    P.flag(PIXEL, true);
    frags.length = 0;
    const seen = P.sightOf(P.bodies);
    expect(frags).toHaveLength(1);
    expect(frags[0]).toContain('#define VISION');
    expect(frags[0]).toContain('layout(location=1) out vec4 o1;');
    // The frame's own twin, not another link.
    expect(P.twinOf(P.bodies, PIXEL | VISION)).toBe(seen);
    expect(frags).toHaveLength(1);
  });

  it('writes the G-buffer from every scene program but the depth and the globe', () => {
    const { P, frags } = sources();
    P.pix = [twin, NAMES];
    const kinds = [P.land, P.bodies];
    for (const v of kinds) {
      frags.length = 0;
      P.twinOf(v, PIXEL);
      P.twinOf(v, PIXEL | VISION);
      expect(frags).toHaveLength(2);
      // The palms' and the small detail's own programs, as these.
      frags.push(twin(LEAVES), twin(flatFrag(FLAT_PIECES)));
      for (const f of frags) {
        expect(f).toContain('layout(location=1) out vec4 o1;');
        expect(f).not.toContain(PIXEL_OUT);
        expect(f).toMatch(/o1=vec4\(oc\(pn\)/);
        // What an early return (the sea's surface) leaves: REST, no line.
        expect(f).toContain(`vec4(0,0,length(P-E),${KIND.REST})`);
        // What glows (layers -2 and -3) is REST whatever program draws it, last: no dark line round a bolt.
        const at = f.indexOf(`if(C.z<-1.5)pk=${KIND.REST}.;`);
        expect(at).toBeGreaterThan(f.lastIndexOf(`pk=${KIND.BODY}.`));
        expect(at).toBeLessThan(f.indexOf('o1=vec4(oc(pn)'));
        expect(f.match(/out vec4 o;/g)).toHaveLength(1);
        expect(f).toContain('layout(location=0) out vec4 o;');
      }
    }
    // Each twin linked once, with the foes' uniforms.
    frags.length = 0;
    P.twinOf(P.bodies, PIXEL);
    expect(frags).toHaveLength(0);
    // The shadows' depth has no twin of the mode.
    P.flag(PIXEL, true);
    P.use(P.shade);
    expect(frags).toHaveLength(0);
  });

  it('refuses a shader without its seams', () => {
    expect(() => twin('void main(){o=vec4(1);}')).toThrow();
  });
});
