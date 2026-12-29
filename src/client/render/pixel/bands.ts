// The pixel mode's light, haze and sky cut into bands, after demo/pixel (the look the user chose,
// 2026-12-15), in the PIXEL twins of the scene's shaders at their seams (shader/pieces.ts):
// - PIXEL_LIGHT: the sun's light on the true normal times its shadow, floored into BANDS with
//   BAND_LIFT (band()), takes the sun's place in the light l (the bump's relief kept as a ratio),
//   the ambient in planes by the true normal's height (ambient()), stepped too from
//   BAND_SHADOW in the shadow band to whole in the top one, and the light
//   tinted from the sky ambient's hue (H[0]) in the shadow band to the sun's (X) in the top one
//   (hue()). The colour c, lit already, is scaled by the new light over the old: specular and
//   reflections follow.
// - PIXEL_OUT: the haze's share rounded to FOG_STEPS (fogStep()), added onto o as a difference, so
//   what the map lays over o after the haze stays.
// - PIXEL_SKY: the sky's gradient stepped (skyStep()), added onto gk as a difference: the sun, the
//   stars and the map's own sky over it stay smooth. The height it steps is where the view ray
//   meets a wall square to the camera's forward along the ground (Fh, marks.ts), not its angle:
//   a band is a level line on that wall, so a straight line on the screen, along the horizon,
//   whatever the camera's pitch (bands of equal angle curved into arcs at a wide field of view).
// In the twin, not the post pass: the bands need the sun's light and shadow, which the G-buffer
// does not hold; a pixel's lone band (the demo's clean-up of its neighbours) is left.
import type { WorldDef } from '../../../shared/world';
import { CAUSTIC_TINT } from '../../landfall/data';
import { NOTHING } from './gbuffer';
import { PIXEL_CEL } from './light';
import type { Cel, Fine } from './light';
import {
  DITHER,
  HAZE_K,
  PIXEL_DEPTH,
  PIXEL_LIGHT,
  PIXEL_OUT,
  PIXEL_PLUME,
  PIXEL_RAY,
  PIXEL_RELIEF,
  PIXEL_SMOKE,
  PIXEL_SEA,
  PIXEL_SKY,
  PIXEL_TILE,
  SKY_RAMP,
} from '../shader/pieces';
import {
  AMBIENT_DEPTH,
  AMBIENT_STEPS,
  AMBIENT_UP,
  BANDS,
  BAND_LIFT,
  BAND_SHADOW,
  CAUSTIC_STEP,
  DEPTH_STEPS,
  DEPTH_WOBBLE,
  GLOW_STEPS,
  FILL,
  FILL_BANDS,
  FILL_SIDE,
  FILL_UP,
  FOES,
  FOE_HAZE,
  FOE_REACH,
  FOG_STEPS,
  HUE_COOL,
  HUE_WARM,
  PUFF_STEPS,
  SEA_STEPS,
  HUE_SHIFT,
  SKIN_DIM,
  SKIN_LIT,
  SKIN_PLANES,
  SKIN_UNDER,
  SKY_STEPS,
  SMOKE_BODY,
  SPIRIT,
} from './data';

/** Luminance weights, as the scene's shaders take them. */
const LUM = [0.3, 0.59, 0.11];
const f = (x: number) => x.toFixed(4);

/** The band of the sun's light s (0 to 1), as a share of the brightest: 0, 1 / (BANDS - 1), ... 1. */
export const band = (s: number) =>
  Math.min(Math.max(Math.floor(s * (BANDS - 1) + BAND_LIFT), 0), BANDS - 1) / (BANDS - 1);

/** A colour's hue at a luminance of 1, `k` of the way from white. */
const unit = (v: number[], k: number) => {
  const l = Math.max(
    v.reduce((s, y, i) => s + y * LUM[i], 0),
    1e-3,
  );
  return v.map(x => 1 + (x / l - 1) * k);
};

/** The tint of the band t (band()): from the hue of the sky's ambient `sky` (H[0]) to the sun's `sun` (X). */
export const hue = (t: number, sky: number[], sun: number[]) => {
  const [a, b] = [unit(sky, HUE_SHIFT * HUE_COOL), unit(sun, HUE_SHIFT * HUE_WARM)];
  return a.map((x, i) => x + (b[i] - x) * t);
};

