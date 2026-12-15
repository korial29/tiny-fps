// The pixel pipeline's GLSL: the sun's shadow map, the low-res G-buffer (albedo, view normal,
// linear depth), the post pass (banded light, outlines, creases, palette) and the upscale.
import { BRUSHED, SHINE, TUBE, WALNUT } from '../../src/client/mesh';
import { TILE } from '../../src/client/render/constants';
import { ARCH } from '../../src/client/highline/surface/ids';
import { DARK_LIFT, MAP_VALUE, ROOF_SLAB, SEAM_DARK, SKIN_CREASE } from './data';

const HEAD = '#version 300 es\nprecision highp float;\n';

/**
 * Shared by the shadow and G-buffer passes: `w` the vertex relative to the camera (turned by the
 * draw's uModel, moved by its uOffset), `sun` its place in the sun's box (x, y over the box's half
 * side, z depth 0 to 1).
 */
const PLACE = `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec4 aC;
uniform mat3 uModel;
uniform vec3 uOffset;   // the draw's origin relative to the camera
uniform mat3 uSun;      // columns: the sun's right, up and the way it shines
uniform vec3 uSunAt;    // the shadow box's centre, relative to the camera
uniform float uBox;     // the box's half side, metres
vec3 sunOf(vec3 w) {
  vec3 s = (w - uSunAt) * uSun;
  return vec3(s.xy / uBox, s.z / (4.0 * uBox) * 0.5 + 0.5);
}
`;

export const SHADOW_VS = `${HEAD}${PLACE}
void main() {
  vec3 s = sunOf(uModel * aPos + uOffset);
  gl_Position = vec4(s.xy, s.z * 2.0 - 1.0, 1.0);
}`;

export const EMPTY_FS = `${HEAD}void main() {}`;

export const GBUF_VS = `${HEAD}${PLACE}
uniform mat3 uView;     // columns: the camera's right, up and back
uniform vec2 uHalf;     // orthographic: the view's half width and height, metres
uniform vec4 uPersp;    // perspective (z > 0): x, y the focal lengths, z near, w far
out vec3 vNor;
out vec3 vCol;
out vec3 vSun;
out vec3 vPos;
out vec3 vTex;
out float vDepth;
flat out float vUnlit;
void main() {
  vec3 w = uModel * aPos + uOffset;
  vec3 v = w * uView;
  vPos = v;
  vNor = (uModel * aNor) * uView;
  vSun = sunOf(w);
  float layer = aC.z;
  vec3 col = aC.xyw;
  vTex = vec3(0.0, 0.0, -1.0);
  // A map vertex (layer 0 up): u, v in metres on its texture layer, its light in c.w.
  if (layer >= 0.0) {
    vTex = vec3(aC.xy / ${TILE}.0, layer);
    col = vec3(clamp(aC.w, 0.0, 1.0));
  }
  // Layers whose colour is not a colour (mesh.ts): brushed steel and tubes carry places in it.
  if (abs(layer - (${BRUSHED})) < 0.004) col = vec3(0.56, 0.58, 0.62);
  if (abs(layer - (${TUBE})) < 0.004) col = vec3(0.3, 0.3, 0.33);
  if (abs(layer - (${WALNUT})) < 0.004) col = vec3(0.42, 0.25, 0.13);
  // Polished metal (the guns): the game lifts it with a sky reflection; here a lighter steel.
  if (abs(layer - (${SHINE})) < 0.004) col = col * 0.7 + vec3(0.2, 0.22, 0.27);
  vCol = clamp(col, 0.0, 1.0);
  vUnlit = layer < -1.9 ? 1.0 : 0.0;
  if (uPersp.z > 0.0) {
    // Linear depth: metres in front of the eye.
    vDepth = -v.z;
    float n = uPersp.z, f = uPersp.w;
    gl_Position = vec4(v.xy * uPersp.xy, -v.z * (f + n) / (f - n) - 2.0 * f * n / (f - n), -v.z);
  } else {
    // Linear depth: metres from a plane 10 m before the centre.
    vDepth = 10.0 - v.z;
    gl_Position = vec4(v.xy / uHalf, vDepth / 20.0 * 2.0 - 1.0, 1.0);
  }
}`;

