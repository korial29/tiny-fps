// The pixel mode's light, haze and sky cut into bands, after demo/pixel (the look the user chose,
// 2026-12-15), in the PIXEL twins of the scene's shaders at their seams (shader/pieces.ts):
// - PIXEL_LIGHT: the sun's light on the true normal times its shadow, floored into BANDS with
//   BAND_LIFT (band()), takes the sun's place in the light l (the bump's relief kept as a ratio),
//   and the light is tinted from SHADE in the shadow band to LIGHT in the brightest (hue()). The
//   colour c, lit already, is scaled by the new light over the old: specular and reflections follow.
// - PIXEL_OUT: the haze's share rounded to FOG_STEPS (fogStep()), added onto o as a difference, so
//   what the map lays over o after the haze stays.
// - PIXEL_SKY: the sky's gradient stepped (skyStep()), added onto gk as a difference: the sun, the
//   stars and the map's own sky over it stay smooth.
// In the twin, not the post pass: the bands need the sun's light and shadow, which the G-buffer
// does not hold; a pixel's lone band (the demo's clean-up of its neighbours) is left.
import type { WorldDef } from '../../../shared/world';
import { HAZE_K, PIXEL_LIGHT, PIXEL_OUT, PIXEL_SKY, SKY_RAMP } from '../shader/pieces';
import { BANDS, BAND_LIFT, FOG_STEPS, HUE_SHIFT, LIGHT, SHADE, SKY_STEPS } from './data';

/** Luminance weights, as the scene's shaders take them. */
const LUM = [0.3, 0.59, 0.11];
const f = (x: number) => x.toFixed(4);

/** The band of the sun's light s (0 to 1), as a share of the brightest: 0, 1 / (BANDS - 1), ... 1. */
export const band = (s: number) =>
  Math.min(Math.max(Math.floor(s * (BANDS - 1) + BAND_LIFT), 0), BANDS - 1) / (BANDS - 1);

/**
 * The tint of the band t (band()): SHADE to LIGHT, each brought to a luminance of 1 (the map's
 * exposure kept) and taken HUE_SHIFT of the way from white.
 */
export const hue = (t: number) => {
  const unit = (v: number[]) =>
    v.map(x => 1 + (x / v.reduce((s, y, i) => s + y * LUM[i], 0) - 1) * HUE_SHIFT);
  const [a, b] = [unit(SHADE), unit(LIGHT)];
  return a.map((x, i) => x + (b[i] - x) * t);
};

/** The haze's share k (0 to 1) in FOG_STEPS steps. */
export const fogStep = (k: number) => Math.round(k * FOG_STEPS) / FOG_STEPS;

/** The height h (the view's y, -1 to 1) the sky's gradient takes in `n` bands: the root of |h| floored, the horizon's band 0, the top 1. */
export const skyStep = (h: number, n: number) => {
  const t = Math.min(Math.floor(Math.sqrt(Math.min(Math.abs(h), 1)) * n) / (n - 1), 1);
  return Math.sign(h) * t * t;
};

/** The sky's bands on the map `def`: SKY_STEPS by its scenery. */
export const skyOf = (def: Pick<WorldDef, 'scenery'>) => SKY_STEPS[def.scenery ?? 'city'] ?? 0;

/** The functions the code below calls: band(), the tints (hue() at 0 and 1), fogStep(), skyStep()'s gradient. */
const HEAD = (sky: number) => {
  const [s, l] = [hue(0), hue(1)];
  return `float pxb(float s){return clamp(floor(s*${BANDS - 1}.+${BAND_LIFT}),0.,${BANDS - 1}.)/${BANDS - 1}.;}
vec3 pxh(float t){return mix(vec3(${s.map(f)}),vec3(${l.map(f)}),t);}
float pxf(float k){return floor(k*${FOG_STEPS}.+.5)/${FOG_STEPS}.;}
${sky ? `vec3 pxs(float h){${SKY_RAMP}return c;}\nfloat pxq(float h){float t=min(floor(sqrt(min(abs(h),1.))*${sky}.)/${sky - 1}.,1.);return sign(h)*t*t;}\n` : ''}`;
};

/**
 * At PIXEL_LIGHT: the sun's band pt from the true normal n and the shadow sv; the sun's term of l
 * (y, X, sd, sw on skin by kb) scaled to it; c scaled by the eased new light, tinted, over the old.
 * A glow (g) keeps its colour.
 */
const LIGHT_BANDS = `{float pn=max(dot(n,O),0.)*sv,pt=pxb(pn);vec3 lq=l+y*X*mix(vec3(sd),sw,kb)*sv*(min(pt/max(pn,1e-4),4.)-1.);
c*=mix((e(lq)*pxh(pt)+.02)/(e(l)+.02),vec3(1),clamp(g,0.,1.));}
`;

/** At PIXEL_OUT: the haze's share in steps, but on the multiplying pass (Z 2), whose o is no colour. */
const FOG_BANDS = `if(Z<1.5){float pk=${HAZE_K};o.rgb+=(fc-c)*(pxf(pk)-pk);}
`;

/** At PIXEL_SKY: the gradient at the band's height for the one at the pixel's, where the sky is drawn (fa). */
const SKY_BANDS = `if(fa>.002)gk+=pxs(pxq(kd.y))-pxs(kd.y);
`;

/**
 * A scene fragment shader (FRAG, the simple program's, the palms') with the bands of the map `def`
 * at its seams; the sky's only in FRAG, which has PIXEL_SKY. The seams stay for the G-buffer's twin
 * (gbuffer.ts), PIXEL_OUT after the haze's code.
 */
export const bands = (frag: string, def: Pick<WorldDef, 'scenery'>) => {
  if (!frag.includes('out vec4 o;') || !frag.includes(PIXEL_LIGHT) || !frag.includes(PIXEL_OUT)) {
    throw new Error('pixel: a scene shader without its seams');
  }
  const sky = frag.includes(PIXEL_SKY) ? skyOf(def) : 0;
  return frag
    .replace('out vec4 o;', `out vec4 o;\n${HEAD(sky)}`)
    .replace(PIXEL_LIGHT, LIGHT_BANDS + PIXEL_LIGHT)
    .replace(PIXEL_OUT, FOG_BANDS + PIXEL_OUT)
    .replace(PIXEL_SKY, sky ? SKY_BANDS + PIXEL_SKY : PIXEL_SKY);
};
