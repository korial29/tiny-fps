import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../shared/map';
import { MAPS } from '../../shared/maps';
import { TEX } from '../../shared/types';
import { TWILL } from '../mesh';
import { VISION_PIXEL } from './shader/pieces';
import { MIRROR_BOXES, mirrorBoxes, mirrors } from './shader/mirrors';
import type { Brush } from '../../shared/world';
import { FOG_CLIMB, FOG_FAR, FOG_RISE, fogDepth, frag, POST_FRAG } from '../render';
import { fragAs, shaded } from '../../../test/shaders';

/** The shader of a map that hands no texture of its own for the stone (the moon does, moonscape/regolith.ts). */
const PLAIN = frag(shaded(HIGHLINE));

describe('the regolith in the shader', () => {
  it('fetches the stone tile twice at offsets drawn from a value noise, and darkens it on slopes', () => {
    expect(PLAIN).toContain('float vn(vec2 p)');
    expect(PLAIN).toMatch(/if\(ks>\.5\)\{[^}]*textureGrad\([^}]*textureGrad\(/s);
    expect(PLAIN).toMatch(/t\.rgb\*=mix\(\.6,1\.,smoothstep\(\.72,\.97,normalize\(N\)\.y\)\)/);
  });

  it('varies the stone by computed noise and fades it to its mean colour with distance, with no second copy of the tile', () => {
    // The tile mixed with itself 3.7 times larger repeated every 7 m on far hills: gone.
    expect(PLAIN).not.toContain('C.xy*.135');
    expect(PLAIN).not.toContain('C.xy*.017');
    // Three octaves and a slow one, computed, and a fade by the distance to the eye toward the layer's last mip.
    expect(PLAIN).toMatch(/fd=smoothstep\(25\.,140\.,length\(P-E\)\)/);
    expect(PLAIN).toMatch(
      /vn\(C\.xy\*\.09\).*vn\(C\.xy\*\.23\+7\.\).*vn\(C\.xy\*\.61\+3\.\).*vn\(C\.xy\*\.013\+11\.\)/,
    );
    expect(PLAIN).toMatch(
      /t\.rgb=mix\(t\.rgb,textureLod\(S,vec3\(0,0,L\),9\.\)\.rgb,\.2\+\.8\*fd\)/,
    );
    // The bump flattens too, or the far ground would sparkle.
    expect(PLAIN).toContain('t.a=mix(t.a,.5,fd)');
  });
});

// The scene's fragment shader with Tranquility's code (the moon's chunk, Decor.shader): every
// generic piece, and the moon's under MOON.
const FRAG = frag(shaded(MAPS.tranquility));

/** The source with its `#ifdef MOON` blocks and the globe's program taken out: what a map without the moon compiles. */
const earthly = (src: string) =>
  src.replace(/#ifdef MOON\n[\s\S]*?#endif\n/g, '').replace(/#ifdef ORB\n[\s\S]*?#else\n/, '');

/** The text from `open` to the brace that closes the block it opens. */
const block = (src: string, open: string) => {
  const at = src.indexOf(open);
  let depth = 0;
  for (let i = at + open.length - 1; i < src.length; i++) {
    depth += src[i] == '{' ? 1 : src[i] == '}' ? -1 : 0;
    if (!depth) {
      return src.slice(at, i + 1);
    }
  }
  return '';
};

describe('what a pixel pays for', () => {
  it('mirrors the boxes in glass and steel only where the map has some', () => {
    // A ray a pixel against every box near the eye: the programs that draw runners, and the maps
    // without glass or steel, keep none of it (the same frame, 2.0 ms of GPU on Tranquility).
    expect(fragAs(HIGHLINE, 'LAND')).toContain('\n#define MIRROR\n');
    expect(fragAs(HIGHLINE, 'FLESH')).not.toContain('#define MIRROR');
    expect(fragAs(HIGHLINE, 'DEPTH')).not.toContain('#define MIRROR');
    const flat = {
      ...HIGHLINE,
      brushes: HIGHLINE.brushes.map(b => ({ ...b, top: TEX.CONCRETE, side: TEX.CONCRETE })),
    };
    expect(fragAs(flat, 'LAND')).not.toContain('#define MIRROR');
  });

  it('compiles the moon only into a map that has it', () => {
    expect(fragAs(HIGHLINE)).not.toContain('#define MOON');
    expect(fragAs(MAPS.tranquility)).toContain('\n#define MOON\n');
    // On Highline nothing of the globe, the stars, the craters or the orbit's fade is left.
    const src = earthly(FRAG);
    for (const call of ['mg(', 'sk(', 'cs(', 'cr(', 'gh(', 'Ob.y*smoothstep(', 'texture(Og']) {
      expect(src).not.toContain(call);
    }
    expect(FRAG).toContain('mg(');
  });

  it('compiles the footprints only into the map program of the sand and the regolith', () => {
    expect(fragAs(HIGHLINE, 'LAND')).not.toContain('#define PRINTS');
    expect(fragAs(MAPS.tranquility, 'LAND')).toContain('\n#define PRINTS\n');
    expect(fragAs(MAPS.landfall, 'LAND')).toContain('\n#define PRINTS\n');
    expect(fragAs(MAPS.tranquility, 'FLESH')).not.toContain('#define PRINTS');
  });

  it('sets every scene uniform through uni(), which every program gets', () => {
    // Set straight on the GL, a uniform would reach only the program in use: the map's and the
    // bodies' would draw with different values, and nothing would tell.
    const src = [
      'render.ts',
      'render/gpu.ts',
      'render/ground.ts',
      'render/fill.ts',
      'render/blend.ts',
    ]
      .map(f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))
      .join('\n');
    expect(src.match(/gl\.uniform\w*\(\s*(u|v\.u)\b/g)).toBeNull();
    expect(src.match(/uni\('uniform/g)!.length).toBeGreaterThan(50);
  });

  it('extends the alien scan highlight over a xeno tail, not onto a player beside it', () => {
    // 1.18 m round it: most of the tail, short of a neighbour 1.6 m off (the user, 2026-11-23).
    expect(FRAG).toContain('float reach=Hv==2||cw>.5?1.4:.5');
    expect(FRAG).toContain('float halo=Hv==2?.9:.34');
  });

  it('compiles into each program only the code of what it draws', () => {
    // The map's has no skin, armour wear, hair or chitin; the bodies' no regolith: three ninjas at
    // 3 m on Highline took 1.1 to 1.9 ms of GPU less a frame, the same pixels to the byte.
    expect(fragAs(HIGHLINE, 'LAND')).not.toContain('#define NINJA');
    expect(fragAs(HIGHLINE, 'FLESH')).toContain('#define NINJA');
    expect(fragAs(HIGHLINE)).toMatch(/^#version 300 es\n#define LAND\n#define FLESH\n/);
    for (const code of [
      'kb=FL(',
      'float wa=FL(',
      'float kt=FL(',
      'float kr=FL(',
      'kh=FL(',
      'float kc=FL(',
      'float ks=LD(',
    ]) {
      expect(FRAG).toContain(code);
    }
    expect(FRAG).toContain('#ifdef FLESH\n#define FL(x) x\n#else\n#define FL(x) 0.\n#endif');
    // The globe's own program shades the globe and nothing else.
    expect(FRAG).toContain('#ifdef ORB\nvec3 d=normalize(P);bool t;o=vec4(mg(d,');
  });

  it('compiles the ninja only into a map that offers him', () => {
    // On the moon his cloth, boots and brushed metal never run, yet they slowed every
    // pixel: three astronauts at 3 m took 17.3 ms of GPU a frame with them, 15.4 without.
    expect(fragAs(HIGHLINE)).toContain('#define NINJA');
    expect(fragAs(MAPS.tranquility)).not.toContain('#define NINJA');
    const plain = FRAG.replace(/#ifdef NINJA\n[\s\S]*?#endif\n/g, '');
    for (const code of ['if(kw>0.)', 'if(bz>0.)', `L-(${TWILL}))<.004`]) {
      expect(FRAG).toContain(code);
      expect(plain).not.toContain(code);
    }
  });

  it('draws the stars in the sky, not in what reflects it', () => {
    // A reflection asks the sky at a width of 0: its stars, a few dots on a visor, made the shader
    // three times dearer on close astronauts (14 to 36 ms of GPU with three of them at 3 m).
    expect(FRAG).toContain('if(px>0.)c+=Sn*sk(d,px);');
    expect(FRAG).toContain('k=K1(r,0.)');
    // The sky asks it at the width of its pixel.
    expect(FRAG).toContain('vec3 kd=Y>.5?normalize(P):-normalize(E-P);float kp=length(fwidth(kd))');
    expect(FRAG).toContain('K0(kd,kp)');
  });

  it('works out the noises of the skin only on skin', () => {
    // Seven 3D noises a pixel on every pixel of the city were 3.7 ms of GPU a frame.
    const skin = block(FRAG, 'if(kb>0.){');
    expect(skin).toContain('n3(Rp*1500.)');
    // The ninja's bands, his cloth and his pads' forged steel have noises on the rest place too,
    // each under its own layer's guard: what main() runs for every pixel, outside any branch, calls none.
    const guards = ['if(kb>0.){', 'if(lz>0.){', 'if(kw>0.){', 'if(kfs>0.){'];
    expect(guards.reduce((s, g) => s.replace(block(s, g), ''), FRAG)).not.toContain('n3(Rp');
    // The colour's main(), after the depth passes' own.
    const main = block(FRAG.slice(FRAG.lastIndexOf('void main(){')), 'void main(){').slice(
      'void main(){'.length,
    );
    let [flat, depth] = ['', 0];
    for (const ch of main) {
      depth += ch == '{' ? 1 : 0;
      flat += depth ? '' : ch;
      depth -= ch == '}' ? 1 : 0;
    }
    expect(flat).toContain(',kb=FL(');
    expect(flat).not.toContain('n3(');
  });
});

describe('no NaN out of the shaders', () => {
  /** The first argument of each pow() in a shader: its base. */
  const bases = (src: string) =>
    [...src.matchAll(/pow\(/g)].map(m => {
      let [i, depth] = [m.index + 4, 0];
      const from = i;
      for (; depth > 0 || src[i] != ','; i++) {
        depth += src[i] == '(' ? 1 : src[i] == ')' ? -1 : 0;
      }
      return src.slice(from, i);
    });

  it('gives every pow() a base that cannot go below 0: one NaN pixel blooms into a grey rectangle', () => {
    // pow(x, y) is exp2(y * log2(x)) on the GPU: NaN for any x < 0, even 1 - dot(a, b) of two unit
    // vectors, which rounds past 1 where a face looks straight at the eye (the user, 2026-11-12).
    for (const src of [FRAG, POST_FRAG]) {
      const all = bases(src);
      expect(all.length).toBeGreaterThan(0);
      for (const b of all) {
        expect(b, b).toMatch(/^(max\(|clamp\(|abs\(|k$)/);
      }
    }
    // k, the sun's glow in K0, is a max() already.
    expect(FRAG).toContain('k=max(dot(d,O),0.)');
  });

  it('keeps a NaN of the scene out of the bloom and off the canvas: grey squares from orbit', () => {
    // Metal's fast maths let a few through on the moon's ground where it fades into the globe
    // (the user, 2026-11-27): the bright pass drops them, the composite takes a neighbour.
    const bright = POST_FRAG.match(/vec3 b\(vec2 x\)\{[^}]*\}/)?.[0] ?? '';
    expect(bright).toContain('if(any(isnan(c)))return vec3(0);');
    const composite = POST_FRAG.slice(POST_FRAG.indexOf('vec3 s=texture(S[0],U).rgb;'));
    expect(composite).toMatch(/^vec3 s=texture\(S\[0\],U\)\.rgb;\nif\(any\(isnan\(s\)\)\)/);
  });

  it('has no JavaScript keyword at the start of a line: the split once left an `export` in the GLSL', () => {
    for (const src of [FRAG, fragAs(HIGHLINE), fragAs(MAPS.landfall, 'LAND', '', true)]) {
      expect(src).not.toMatch(/^(export|import) /m);
    }
  });

  it('normalises the half vectors and the light direction safely, as they can vanish', () => {
    expect(FRAG).toContain('vec3 nz(vec3 v){return v*inversesqrt(max(dot(v,v),1e-12));}');
    expect(FRAG).not.toMatch(/normalize\((O\+V|d\+V|n\+m)\)/);
    expect(FRAG).toContain('nz(O+V)');
    expect(FRAG).toContain('nz(d+V)');
    expect(FRAG).toContain('d/=max(sqrt(dd),1e-4);');
    // A light out of range, or behind the surface, is skipped before its root, cone and shadow taps.
    expect(FRAG).toContain('if(dd>=rr)continue;');
    expect(FRAG).toContain('if(nd<=0.)continue;');
  });

  it('keeps the fog finite in float32 at a point extrapolated kilometres off a thin face', () => {
    // Measured on the moon (the user, 2026-11-13): a mountain face grazing an MSAA pixel's samples
    // gave P - E = (16128, -12232, -16032) at its centre, while its neighbours were 600 m off.
    // exp(-x) of that climb is infinite in float32, and the moon's fog density of 0 times it is NaN.
    const eye: [number, number, number] = [21, 1.6, 127];
    const off: [number, number, number] = [21 + 16128, 1.6 - 12232, 127 - 16032];
    const F32_MAX = 3.4028234663852886e38;
    for (const density of [0, 0.002]) {
      const d = fogDepth(density, -30, eye, off);
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThan(F32_MAX);
    }
    // The shader bounds the same two numbers as its twin.
    expect(Math.exp(FOG_CLIMB) * FOG_FAR).toBeLessThan(F32_MAX);
    expect(FRAG).toContain(`D=min(length(P-E),${FOG_FAR}.)`);
    expect(FRAG).toContain(`x=clamp(${FOG_RISE}*(P.y-E.y),-${FOG_CLIMB}.,${FOG_CLIMB}.)`);
  });
});

describe('the glory kill flash', () => {
  it('blinks on the time: no local T hides the uniform in the fragment shader', () => {
    expect(FRAG).toMatch(/uniform float T\b/);
    const main = FRAG.slice(FRAG.lastIndexOf('void main('));
    expect(main).not.toMatch(/(vec[234]|float|int)\s+T\s*=/);
    expect(main).not.toMatch(/[,(]\s*T\s*=/);
  });
  it('reaches the feet, the tail and the claws of the runners drawn as pieces', () => {
    expect(FRAG).toContain('Gp*(.55+.45*sin(T*14.))');
  });
});

describe('the vision loop in the shader', () => {
  it('is bounded by the constant size of Ve, breaking at Vn, not bounded by the uniform', () => {
    const size = /uniform vec4 Ve\[(\d+)\]/.exec(FRAG)?.[1];
    expect(size).toBe('16');
    expect(VISION_PIXEL).toContain(`for(int i=0;i<${size};i++){if(i>=Vn-1)break;`);
    expect(VISION_PIXEL).not.toMatch(/for\(int i=0;i<Vn/);
  });
});

describe('the mirror loop in the shader', () => {
  it('is bounded by the constant MIRROR_BOXES, breaking at Bn, not bounded by the uniform', () => {
    expect(FRAG).toContain(`for(int j=0;j<${MIRROR_BOXES};j++){if(j>=Bn)break;`);
    expect(FRAG).not.toMatch(/for\(int j=0;j<Bn/);
  });

  it('keeps the largest of the boxes where a map asks for fewer, in the map’s order', () => {
    const box = (x: number, side: number): Brush => ({
      min: [x, 0, 0],
      max: [x + side, side, side],
      top: 0,
      side: 0,
    });
    const all = [box(0, 1), box(10, 5), box(20, 2), box(30, 4)];
    expect(mirrorBoxes(all, 0, 0, 2)).toEqual([all[1], all[3]]);
    expect(mirrorBoxes(all, 0, 0)).toEqual(all);
  });

  it('runs to at least the most boxes any mirrored map uploads, sampled every 2 m over its plan', () => {
    let most = 0;
    for (const def of Object.values(MAPS)) {
      const brushes = def.brushes ?? [];
      if (!mirrors(brushes)) {
        continue;
      }
      const x0 = Math.min(...brushes.map(b => b.min[0])),
        x1 = Math.max(...brushes.map(b => b.max[0]));
      const z0 = Math.min(...brushes.map(b => b.min[2])),
        z1 = Math.max(...brushes.map(b => b.max[2]));
      for (let x = x0; x <= x1; x += 2) {
        for (let z = z0; z <= z1; z += 2) {
          most = Math.max(most, mirrorBoxes(brushes, x, z).length);
        }
      }
    }
    // 142 on Highline (2026-12-09); the cut at MIRROR_BOXES in mirrorBoxes() never drops a box.
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(MIRROR_BOXES);
  });
});
