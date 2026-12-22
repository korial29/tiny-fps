// A cove's grass on its sand (WorldDef.cove.turf: the landing's dune's patches at its top, the
// main session, 2026-12-22: green paint read as paint). Its share, 0 to 1, rides on the sand's
// layer (TURF_BAND over SAND, shore.ts), so it comes to the pixel smoothly; the pixel breaks it up
// with noise into a ragged, feathered edge two metres or so wide (the user, 2026-12-22: "adoucir"), sand showing through in specks, then paints
// grass: patches lighter and drier, clumps darker, a fine streak of blades near the eye that
// fades out by the pixel's footprint (pw) before it can flicker. Under TURF (shader.ts): only a
// cove with grass compiles it; after the sand's grain (glsl.ts BEACH_SURFACE).
import { glf } from './water';
import { SAND, TURF_BAND } from './data';

export const TURF_GLSL = `#ifdef TURF
if(bs&&L>${glf(SAND + TURF_BAND * 0.02)}){vec2 tq=P.xz;float tg=clamp((L-(${glf(SAND)}))/${glf(TURF_BAND)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`;