/** The ambient's share in the band t (BAND_SHADOW in the shadow band to 1 in the top one) at the true normal's height h (its planes, AMBIENT_*). */
export const ambient = (t: number, h: number) => {
  const q = Math.floor(h * AMBIENT_STEPS + 0.5) / AMBIENT_STEPS;
  return (BAND_SHADOW + (1 - BAND_SHADOW) * t) * (1 + AMBIENT_DEPTH * q * (q < 0 ? 1 : AMBIENT_UP));
};

/** The haze's share k (0 to 1) in FOG_STEPS steps. */
export const fogStep = (k: number) => Math.round(k * FOG_STEPS) / FOG_STEPS;

/**
 * The height on the wall a unit ahead (ahead: the view along the camera's forward on the ground,
 * up: its height) as the sine the sky's gradient takes: straight ahead 0, straight up 1.
 */
export const wallHeight = (up: number, ahead: number) =>
  ahead > 1e-3 ? up / Math.hypot(up, ahead) : Math.sign(up);

/** The height h (-1 to 1) the sky's gradient takes in `n` bands: the root of |h| floored, each band at its middle. */
export const skyStep = (h: number, n: number) => {
  const u = (Math.min(Math.floor(Math.sqrt(Math.min(Math.abs(h), 1)) * n), n - 1) + 0.5) / n;
  return Math.sign(h) * u * u;
};

/** The dither's threshold at the pixel (x, y), as pxd() (DITHER): a 4 x 4 Bayer matrix, 1/32 to 31/32. */
export const dither = (x: number, y: number) => {
  const [a, b] = [x & 3, y & 3];
  const c = a ^ b;
  return (((c & 1) << 3) + ((b & 1) << 2) + (c & 2) + ((b & 2) >> 1) + 0.5) / 16;
};

/** An opacity x in PUFF_STEPS steps at the pixel (x, y), as pxp(). */
export const puffStep = (k: number, x: number, y: number) =>
  Math.floor(k * PUFF_STEPS + dither(x, y)) / PUFF_STEPS;

/** Whether smoke of opacity a shows at the pixel (x, y), its opacity changing by fw a pixel, as pxs() with the gain k. */
export const smokeShows = (a: number, k: number, fw: number, x: number, y: number) =>
  dither(x, y) <= Math.min(Math.max((a - 1 / k) / Math.max(fw * 2, 1e-4) + 0.5, 0), 1);

/** A smoke's brightness l in flat greys half an octave apart, as pxg(). */
export const smokeGrey = (l: number) =>
  2 ** (Math.floor(Math.log2(Math.max(l, 1e-4)) * 2 + 0.5) / 2);

/** A glowing channel x on the map in GLOW_STEPS steps an octave, as GLOW_BANDS. */
export const glowStep = (x: number) =>
  2 ** (Math.floor(Math.log2(Math.max(x, 1e-4)) * GLOW_STEPS + 0.5) / GLOW_STEPS);

/** The sea's depth d (metres) in DEPTH_STEPS steps of its root, as DEPTH_BANDS, the bed's noise less its mean `n` (-0.75 to 0.75). */
export const depthStep = (d: number, n = 0) =>
  (Math.max(Math.ceil(Math.sqrt(d) * DEPTH_STEPS + DEPTH_WOBBLE * n), 1) / DEPTH_STEPS) ** 2;

/** The sky's bands on the map `def`: SKY_STEPS by its scenery. */
export const skyOf = (def: Pick<WorldDef, 'scenery'>) => SKY_STEPS[def.scenery ?? 'city'] ?? 0;

/** The uniforms the bands add: the camera's forward along the ground and the picture's fineness (marks.ts). */
export const BAND_NAMES = ['Fh', 'Fi'];

/**
 * A floor for the finer lights (Cel.fine): with `blend`, each step's edge smoothed over the last pixel
 * before it (pxw()), and no step where a pixel spans more than one, rather than a shimmer of them.
 */