export const GBUF_FS = `${HEAD}
uniform highp sampler2DShadow uShadow;
uniform highp sampler2DArray uTex;
uniform float uBias;
uniform float uKind;    // 1 the marine or his own arms, 0.8 the map, 0.5 the ground disc
uniform float uOrtho;
in vec3 vNor;
in vec3 vCol;
in vec3 vSun;
in vec3 vPos;
in vec3 vTex;
in float vDepth;
flat in float vUnlit;
layout(location = 0) out vec4 oAlbedo;   // rgb, a: what it is (0 nothing, else uKind)
layout(location = 1) out vec4 oNormal;   // view normal, w: lit by the sun (shadow map) 0 to 1
layout(location = 2) out vec4 oDepth;    // x: linear depth, y: unlit
void main() {
  vec3 n = normalize(vNor);
  // Two-sided: a face seen from behind takes the normal towards the camera.
  vec3 look = uOrtho > 0.5 ? vec3(0.0, 0.0, -1.0) : vPos;
  if (dot(n, look) > 0.0) n = -n;
  bool inside = all(lessThan(abs(vSun.xy), vec2(1.0)));
  float lit = inside ? texture(uShadow, vec3(vSun.xy * 0.5 + 0.5, vSun.z - uBias)) : 1.0;
  vec3 col = vCol;
  // The map's textures at their coarse mips: a soft variation, no texture detail at this size.
  if (vTex.z >= 0.0) {
    col *= texture(uTex, vTex).rgb * ${MAP_VALUE.toFixed(3)};
    // The roofs' slab joints (Highline's ROOF surface: slabs in a running bond), drawn one low-res
    // pixel wide where the slabs are wider than a few pixels, faded out further.
    if (abs(vTex.z - ${ARCH.ROOF.toFixed(2)}) < 0.02) {
      vec2 m = vTex.xy * ${TILE}.0 / vec2(${ROOF_SLAB[0].toFixed(2)}, ${ROOF_SLAB[1].toFixed(2)});
      m.x += 0.5 * mod(floor(m.y), 2.0);
      vec2 fw = fwidth(m), dist = abs(fract(m + 0.5) - 0.5);
      float line = max(step(dist.x, fw.x * 0.5), step(dist.y, fw.y * 0.5));
      float fade = 1.0 - smoothstep(0.15, 0.35, max(fw.x, fw.y));
      col *= 1.0 - (1.0 - ${SEAM_DARK.toFixed(3)}) * line * fade;
    }
  }
  // No pure black: the darks lifted, so the outline stays darker than any fill.
  col = col * (1.0 - ${DARK_LIFT.toFixed(3)}) + ${DARK_LIFT.toFixed(3)};
  oAlbedo = vec4(col, uKind);
  oNormal = vec4(n, lit);
  oDepth = vec4(vDepth, vUnlit, 0.0, 1.0);
}`;

export const QUAD_VS = `${HEAD}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const POST_FS = `${HEAD}
uniform sampler2D uAlbedo;
uniform sampler2D uNormal;
uniform sampler2D uDepth;
uniform vec3 uSunDir;     // towards the sun, view space
uniform vec3 uSunCol, uSky, uBounce, uShade, uLight, uBack, uBias3;
uniform float uDepthRel, uFog;
uniform vec3 uR, uU, uF, uZenith, uHorizon;
uniform vec2 uTan;        // perspective: tan of the half fields of view across and up; 0 orthographic
uniform float uSkyBands;
uniform float uBands, uLift, uOutline, uDepthStep, uDark, uSat, uCreaseMin, uCreaseLight;
uniform float uPalette, uHues, uSats, uValues, uDebug, uFacing;
out vec4 oColor;

