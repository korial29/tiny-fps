// The wear of the guards' plates (SCARRED and SCARRED_GILT in mesh.ts; the user, 2026-12-30: scratches on the
// armours, more realistic), worked per pixel on the piece's rest place, so it is fixed to the plate: a fine brushing,
// a slow stain, long and short pale scratches each way, dirt along the trims and rubbed patches beside it. FORGED
// (ninja/steel.ts) was not to be had: compiled for the ninja's maps alone, with a blue sheen in place of the plates'
// approved light, its scratches 0.2 mm wide in cells of 14 mm at most, gone two metres off. In the guards' chunk.
import { SCARRED, SCARRED_GILT } from '../mesh';
import { COLOR, SCARS, SCAR_FADE, WEAR } from './data/look';

/** A GLSL float literal. */
const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
/** A number of each size of scratch, by the loop's `i`. */
const by = (of: number[]) => `(i<1?${f(of[0])}:i<2?${f(of[1])}:${f(of[2])})`;

/**
 * How much lighter a plate's vertex is for each metre to the plate's edge (relief.ts): the shader reads that distance
 * back and takes it off; elsewhere it is a hundredth or two of the tone.
 */
export const INWARD = 0.2;
/** A distance (m) past the dirt and the rubbed patches. */
export const BARE = 0.05;

/**
 * At FragHook `height`, on what is not the map's own. A scratch is where a random plane through a cube of the grid cuts
 * the plate: a thin line whatever way the plate turns, with no seam between two ways of laying it. Its width on the
 * plate and the pixel's come from the plane's slope to it; under a pixel it grows fainter, not wider, and it is gone
 * before it is a speck (SCAR_FADE). No bump: a line's glint would crawl. Needs c, L, Rp, C, n3, hs, nz.
 */
export const SCARS_GLSL = `#ifdef FLESH
const int kn=${SCARS.length};float kz=abs(L-(${SCARRED}))<.001?1.:abs(L-(${SCARRED_GILT}))<.001?${f(WEAR.gilt)}:0.;
if(kz>0.){vec3 gx=dFdx(Rp),gy=dFdy(Rp),nr=nz(cross(gx,gy));float pz=max(max(length(gx),length(gy)),1e-6),sk=0.;
float cl=n3(Rp*8.+3.)*.6+n3(Rp*27.)*.4-.5,ru=n3(Rp*70.+9.),bu=dot(Rp,vec3(.22,.94,.26)),bv=dot(Rp,vec3(.8,-.3,.5));
float br=(n3(vec3(bu*1000.,bv*35.,1.))-.5)*(1.-smoothstep(.4,1.,pz*1000.))+(n3(vec3(bu*300.,bv*14.,5.))-.5)*(1.-smoothstep(.4,1.,pz*300.))+.6*(n3(vec3(bu*95.,bv*6.,8.))-.5)*(1.-smoothstep(.4,1.,pz*95.));
for(int i=0;i<kn;i++){float s=${by(SCARS.map(k => k.cells))};vec3 q=Rp*s,ci=floor(q),e=q-ci-.5,a=hs(ci+float(i)*17.+.5),b=hs(ci+float(i)*31.+7.5);
if(a.x>${by(WEAR.many)}*2.*smoothstep(.2,.8,n3(ci*9./s+11.)))continue;
vec3 u=nz(b-.5),ed=abs(e);float st=length(u-nr*dot(u,nr));if(st<.35)continue;
e-=(a.zyx-.5)*.3;float al=dot(e,cross(u,nr))/st,hl=${by(SCARS.map(k => k.half))}*(.45+.55*a.y),ta=1.-smoothstep(hl*.5,hl,abs(al));
float d=abs(dot(e,u)+(b.y-.5)*.2*al*al)/(s*st),px=max((abs(dot(gx,u))+abs(dot(gy,u)))/st,1e-6),wd=${by(SCARS.map(k => k.wide * WEAR.wide))}*(.5+a.z)*(.3+.7*ta);
sk=max(sk,clamp((wd-d)/px+.5,0.,1.)*min(1.,2.6*wd/px)*smoothstep(0.,.3,ta)*smoothstep(.35,.5,st)*(1.-smoothstep(.4,.5,max(ed.x,max(ed.y,ed.z))))*${by(SCARS.map(k => k.k))}*(.55+.45*b.z));}
sk*=1.-smoothstep(${f(SCAR_FADE[0])},${f(SCAR_FADE[1])},pz);
float gm=0.,rb=0.;if(kz==1.){float di=(C.w*${f(1 / COLOR.plate[2])}-1.)*${f(1 / INWARD)};c/=1.+${f(INWARD)}*di;
gm=(1.-smoothstep(0.,.006+.012*ru,di))*(.45+.55*smoothstep(.3,.6,ru))*min(1.,.008/pz);
rb=smoothstep(.004,.01,di)*(1.-smoothstep(.014,.034,di))*smoothstep(.45,.65,n3(Rp*vec3(38.,52.,38.)+4.))*min(1.,.012/pz);}
c*=(1.+kz*(${f(WEAR.brush)}*br+${f(WEAR.cloud)}*cl)+${f(WEAR.rub)}*rb);
c=mix(c,c*vec3(.42,.36,.3),${f(WEAR.grime)}*gm);c=mix(c,c*2.6+(kz==1.?${f(WEAR.pale)}:.08),${f(WEAR.scars)}*kz*sk);}
#endif
`;