const floorOf = (cel: Cel) => (cel.fine?.blend ? 'pxw' : 'floor');
const SMOOTH_FLOOR = `float pxw(float x){float i=floor(x);return i+clamp((x-i-1.)/clamp(fwidth(x),1e-4,1.)+1.,0.,1.);}
`;

/** The functions the code below calls: band(), hue(), ambient(), fogStep(), skyStep() of wallHeight() and the gradient. */
const HEAD = (sky: number, cel: Cel) => {
  const { bands: n, lift, fine } = cel;
  const fl = floorOf(cel);
  const up = fine?.ambient ?? AMBIENT_STEPS;
  return `uniform vec3 Fh;
#ifdef FINE
uniform float Fi;
#endif
${DITHER}${fine?.blend ? SMOOTH_FLOOR : ''}float pxp(float x){return floor(x*${PUFF_STEPS}.+pxd())/${PUFF_STEPS}.;}
float pxb(float s){${fine ? `s*=${f(fine.gain)}*smoothstep(0.,${f(fine.toe)},s);` : ''}return clamp(${fl}(s*${n - 1}.+${Number.isInteger(lift) ? `${lift}.` : lift}),0.,${n - 1}.)/${n - 1}.;}
vec3 pxu(vec3 v,float k){return 1.+(v/max(dot(v,vec3(${LUM})),1e-3)-1.)*k;}
float pxa(float h){float q=${fl}(h*${up}.+.5)/${up}.;return 1.+${f(AMBIENT_DEPTH)}*q*(q<0.?1.:${f(AMBIENT_UP)});}
vec3 pxh(float t){return mix(pxu(H[0],${f(HUE_SHIFT * HUE_COOL)}),pxu(X,${f(HUE_SHIFT * HUE_WARM)}),t);}
float pxf(float k){return floor(k*${FOG_STEPS}.+.5)/${FOG_STEPS}.;}
${
  sky
    ? `vec3 pxs(float h){${SKY_RAMP}return c;}
float pxq(vec3 d){float a=dot(Fh,Fh)>.25?dot(d,Fh):length(d.xz),h=a>1e-3?d.y*inversesqrt(d.y*d.y+a*a):sign(d.y),u=(min(floor(sqrt(min(abs(h),1.))*${sky}.),${sky - 1}.)+.5)/${sky}.;return sign(h)*u*u;}
`
    : ''
}`;
};

/**
 * The runners' fill (FLESH, the bodies' program; FILL_*): a key from the camera (V) raised and set
 * to its right (Fh turned), on the true normal, in FILL_BANDS steps, FILL of the sun's colour,
 * fading out as the sun's band rises. A light from the eye rather than a rim: a rim lights only the
 * silhouette's edge, a pixel or two at this size, which the outline takes already; a key from the
 * camera's side turns the shadow side into planes, as the demo's marine.
 */
/* A finer light's (Cel.fine): the same slope and top as those three steps, cut into its own. */
const FILL_LIGHT = (cel: Cel) => {
  const m = (cel.fine?.fill ?? FILL_BANDS) - 1;
  const steps = cel.fine
    ? `clamp(${floorOf(cel)}(dot(n,fd)*${f(1.5 * m)}+${f(0.5 - 0.25 * m)}),0.,${m}.)`
    : `min(floor(max(dot(n,fd),0.)*${FILL_BANDS}.),${m}.)`;
  return `#ifdef FLESH
{vec3 fd=normalize(V+vec3(0,${f(FILL_UP)},0)+${f(FILL_SIDE)}*vec3(-Fh.z,0,Fh.x));lq+=y*X*${f(FILL)}*(1.-pt)*${steps}/${m}.;}
#endif
`;
};

/** The fill's share (FILL_LIGHT) on a normal facing it by `f` (0 to 1), in the sun's band t. */
export const fill = (f: number, t: number) =>
  (FILL * (1 - t) * Math.min(Math.floor(Math.max(f, 0) * FILL_BANDS), FILL_BANDS - 1)) /
  (FILL_BANDS - 1);