vec3 hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}
vec3 rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
/** A neighbour's texel, kept inside the picture: off its edge reads as the edge's own pixel. */
/** The sky behind a pixel: a vertical gradient, from the horizon up, cut into uSkyBands bands. */
vec3 skyAt(ivec2 q) {
  vec2 ndc = (vec2(q) + 0.5) / vec2(textureSize(uAlbedo, 0)) * 2.0 - 1.0;
  float e = uTan.x > 0.0
    ? (uF + ndc.y * uTan.y * uU).y * 1.6
    : ndc.y * 0.5 + 0.45;
  float t = floor(clamp(e, 0.0, 0.999) * uSkyBands) / (uSkyBands - 1.0);
  return mix(uHorizon, uZenith, t);
}
/** Skin: a warm, half-saturated albedo on a body (the armour's red is more saturated). */
bool isSkin(vec4 a) {
  vec3 h = hsv(a.rgb);
  return a.a > 0.9 && h.x > 0.02 && h.x < 0.12 && h.y > 0.25 && h.y < 0.7;
}
ivec2 cl(ivec2 o) {
  return clamp(o, ivec2(0), textureSize(uAlbedo, 0) - 1);
}
float depthAt(ivec2 q) {
  return texelFetch(uAlbedo, q, 0).a > 0.0 ? texelFetch(uDepth, q, 0).x : 1e4;
}
/** The light's band at a pixel: N.L times the shadow map, cut into uBands. */
float bandAt(ivec2 q) {
  vec4 nl = texelFetch(uNormal, q, 0);
  float ndl = max(dot(nl.xyz, uSunDir), 0.0) * nl.w;
  return clamp(floor(ndl * (uBands - 1.0) + uLift), 0.0, uBands - 1.0);
}

