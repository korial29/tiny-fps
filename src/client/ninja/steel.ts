// The ninja's forged steel (FORGED in mesh.ts): his shoulder pads. The user, 2026-12-06: they
// blew out to white under the sun and their scratches read as black splatter; make them steel,
// slightly blued, with fine light scratches as on scuffed metal.
import { FORGED } from '../mesh';

/** Blinn-Phong strength and exponent of forged steel: a small tight highlight, not GLOSS's broad white one. */
export const STEEL_SPEC = [0.22, 140];
/** Cells of scratches a metre, a coarse and a fine set, and each set's line half-width (m). */
const CELLS = [70, 150];
const WIDTH = [0.00022, 0.00013];

/**
 * Its pixel: kfs 1 on it. On the rest place, flattened on the plane the face looks along (no 3D line
 * meets a surface in a line): a faint brushing one way, a slow mottle, a cold tint, then in each
 * cell of two grids maybe one thin straight scratch, most of them one way, some across, drawn
 * lighter. Each line keeps its width while it spans more than a pixel, then grows fainter rather
 * than wider, and a grid fades out where its cells shrink to a few pixels: thin lines shimmer.
 * Needs c, h, Rp, n3, hs.
 */
export const STEEL_GLSL = `float kfs=step(abs(L-(${FORGED})),.002);
if(kfs>0.){vec3 gx=dFdx(Rp),gy=dFdy(Rp),w3=abs(cross(gx,gy));vec2 q=w3.x>max(w3.y,w3.z)?Rp.zy:w3.y>w3.z?Rp.xz:Rp.xy;
float pw=max(max(length(gx),length(gy)),1e-6),br=n3(vec3(q.x*900.+q.y*500.,q.y*60.-q.x*35.,3.))-.5,fa=1.-smoothstep(.3,1.,pw*900.),sk=0.;
c*=vec3(.94,.98,1.05)*(1.+fa*.16*br+.16*(n3(Rp*35.)-.5));
for(int i=0;i<2;i++){float s=i>0?${CELLS[1]}.:${CELLS[0]}.,wd=i>0?${WIDTH[1]}:${WIDTH[0]};vec2 g=q*s,ci=floor(g);vec3 hh=hs(vec3(ci,float(i)*7.+1.));
if(hh.z<.32){float a=.55+1.1*(hh.x-.5)+step(.75,hs(vec3(ci,5.+float(i))).y)*1.4;vec2 d=vec2(cos(a),sin(a)),e=g-ci-.5-(hh.xy-.5)*.3;
float al=dot(e,d),ac=abs(e.x*d.y-e.y*d.x)/s,ln=.14+.65*hh.z;
sk=max(sk,(1.-smoothstep(wd,wd+pw,ac))*min(2.*wd/pw,1.)*smoothstep(ln,ln-.06,abs(al))*(1.-smoothstep(.12,.3,pw*s))*(i>0?.45:1.));}}
c=mix(c,c*2.+vec3(.035,.04,.046),sk*.6);h-=.00002*sk;}`;

/**
 * Its sheen after the lighting: the sky along the reflection k, cold, more at a grazing angle (fr),
 * and a soft broad dim lobe of the sun over its curve, so it reads as metal from afar (the user,
 * 2026-12-06: it went flat). Needs c, k, fr, sv, sd, m, O, V, X.
 */
export const STEEL_SHEEN = `c+=kfs*(k*vec3(.55,.68,.9)*(.005+.09*fr)*(.4+.6*sv)+X*vec3(.85,.92,1.)*sv*sd*.045*pow(max(dot(m,nz(O+V)),0.),14.));`;
