// The near sun window's lookup (data.ts), put into the programs' SHARP twins (Programs.flag) in the
// place of the plain shadow's (SHADE, shader/pieces.ts): the plain programs' source is not touched.
import { LEAFY } from '../../foliage/layers';
import { SHADOW } from '../constants';
import { HEAD, SEA_SHADE, SHADE } from '../shader/pieces';
import { NEAR_BIAS, NEAR_FADE, NEAR_LAYER, NEAR_OFF, SOFT_LAYER } from './data';

/** Wn: from the wide window's clip space to the near one's, a move (xyz) and a scale across (w). Both look along the sun, turned alike. */
const NEAR_HEAD = 'uniform vec4 Wn;\n';

/** The plain lookup in the map of the soft copies (SOFT_LAYER), which the wide window's matrix drew. */
const softShade = SHADE.replaceAll(',0,q.z', () => `,${SOFT_LAYER},q.z`);

/**
 * How much of the near window counts at P (nk) and its shadow (nv), then the wide one's (`far`, SHADE)
 * only where it is not all of it. Four taps weighted as a tent of 3 texels across (each a hardware
 * 2 x 2), so that an edge is a smooth line and not the texels' stairs, which a player sees at 6 pixels
 * a texel up close; on foliage one tap, as the wide window has (FOLIAGE_SHADOW).
 * On a map with soft copies, their own map's shadow with it. nk is by the place across the window
 * alone, and the shadow ends along the sun as the wide one's: what casts whole inside it is not in the
 * wide map (cull.ts).
 */
const nearShade = (far: string) => `if(sd>0.&&g<1.){
vec3 nq=(W*vec4(P+n*${NEAR_OFF},1)).xyz;nq=vec3(nq.xy*Wn.w,nq.z)+Wn.xyz;
vec3 na=abs(nq);float nk=1.-smoothstep(${NEAR_FADE[0]},${NEAR_FADE[1]},max(na.x,na.y)),nv=1.;
if(nk>0.){
nq=nq*.5+.5;nq.z-=${NEAR_BIAS.toFixed(6)};
#ifdef BEACH
if(${LEAFY})nv=texture(D,vec4(nq.xy,${NEAR_LAYER},nq.z));else
#endif
{
vec2 nu=nq.xy*${SHADOW}.,nb=floor(nu+.5),ns=nu+.5-nb,w0=3.-2.*ns,w1=1.+2.*ns;
vec2 u0=(nb-1.5+(2.-ns)/w0)/${SHADOW}.,u1=(nb+.5+ns/w1)/${SHADOW}.;
nv=(w0.x*w0.y*texture(D,vec4(u0,${NEAR_LAYER},nq.z))+w1.x*w0.y*texture(D,vec4(u1.x,u0.y,${NEAR_LAYER},nq.z))
+w0.x*w1.y*texture(D,vec4(u0.x,u1.y,${NEAR_LAYER},nq.z))+w1.x*w1.y*texture(D,vec4(u1,${NEAR_LAYER},nq.z)))/16.;
}
nv=mix(nv,1.,smoothstep(.8,1.,na.z));
#ifdef INSTANCES
${softShade}nv=min(nv,sv);
#endif
}
if(nk<1.){${far}}
sv=mix(sv,nv,nk);}`;

/** The sea's: the plain map, and what only the near one has, one tap. */
const SEA_NEAR = `${SEA_SHADE}{vec3 nq=(W*vec4(P,1)).xyz;nq=vec3(nq.xy*Wn.w,nq.z)+Wn.xyz;vec3 na=abs(nq);
if(max(max(na.x,na.y),na.z)<${NEAR_FADE[1]}){nq=nq*.5+.5;sv=min(sv,texture(D,vec4(nq.xy,${NEAR_LAYER},nq.z-${NEAR_BIAS.toFixed(6)})));}}`;

/** A scene program's fragment source with the near window's shadow over the wide one's. */
export const sharpened = (frag: string) =>
  frag
    .replace(HEAD, () => HEAD + NEAR_HEAD)
    .replace(SHADE, () => nearShade(SHADE))
    .replace(SEA_SHADE, () => SEA_NEAR);
