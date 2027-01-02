// The pixel mode's G-buffer: what the PIXEL twins of the scene's programs (Programs.pix) write
// besides the colour, into the scene target's second attachment `o1` (RGBA16F):
//   xy: the surface's normal, turned toward the eye, octahedral (oct()),
//   z:  its distance from the eye, metres,
//   w:  what it is (KIND, its whole part) plus how much it faces the eye (its fraction, 0 to .99).
// The edges pass (edges.ts) reads it. A pixel nothing drew on reads `w` under 1.5 (NOTHING): the
// sky's early return writes 0, the frame's clear the clear colour's alpha, 1. One drawn without
// reaching PIXEL_OUT reads KIND.REST (START).
import { LOOSE, PIXEL_GROUND, PIXEL_OUT } from '../shader/pieces';
import { FOES, FOE_REACH } from './data';

/**
 * What a pixel is. REST: drawn without reaching PIXEL_OUT (the sea's surface, whose shader returns
 * early; a far brush faded into the sky), which draws no line and stops none. MAP: the map. LEAF:
 * the foliage (the programs under FADE: the palms, the undergrowth). BODY: a body or a piece (the
 * bodies' program). FOE: a foe, FOE + his index. What glows (layers -2 and -3: bolts, trails,
 * flashes, smoke) is REST too: a dark outline round light read as a cut-out, not a glow.
 */
export const KIND = { REST: 2, MAP: 3, LEAF: 4, BODY: 5, FOE: 6 };

/** The normal n (unit) folded onto the octahedron and flattened: two numbers in -1..1. */
export const oct = ([x, y, z]: number[]): [number, number] => {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z);
  const [a, b, c] = [x / s, y / s, z / s];
  return c >= 0
    ? [a, b]
    : [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
};

/** oct() undone: the unit normal back. */
export const unoct = ([a, b]: number[]): [number, number, number] => {
  let [x, y] = [a, b];
  const z = 1 - Math.abs(a) - Math.abs(b);
  const t = Math.max(-z, 0);
  x += x >= 0 ? -t : t;
  y += y >= 0 ? -t : t;
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};

/** oct() and unoct() in GLSL, as oc() and od(). */
export const OCT = `vec2 oc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
vec3 od(vec2 p){vec3 n=vec3(p,1.-abs(p.x)-abs(p.y));float t=max(-n.z,0.);n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t);return normalize(n);}
`;

/** The twin's declarations: two outputs (each then needs its location), the foes, oc(). */
const DECLARE = `layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform vec4 Fe[${FOES}];uniform int Fn;
${OCT}`;

/**
 * o1 where o is final (PIXEL_OUT): the true normal N (not the bumped one: a texture's relief draws
 * no crease), the distance, the kind. In the bodies' program a pixel inside a foe's cylinder (Fe:
 * his feet and his height) is his. The loop is bounded by Fe's size, with a break at Fn. The
 * multiplying pass of the sea and the glass (Z 2, blend.ts) writes 0: the sea's, multiplied into
 * what is under it, leaves nothing there for its own pass to add to (the glass writes the colour
 * alone).
 */
const WRITE = `if(Z>1.5)o1=vec4(0);else{vec3 pv=normalize(E-P),pn=normalize(N);if(dot(pn,pv)<0.)pn=-pn;float pk=${KIND.MAP}.;
#ifdef FADE
pk=${KIND.LEAF}.;
#endif
#ifdef FLESH
pk=${KIND.BODY}.;for(int i=0;i<${FOES};i++){if(i>=Fn)break;vec4 e=Fe[i];vec2 q=P.xz-e.xz;if(dot(q,q)<${(FOE_REACH * FOE_REACH).toFixed(2)}&&P.y>e.y-.2&&P.y<e.y+e.w)pk=${KIND.FOE}.+float(i);}
#endif
if(C.z<-1.5)pk=${KIND.REST}.;
o1=vec4(oc(pn),length(P-E),pk+min(max(dot(pn,pv),0.),.99));}
`;

/** What a loose ground's pixel adds to o1.x, a normal's (-1 to 1) otherwise. */
export const MARK = 4;

/**
 * After WRITE, in the shaders of a scenery with PIXEL_GROUND alone: the loose ground (its layer LOOSE
 * over a texture's, or a quarter of it on the way to a lip that is not) marked in o1.x, which the lines' pass reads back (edgesFrag()'s `ground`).
 */
const GROUND = `if(Z<1.5&&C.z>0.&&fract(C.z)>${LOOSE / 4}&&fract(C.z)<.5)o1.x+=${MARK}.;
`;

/** The uniforms WRITE adds. */
export const NAMES = ['Fe', 'Fn'];

/**
 * o1 at the start of main(), what an early return leaves: nothing for the sky (Y) and for the
 * multiplying pass (Z 2, as WRITE), else REST at the pixel's distance. The sea's surface is one
 * (water.ts returns before PIXEL_OUT): its first pass zeroes what is under it, its second adds
 * REST, so the rocks under it draw no line through it, and the waterline draws none either.
 */
const START = `void main(){o1=Y>.5||Z>1.5?vec4(0):vec4(0,0,length(P-E),${KIND.REST});`;

/**
 * A scene fragment shader (FRAG, the simple program's, the palms') made into its PIXEL twin: o1
 * declared, set at the start of main() (START) and written at PIXEL_OUT.
 */
export const twin = (frag: string) => {
  if (!frag.includes('out vec4 o;') || !frag.includes(PIXEL_OUT)) {
    throw new Error('pixel: a scene shader without its seams');
  }
  return frag
    .replace('out vec4 o;', DECLARE)
    .replaceAll('void main(){', START)
    .replace(PIXEL_OUT, frag.includes(PIXEL_GROUND) ? WRITE + GROUND : WRITE);
};