/**
 * The skin's planes (FLESH, skin by kb and the shaved scalp sc, frag.ts; SKIN_*): in place of the
 * bands, the fill and the ambient's steps above, one plane k of three (skinPlane()) for the sun's
 * share and the wrap wr the classic skin has past the terminator, on the ambient unstepped. The
 * band pt goes with it, for the tint, the occlusion and the lines' clean-up. A cast shadow (sv)
 * gives the shadow side's plane: sv is only known where the sun's cosine is over 0.
 */
const SKIN_LIGHT = `#ifdef FLESH
float ks=max(kb,sc);if(ks>0.){float k=pn>${f(SKIN_LIT)}?2.:step(-${f(SKIN_UNDER)},n.y+2.*pn);
lq=mix(lq,(l-su)*(k>0.?1.:${f(SKIN_DIM)})+y*X*((k>1.?${f(SKIN_PLANES[2])}:k*${f(SKIN_PLANES[1])})+wr)/(1.+wr),ks);if(ks>.5)pt=k/3.;}
#endif
`;

/**
 * They in a finer light (Cel.fine): the lit plane in two along the same cosine, so that no edge crosses
 * another; or, with `blend`, all three run into each other.
 */
const SKIN_FINE = ({ skin, blend }: Fine) => `#ifdef FLESH
float ks=max(kb,sc);if(ks>0.){float un=n.y+2.*pn+${f(SKIN_UNDER)},ku=${
  blend ? 'smoothstep(-.15,.15,un)' : 'step(0.,un)'
},kl=${blend ? `smoothstep(0.,${f(skin)},pn)` : `.5*(step(${f(SKIN_LIT)},pn)+step(${f(skin)},pn))`};
lq=mix(lq,(l-su)*mix(${f(SKIN_DIM)},1.,ku)+y*X*(mix(${f(SKIN_PLANES[1])}*ku,${f(SKIN_PLANES[2])},kl)+wr)/(1.+wr),ks);if(ks>.5)pt=(ku+kl)/3.;}
#endif
`;

/** The skin's plane (SKIN_LIGHT) at the cosine `d` to the sun, the true normal's height `h` and the shadow `sv`: 0 an underside, 1 the shadow side, 2 lit. */
export const skinPlane = (d: number, h: number, sv = 1) => {
  const pn = Math.max(d, 0) * sv;
  return pn > SKIN_LIT ? 2 : h + 2 * pn >= -SKIN_UNDER ? 1 : 0;
};

/**
 * At PIXEL_LIGHT: the sun's band pt from the true normal n and the shadow sv; the sun's term su of
 * l (y, X, sd, sw on skin by kb) scaled to it;  and the rest stepped by ambient(); c scaled by the eased new
 * light, tinted, over the old. A glow (g) keeps its colour.
 */
/* A finer light has more bands than BAND_WRITE's two bits: the nearest of BANDS there. */
const LIGHT_BANDS = (cel: Cel) => {
  const { bands: n, shadow, fine } = cel;
  const index = fine ? `floor(pt*${BANDS - 1}.+.51)` : `pt*${n - 1}.`;
  return `float pxt=0.;{float pn=max(dot(n,O),0.)*sv,pt=pxb(pn);vec3 su=y*X*mix(vec3(sd),sw,kb)*sv,la=(l-su)*pxa(n.y),lq=la*(${f(shadow)}+${f(1 - shadow)}*pt)+su*min(pt/max(pn,1e-4),4.);
${FILL_LIGHT(cel)}${fine ? SKIN_FINE(fine) : SKIN_LIGHT}pxt=${index};c*=mix((e(lq)*pxh(pt)+.02)/(e(l)+.02),vec3(1),clamp(g,0.,1.));}
`;
};

/**
 * After LIGHT_BANDS: what glows on the map (g over a twentieth, not the glows of what moves, layer
 * -2 and under, which are flat colours already) banded, each channel rounded to GLOW_STEPS steps
 * an octave: Seraphfall's lava and its basalt's cracks.
 */
const GLOW_BANDS = ({ fine }: Cel) => {
  const n = fine?.glow ?? GLOW_STEPS;
  return `if(g>.05&&C.z>-1.5)c=exp2(floor(log2(max(c,1e-4))*${n}.+.5)/${n}.);
`;
};

