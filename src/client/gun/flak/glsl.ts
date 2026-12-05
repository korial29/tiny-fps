// The fragment shader's code for the flak shotgun's brushed steel (BRUSHED) and walnut (WALNUT),
// spliced into the scene's shader (render/shader.ts) under FL(): only the bodies' program runs it,
// and only the pixels of those two layers pay for more than its two compares.
import { BRUSHED, WALNUT } from '../../mesh';

/**
 * What a brushed vertex's colour holds (brushed() in paint.ts): its red and green are BRUSH_BASE's
 * plus where it lies across the axis of the brushing (x, y from the axis, metres), its blue
 * BRUSH_BASE's plus BRUSH_ALONG times how far along the axis. Without this code (another program)
 * it shows as the plain steel the base is.
 */
export const BRUSH_BASE = [0.37, 0.36, 0.34];
export const BRUSH_ALONG = 0.25;
/** What a walnut vertex's colour holds (grained() in paint.ts): WOOD_BASE plus across the grain, into the wood, and WOOD_ALONG times along it. */
export const WOOD_BASE = [0.36, 0.14, 0.06];
export const WOOD_ALONG = 0.25;

const f = (v: number) => v.toFixed(4);

/** How much less of the sky brushed steel mirrors than polished (SHINE): its brushing blurs it. */
export const BRUSH_MIRROR = 0.7;

/**
 * Worn steel: `sa` the arc round the axis (metres), so that its streaks run along the axis whatever
 * the surface; the streaks lighten or darken the steel (no relief: a relief this fine shimmers in
 * the derivatives' 2 by 2 pixels), and BRUSH_HL's highlight with it; a brown tarnish lies over it
 * in patches (b1). The fine ones fade out once a pixel spans them. Needs c (shader.ts).
 */
export const BRUSH_GLSL = `float kbr=FL(step(abs(L-(${BRUSHED})),.004)),bsr=.5;
if(kbr>0.){vec2 bq=C.xy-vec2(${f(BRUSH_BASE[0])},${f(BRUSH_BASE[1])});float sa=atan(bq.y,bq.x)*length(bq),al=(C.w-${f(BRUSH_BASE[2])})*${f(1 / BRUSH_ALONG)},fs=max(fwidth(sa),1e-7);
float g2=1.-smoothstep(.3,1.,fs*800.),g3=1.-smoothstep(.3,1.,fs*320.),b1=n3(vec3(bq,al*.5)*80.)+.6*mix(.5,n3(vec3(bq,al*.4)*320.),g3),b2=n3(vec3(sa*800.,al*2.5,5.));
bsr=clamp(.5+g2*.6*(b2-.5),0.,1.);c=vec3(${BRUSH_BASE.map(f).join(',')})*(.9+.2*bsr)*mix(vec3(1.06),vec3(.82,.775,.71),smoothstep(.45,1.4,b1));}`;

/**
 * Brushed steel's highlight: a sharp lobe whose sharpness and strength follow the streaks, so that
 * on a tube it is a bright line along the axis broken into streaks, over a wider dim sheen. It
 * needs no tangent: one from the derivatives is flat over each triangle and showed the facets.
 * Added to hl; needs X, sv, O, Hh, m, n (shader.ts).
 */
export const BRUSH_HL = `if(kbr>0.){hl+=X*sv*smoothstep(-.15,.35,dot(n,O))*(.55*(.3+1.4*bsr)*pow(max(dot(m,Hh),0.),40.+160.*bsr)+.08*pow(max(dot(m,Hh),0.),8.));}`;

/**
 * Walnut: rings round a pith beside the wood (flat sawn: lines along the sides, arches over the
 * top), wavering and unevenly spaced; dark late wood in each ring, a slow figure, and fine dark
 * pores drawn out along the grain, each faded out once a pixel spans it; no relief, for the same reason. Needs c (shader.ts).
 */
export const WOOD_GLSL = `float kwn=FL(step(abs(L-(${WALNUT})),.004));
if(kwn>0.){vec3 wq=vec3(C.x-${f(WOOD_BASE[0])},C.y-${f(WOOD_BASE[1])},(C.w-${f(WOOD_BASE[2])})*${f(1 / WOOD_ALONG)});
float wr=length(vec2(wq.x+.09,wq.y*1.4+.02))+.004*(n3(vec3(wq.xy*40.,wq.z*3.))-.5)+.0012*sin(wq.z*17.+wq.x*60.),wv=wr*170.+1.5*n3(vec3(wq.xy*25.,wq.z*1.5+4.));
float wf=1.-smoothstep(.25,.7,max(fwidth(wv),1e-7)),wg=fract(wv),wl=smoothstep(.45,.75,wg)*(1.-smoothstep(.8,1.,wg)),fg=n3(vec3(wq.xy*45.,wq.z*5.+3.));
float wp=smoothstep(.7,.85,n3(vec3(wq.xy*1800.,wq.z*25.))),fp=1.-smoothstep(.3,1.,max(fwidth(wq.x),fwidth(wq.y))*1800.);
c=mix(vec3(.36,.13,.055),vec3(.11,.035,.016),clamp(mix(.35,wl,wf)*.45+.45*(fg-.5)+.22,0.,1.))*(1.-.3*fp*wp);}`;
