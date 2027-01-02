// Landfall's GLSL in the scene's fragment shader (render/shader/frag.ts), each piece at its
// place there (render/scenery/types.ts FragHook), under BEACH: the sea, the smoke and the canopy
// drawn by their own code, the sand, the wreck's surfaces and their highlights. Registered by
// landfall/scenery.ts.
import { FRAME } from '../../shared/beach';
import { TEX } from '../../shared/types';
import { CANOPY, CANOPY_GLSL, GLOSS as SHEEN, HULL, PANEL, TARP, TARP_GLSL } from '../hulk/paint';
import { FOG_LAYER, FOG_RISE } from '../render/constants';
import { BRIGHT_GRATE, BRIGHT_METAL, DULL_METAL, GRATE_RELIEF } from '../render/shader/tuning';
import { MUD_BAND, SAND, SMOKE } from './data';
import { GRAIN, PLUME, SKY, WATER, WET } from './water';
import { TURF_GLSL } from './turf';

/** Landfall's haze over a pixel `ds` metres from the eye, for what its own code draws (the sea, the smoke). */
export const MIST = `1.-exp(-F.a*ds*(1.+${FOG_LAYER}*exp(${FOG_RISE}*(U-E.y))))`;

/**
 * The noises the sand reads, declared before the sky; the sea's colours in the shallows and out
 * deep and what a metre of it takes (water.ts WATER), the hand-made map's unless a generated
 * beach's palette defines them (shader.ts); the water's height, and where the forest's litter starts, x
 * (an open tactics map's own, gen/open/beach/).
 */
export const BEACH_HEAD = `#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${FRAME.water}.
#define LITTER_X ${FRAME.trees + 4}.
#endif
float vn(vec2 p);
float gn(vec2 p);
#endif
`;

/** The sky's clouds. */
export const BEACH_SKY = `#ifdef BEACH
${SKY}
#endif
`;

/** Gradient noise (gn), after the noises. */
export const BEACH_NOISE = `#ifdef BEACH
// Gradient noise, about -0.7 to 0.7: unlike vn its slope is not zero at the lattice's nodes, so a
// bump made of it lights no regular grid of glints under a sharp highlight (the wet sand's). The
// quintic fade keeps the slope smooth across the cells' edges, which a bump would show as squares.
vec2 gg(vec2 i){float a=6.2832*vh(i);return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gg(i),f),dot(gg(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(gg(i+vec2(0,1)),f-vec2(0,1)),dot(gg(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
#endif
`;

/** The canopy's glass, the smoke and the sea, shaded by their own code. */
export const BEACH_OWN = `#ifdef BEACH
if(L<${CANOPY + 0.5})${CANOPY_GLSL(MIST)}
if(L<${SMOKE + 0.5})${PLUME(MIST)}
if(L<-4.5)${WATER(MIST)}
#endif
`;

/** The rocks' GLSL (Decor.rock), which fragOf() puts at //ROCK. */
export const BEACH_ROCK = `#ifdef BEACH
//ROCK
#endif
`;

/**
 * The sand's grain (none where the landing's mud is whole, beachhead/trench/glsl.ts, nor where `own` holds), a cove's grass
 * (`turf`: turf.ts, or none for the landing's storm, which lays its own) and footprints, the tarps, the forest (Decor.forest at //FOREST), the grates and the
 * hull's panels.
 */
export const beachSurface = (turf: string, own?: string) => `#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${SAND}))<.005;if(bs&&L>${SAND - 0.98 * MUD_BAND}${own ? `&&!(${own})` : ''})${GRAIN}
${turf}if(abs(L-(${TARP}))<.001)${TARP_GLSL}
//FOREST
if(abs(L-${TEX.GRATE}.)<.5)h*=${GRATE_RELIEF}.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${FRAME.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${HULL}))<.005)${PANEL}
#endif
`;

export const BEACH_SURFACE = beachSurface(TURF_GLSL);

/** The highlights of the wet sand, the metals and the grates. */
export const BEACH_SPEC = `#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${TEX.STEEL}.)<.5||abs(L-${TEX.METAL}.)<.5)R=vec2(${BRIGHT_METAL});
if(abs(L-${TEX.GRATE}.)<.5)R=vec2(${BRIGHT_GRATE});
if(dm>0.)R=vec2(${DULL_METAL});
#endif
`;

/** The wet sand's and the glossy paint's reflection, and the metals'. */
export const BEACH_REFLECT = `#ifdef BEACH
${WET}
${SHEEN}
c+=(step(abs(L-${TEX.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${TEX.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${TEX.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
#endif
`;