/**
 * At PIXEL_OUT: the haze's share in steps, but on the multiplying pass (Z 2), whose o is no colour.
 * On a foe (in the bodies' program, inside his cylinder as gbuffer.ts WRITE; Fe and Fn are the
 * twin's), FOE_HAZE of it.
 */
const FOG_BANDS = `if(Z<1.5){float pk=${HAZE_K},pq=pk;
#ifdef FLESH
for(int i=0;i<${FOES};i++){if(i>=Fn)break;vec4 e=Fe[i];vec2 q=P.xz-e.xz;if(dot(q,q)<${(FOE_REACH * FOE_REACH).toFixed(2)}&&P.y>e.y-.2&&P.y<e.y+e.w)pq=pk*${f(FOE_HAZE)};}
#endif
o.rgb+=(fc-c)*(pxf(pq)-pk);}
`;

/** At PIXEL_SKY: the gradient at the band's height (pxq()) for the one at the pixel's, where the sky is drawn (fa). */
const SKY_BANDS = `if(fa>.002)gk+=pxs(pxq(kd))-pxs(kd.y);
`;

/**
 * At PIXEL_TILE and PIXEL_RELIEF: the regolith (ks) read as High reads it, a pixel of Ultra taken
 * for Fi of them (size.ts fineness()). Its tile holds eight lumps of 25 cm a side: at Ultra's own footprint their relief and a finer mip
 * level showed twice as far, and the light's bands cut each lump to a black dot, the tile's repeat
 * in rows of them (2026-12-28). Under FINE (programs.ts), Ultra's own twin: High's is compiled
 * without it.
 */
const SOFT_TILE = `#ifdef FINE
gx*=Fi;gy*=Fi;
#endif
`;
const SOFT_RELIEF = `#ifdef FINE
if(ks>.5)fs*=Fi;
#endif
`;

/** At PIXEL_RAY: the moon's stars, a pixel wide at least (moonscape/glsl.ts sk()), as large on the screen as High's. */
const STAR_RAY = `#if defined(MOON)&&defined(FINE)
kp*=Fi;
#endif
`;

/**
 * After PIXEL_OUT, once the G-buffer's twin has written o1 there (gbuffer.ts WRITE): the band's
 * index pxt in the signs of o1's distance (its low bit) and kind (its high bit), both positive
 * otherwise; the lines' pass reads them back (edges.ts) to clean up a lone band's pixel. Two bits:
 * BANDS is 4 at most (bands.test.ts).
 */
const BAND_WRITE = `if(o1.w>${NOTHING})o1.zw*=vec2(mod(pxt,2.)>.5?-1.:1.,pxt>1.5?-1.:1.);
`;

/**
 * Before PIXEL_OUT: the smoke drawn with what moves (layer -3, the ninja's clouds), whose alpha
 * covers that share of the samples (Programs.moving) where there are samples to cover: the mode
 * has one a pixel, which drew it opaque. A solid cloud instead, as opaque in its body as the
 * classic one, its edge a thin screen door (pxs() with SMOKE_BODY) and its colour in flat greys
 * (pxg()): the door over the whole cloud washed the scene out or, sparser, read as snow and hid
 * too little (the user, 2026-12-15).
 */
const SMOKE_DOOR = `if(C.z<-2.5){if(pxs(o.a,${f(SMOKE_BODY)})<.5)discard;o.rgb=pxg(o.rgb);}
`;

/**
 * On Kazehime's map alone (WorldDef.altar), before it: her body while she is a spirit (kaze/ghost.ts, a layer under
 * the smoke's). A cloud solid in its middle made her nearly solid, and dropped the parts that turn from the eye: her
 * folds are half a screen door here, her outline whole, so that she is one figure one sees through.
 */
const SPIRIT_DOOR = `if(C.z<${f(SPIRIT.under)}){float sk=C.y>.95?1.:mix(1.,${f(SPIRIT.body)}+${f(SPIRIT.folds)}*C.y,smoothstep(${f(SPIRIT.rim[0])},${f(SPIRIT.rim[1])},abs(dot(n,V))));if(pxd()>sk)discard;o.rgb=pxg(o.rgb);}else `;

/** At PIXEL_PLUME: Landfall's flames' f in PUFF_STEPS steps, dithered (pxp()). */
const PLUME_BANDS = `f=pxp(f);
`;