void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  vec4 alb = texelFetch(uAlbedo, q, 0);
  if (alb.a == 0.0) { oColor = vec4(skyAt(q), 1.0); return; }
  vec4 nl = texelFetch(uNormal, q, 0);
  vec3 n = nl.xyz;
  vec2 du = texelFetch(uDepth, q, 0).xy;
  float d = du.x;
  // The depth step that draws an outline: metres, plus a share of the depth (perspective).
  float gap = uDepthStep + uDepthRel * d;
  // The light: N.L times the shadow map, cut into bands; the shadow band takes the cool tint, the
  // top one the warm, those between a blend of the two.
  float band = bandAt(q);
  // No lone pixel of a band: one whose neighbours on the same surface (same kind, no depth step)
  // all fall in other bands takes their rounded mean (the gun's small facets speckled).
  float same = 0.0, others = 0.0, sum = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 o = cl(q + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0));
    if (texelFetch(uAlbedo, o, 0).a != alb.a || abs(depthAt(o) - d) > gap) continue;
    float b = bandAt(o);
    same += float(b == band);
    others += 1.0;
    sum += b;
  }
  // On skin (a warm, half-saturated albedo) the clean-up takes the majority: the face reads as a
  // few shaded planes, not a noise of its small forms.
  bool skin = isSkin(alb);
  if (others >= 3.0 && same <= (skin ? 1.0 : 0.0)) band = floor(sum / others + 0.5);
  float t = band / max(uBands - 1.0, 1.0);
  vec3 tint = mix(uShade, uLight * uSunCol, t);
  // A soft ambient: sky from above, a warm bounce from below, a little of it.
  vec3 amb = mix(uBounce, uSky, n.y * 0.5 + 0.5);
  // Skin takes the mean of its skin neighbours' albedo: the eyes, brows and lips (a pixel each at
  // this size, skin or not) blend into the face's tone instead of speckling it.
  if (alb.a > 0.9) {
    vec3 sum3 = vec3(0.0);
    float n3 = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec4 a = texelFetch(uAlbedo, cl(q + ivec2(i, j)), 0);
        if (isSkin(a)) { sum3 += a.rgb; n3 += 1.0; }
      }
    }
    // A pixel mostly ringed by skin (an eye's white, a lip) is the face's too.
    if (skin || n3 >= 5.0) {
      skin = true;
      alb.rgb = sum3 / n3;
    }
  }
  vec3 col = alb.rgb * (tint + amb * 0.35);
  if (du.y > 0.5) col = alb.rgb;
  // Edges, against the four neighbours. Outline: one of them is well behind me (only the near
  // side draws, so it is one pixel wide). Crease: the normal turns, convex (the neighbour not in
  // front), one side picked by the bias.
  ivec2 nb[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  float edge = 0.0, crease = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 o = cl(q + nb[i]);
    float dn = depthAt(o);
    edge = max(edge, dn - d);
    if (texelFetch(uAlbedo, o, 0).a == alb.a) {
      vec3 nn = texelFetch(uNormal, o, 0).xyz;
      float side = smoothstep(-0.01, 0.01, dot(n - nn, uBias3));
      // Convex (the neighbour not in front), on the same surface (no depth step: the pixels by an
      // outline would else draw a second, light line), and both facing us (grazing normals at
      // the silhouette turn fast without a crease).
      float convex = step(-0.01, dn - d) * step(dn - d, gap);
      float facing = step(uFacing, n.z) * step(uFacing, nn.z);
      crease += (1.0 - dot(n, nn)) * side * convex * facing;
    }
  }
  bool him = alb.a > 0.75;
  // Outer corners rounded off: an edge pixel with nothing behind it both across and up or down
  // (nor on the diagonal between) shows what is behind, so the head and the shoulders do not read
  // as boxes.
  if (uOutline > 0.5 && alb.a > 0.9) {
    bool l = texelFetch(uAlbedo, cl(q + ivec2(-1, 0)), 0).a == 0.0;
    bool r = texelFetch(uAlbedo, cl(q + ivec2(1, 0)), 0).a == 0.0;
    bool dn = texelFetch(uAlbedo, cl(q + ivec2(0, -1)), 0).a == 0.0;
    bool up = texelFetch(uAlbedo, cl(q + ivec2(0, 1)), 0).a == 0.0;
    bool ul = texelFetch(uAlbedo, cl(q + ivec2(-1, 1)), 0).a == 0.0;
    bool ur = texelFetch(uAlbedo, cl(q + ivec2(1, 1)), 0).a == 0.0;
    if ((l && up && ul && !r && !dn) || (r && up && ur && !l && !dn)) {
      oColor = vec4(alb.a > 0.0 ? skyAt(q) : uBack, 1.0);
      return;
    }
  }
  if (uOutline > 0.5 && him && edge > gap) {
    float l = dot(alb.rgb, vec3(0.3, 0.59, 0.11));
    vec3 s = clamp(mix(vec3(l), alb.rgb, uSat), 0.0, 1.0);
    col = s * uShade * uDark + 0.02;
  } else if (uOutline > 0.5 && him && crease > uCreaseMin * (skin ? ${SKIN_CREASE.toFixed(1)} : 1.0)) {
    // Screened towards the warm light: a saturated red cannot be multiplied any brighter.
    col = 1.0 - (1.0 - col) * (1.0 - uCreaseLight * (0.5 + 0.5 * t) * uLight * 0.8);
  }
  // Aerial perspective (first person): far things fade to the sky.
  if (uFog > 0.0) col = mix(col, uHorizon, 1.0 - exp(-uFog * d));
  if (uPalette > 0.5) {
    vec3 h = hsv(clamp(col, 0.0, 1.0));
    h.x = floor(h.x * uHues + 0.5) / uHues;
    h.y = floor(h.y * (uSats - 1.0) + 0.5) / (uSats - 1.0);
    h.z = floor(h.z * (uValues - 1.0) + 0.5) / (uValues - 1.0);
    col = rgb(h);
  }
  // Debug views: 1 the view normal, 2 the edges (red outline step, green crease drawn, blue its strength x4).
  if (uDebug == 1.0) col = n * 0.5 + 0.5;
  if (uDebug == 2.0) col = vec3(step(gap, edge), step(uCreaseMin, crease), crease * 4.0);
  oColor = vec4(col, 1.0);
}`;

export const BLIT_FS = `${HEAD}
uniform sampler2D uImage;
uniform vec2 uShift;   // sub-texel camera remainder, in screen pixels (whole ones)
uniform float uScale;
out vec4 oColor;
void main() {
  ivec2 q = ivec2(floor((gl_FragCoord.xy + uShift) / uScale));
  oColor = texelFetch(uImage, q, 0);
}`;