/** At PIXEL_SMOKE: Landfall's smoke as the ninja's (SMOKE_DOOR), solid in flat greys with a dithered fringe. */
const SMOKE_BANDS = `a=pxs(a,${f(SMOKE_BODY)});c=pxg(c);
`;

/**
 * At PIXEL_DEPTH: the sea's depth d in DEPTH_STEPS steps of its root, each rounded up: rounded to
 * the nearest, the first few centimetres fell to 0 and drew the gently sloping shallows as a large
 * flat triangle of bare sand (the user, 2026-12-15); a step up, they are tinted as the next band,
 * the first at least. Before the rounding the bed's noise (two octaves of vn() over q, its mean
 * taken off) moves the root by up to DEPTH_WOBBLE of a band, so the edges wind as contours.
 */
const DEPTH_BANDS = `d=pow(max(ceil(sqrt(d)*${DEPTH_STEPS}.+${f(DEPTH_WOBBLE)}*(vn(q*.45)+.5*vn(q*1.3)-.75)),1.)/${DEPTH_STEPS}.,2.);
`;

/**
 * At PIXEL_LIGHT, in Landfall's land program (BEACH with LAND: the palms' own defines BEACH and has
 * no bed): the caustics' light on the bed (WET's last factor, c*=1.+lc*sv*k) taken back and put
 * again with lc floored to CAUSTIC_STEP.
 */
const CAUSTIC_BANDS = `#if defined(BEACH)&&defined(LAND)
{vec3 ck=lc*sv*${CAUSTIC_TINT};c*=(1.+floor(lc/${f(CAUSTIC_STEP)})*${f(CAUSTIC_STEP)}/max(lc,1e-4)*ck)/(1.+ck);}
#endif
`;

/** At PIXEL_SEA: the sea's fresnel and its haze in steps, for both its passes alike. */
const SEA_BANDS = `fr=.02+floor((fr-.02)*${SEA_STEPS}.+.5)/${SEA_STEPS}.;fz=pxf(fz);
`;

/**
 * A scene fragment shader (FRAG, the simple program's, the palms') with the bands of the map `def`
 * at its seams, its cel shading `cel`'s; the sky's only in FRAG, which has PIXEL_SKY. The seams stay
 * for the G-buffer's twin (gbuffer.ts), PIXEL_OUT after the haze's code and before the band's write
 * (BAND_WRITE).
 */
export const bands = (frag: string, def: Pick<WorldDef, 'scenery' | 'altar'>, cel = PIXEL_CEL) => {
  if (!frag.includes('out vec4 o;') || !frag.includes(PIXEL_LIGHT) || !frag.includes(PIXEL_OUT)) {
    throw new Error('pixel: a scene shader without its seams');
  }
  const sky = frag.includes(PIXEL_SKY) ? skyOf(def) : 0;
  return frag
    .replace('out vec4 o;', `out vec4 o;\n${HEAD(sky, cel)}`)
    .replace(PIXEL_LIGHT, CAUSTIC_BANDS + LIGHT_BANDS(cel) + GLOW_BANDS(cel) + PIXEL_LIGHT)
    .replace(
      PIXEL_OUT,
      FOG_BANDS + (def.altar ? SPIRIT_DOOR : '') + SMOKE_DOOR + PIXEL_OUT + BAND_WRITE,
    )
    .replace(PIXEL_SKY, sky ? SKY_BANDS + PIXEL_SKY : PIXEL_SKY)
    .replace(PIXEL_RAY, STAR_RAY + PIXEL_RAY)
    .replace(PIXEL_TILE, SOFT_TILE + PIXEL_TILE)
    .replace(PIXEL_RELIEF, SOFT_RELIEF + PIXEL_RELIEF)
    .replace(PIXEL_SEA, SEA_BANDS + PIXEL_SEA)
    .replace(PIXEL_DEPTH, DEPTH_BANDS + PIXEL_DEPTH)
    .replace(PIXEL_PLUME, PLUME_BANDS + PIXEL_PLUME)
    .replace(PIXEL_SMOKE, SMOKE_BANDS + PIXEL_SMOKE);
};
