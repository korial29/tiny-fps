// Landfall's water, sand and smoke as the shader draws them (docs/BEACH.md): the GLSL of the sky's
// clouds, the sea's pixel and its chop, the sand's grain, the wet sand's mirror and the smoke's
// pixel, compiled only into Landfall's program (glsl.ts). Their geometry is shore.ts' and
// smoke.ts'. No DOM.
import { FRAME, HULL, ZED } from '../../shared/beach';
import { LIFT, REFRACT } from './data';
import { PIXEL_DEPTH, PIXEL_PLUME, PIXEL_SEA } from '../render/shader/pieces';

/** A number as a GLSL float literal, to seven significant digits. */
const glf = (v: number) => {
  const t = String(+v.toPrecision(7));
  return /[.e]/.test(t) ? t : `${t}.`;
};

/**
 * The sea's chop, in WATER: seven waves, the i-th of wavenumber 0.6 e^(0.66 i) per metre, heading
 * (i - 2) × 0.8 rad, speed 1.3 √k and phase 5 × the heading. Their constants are worked out here and
 * written into the shader: the GPU computed them per pixel in a loop whose length depended on the
 * distance, which it could not unroll (some 0.9 ms a frame on Landfall at DPR 2).
 */
export const CHOP = Array.from({ length: 7 }, (_, i) => {
  const [k, a] = [0.6 * Math.exp(0.66 * i), (i - 2) * 0.8];
  return { k, dx: Math.cos(a), dz: Math.sin(a), speed: Math.sqrt(k) * 1.3, phase: a * 5 };
});

/** One wave of CHOP added to the slope `gd` at the warped point `w`, weighed by `m` (GLSL), faded out where it is finer than the pixel `pf`. */
const wave = ({ k, dx, dz, speed, phase }: (typeof CHOP)[number], m: string) =>
  `gd+=vec2(${glf(dx)},${glf(dz)})*cos(dot(vec2(${glf(k * dx)},${glf(k * dz)}),w)-T*${glf(speed)}${phase < 0 ? '' : '+'}${glf(phase)})*(1.-smoothstep(.15,.6,${glf(k)}*pf))*${m};`;

/**
 * The chop's slope `gd` at the point `s` of the plan, `ds` metres from the eye, over `d` metres of
 * water (GLSL, each an expression; `pf` the pixel's size there must be declared): the warped point
 * `w`, CHOP's five longest waves, its two shortest within 18 m of the eye, fading out from 6 m (none
 * when `ds` is null), and the chop calmed where the water is shallowest. WATER's normal and the bed's refraction (GRAIN)
 * read the same waves, so the wobble follows the surface drawn over it.
 */
const SLOPE = (
  s: string,
  ds: string | null,
  d: string,
) => `vec2 w=${s}+1.5*vn(${s}*.09+T*.04),gd=vec2(0);
${CHOP.slice(0, 5)
  .map(v => wave(v, '.055'))
  .join('')}
${
  ds === null
    ? ''
    : `if(${ds}<18.){float m=.04-.04*smoothstep(6.,18.,${ds});${CHOP.slice(5)
        .map(v => wave(v, 'm'))
        .join('')}}
`
}gd*=.35+.65*smoothstep(0.,.6,${d});`;

/** How far under its sheet the waterline is at a point `q` of the plan, in GLSL: it comes and goes between 0 and 2 LIFT. */
const SWASH = `${LIFT}+${LIFT}*sin(T*.55+q.y*.13+4.*vn(q*.05))`;

/**
 * The sky's low clouds, in K0(): `s` the sky's colour in the direction `d`. A layer seen from
 * under, kept to a band over the horizon, drifting.
 */
export const SKY = `if(d.y>0.){vec2 q=d.xz/(d.y+.1)*2.+T*.003;float f=vn(q)+.5*vn(q*2.3+5.)+.25*vn(q*5.1);
f=smoothstep(1.05,1.4,f)*smoothstep(0.,.05,d.y)*(1.-smoothstep(.12,.4,d.y));
s=mix(s,vec3(1.22,1.2,1.17)*(.8+.3*max(dot(d,O),0.)),f*.9);}`;

/**
 * The sea's pixel, in main(), given `fog`: the share of haze over it, an expression of `ds`, the
 * distance to the eye. It is drawn twice, blended: with Z at 2 what the water lets through of
 * what is under it (red goes first, so pale sand turns turquoise, then blue), and with Z at 1 the
 * light it adds: what the water scatters, the sky mirrored on its waves (more at a grazing angle),
 * the sun's glitter, the foam along the sand and the haze. PIXEL_SEA and PIXEL_DEPTH: the pixel mode's seams. The normal's chop is CHOP's waves; within 18 m of the eye its
 * two shortest (39 and 20 cm) add to it, fading out from 6 m; past 18 m they are not computed.
 */
export const WATER = (fog: string) => `{vec2 q=P.xz;float d=C.x-(${SWASH});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${fog},fo;vec3 V=(E-P)/ds;
${SLOPE('q', 'ds', 'd')}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${PIXEL_SEA}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${PIXEL_DEPTH}vec3 tr=exp(-vec3(.42,.07,.055)*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
float sv=mix(texture(D,vec4(sq.xy,0,sq.z-.0004)),1.,smoothstep(.8,1.,max(max(abs(sq.x-.5),abs(sq.y-.5)),abs(sq.z-.5))*2.));
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(vec3(.02,.42,.5),vec3(.004,.09,.3),1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`;

/**
 * The bed under the water bent by the chop, at the start of GRAIN: `wl` the waterline's height and
 * `dp` the depth under it, then the plan's point `q` moved by the slope of the waves where the view
 * crosses the surface (`sq`, straight over the bed when looking down, further toward the eye at a
 * glance), times the water's depth (REFRACT). The five long waves only: the two shortest (39 and
 * 20 cm) bent the lookup more than their own length over half a metre of water, so the bed folded
 * over itself in kinks. The bed's colour, bump, burn and caustics all read
 * `q` after it, so they wobble together; nothing moves at the waterline, where `dp` is 0, nor where a
 * pixel passes 5 to 10 cm, as the caustics fade.
 */
const [F0, F1] = REFRACT.FADE;
const BENT = `if(y<.42){wl=${LIFT}-(${SWASH});dp=wl-y;
if(dp>0.&&dp<${glf(F1)}&&pw<.1){float pf=pw,rh=min(dp,${glf(REFRACT.HOLD)})*(1.-smoothstep(${glf(F0)},${glf(F1)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${SLOPE('sq', null, 'dp')}
q-=gd*${glf(REFRACT.BEND)}*rh;}}`;

/** The middle of the hull's middle section and the nose's end, where the fire was hottest: x, metres. */
const HOT = [(HULL.sections[1][0] + HULL.sections[1][1]) / 2, HULL.sections[2][1] - 2];
/**
 * The track of the landing, at the end of GRAIN: the furrow's floor and the inner slopes of its
 * banks are no longer sand but burnt earth, a crust of grey-black ash cracked into plates as dried
 * lava is; scorched sand over the banks' outer slopes, clean sand past them. `wd` is the distance
 * from the line, pulled about by noise: shortest at HOT, where it burnt hardest, so the track is
 * widest there; gone out to sea some 15 m behind the waterline (the bed is dark through the
 * shallows) and past the nose, where it opens into the fan the forest burnt in (jungle.ts).
 *
 * The plates are the cells of points scattered one a square (`u`, warped so their sizes differ):
 * `ck` is 0 in the crack between the two nearest and 1 on a plate, `id` the plate's own number. A
 * plate is ash or sand whole, so the crust's edge is broken along cracks, and the scorched sand
 * by it is cracked too, less and less out to where `wd` ends the piece. The ash replaces the
 * sand's colour and bump, ripples and grain with them: matt, paler where ash dusts the plates'
 * tops, black and sunk in the cracks (`h`, on a wider slope than the black: one a pixel wide glints), which glow a dull orange under the hull at HOT. It
 * takes the wet sand's mirror away (`bw`) but for a few patches melted to glass, which are
 * flat.
 */
const CHAR = `float cz=abs(q.y-${ZED / 2}.);if(cz<40.){
float ht=max(max(1.-abs(q.x-${HOT[0]}.)/26.,1.-abs(q.x-${HOT[1]}.)/14.),0.),
wd=cz/(1.+1.2*smoothstep(${HOT[1] - 14}.,${HOT[1] + 6}.,q.x))+6.*vn(vec2(q.x*.06,q.y*.15))+30.
-30.*smoothstep(8.,20.,q.x)*(1.-smoothstep(${HOT[1] + 8}.,${HOT[1] + 26}.,q.x))-3.*ht;
if(wd<29.)c*=mix(vec3(1),vec3(.13,.09,.07),(1.-smoothstep(18.,29.,wd))*(.7+.3*vn(q*.7)));
if(wd<19.){vec2 u=q*2.5+2.*vn(q*.3),ic=floor(u),fc=fract(u);float d1=9.,d2=9.,id=0.;
for(int j=0;j<9;j++){vec2 g=vec2(j%3,j/3)-1.,o=ic+g,pt=g+vec2(h3(vec3(o,1)),h3(vec3(o,2)))-fc;float d=dot(pt,pt);
if(d<d1){d2=d1;d1=d;id=h3(vec3(o,3));}else if(d<d2)d2=d;}
float fk=1.-smoothstep(.3,1.,pw*8.),e=sqrt(d2)-sqrt(d1),fe=fk*min(19.-wd,1.),ck=mix(1.,smoothstep(0.,.1,e),fe),cb=mix(1.,smoothstep(0.,.25,e),fe),a=step(wd+1.5*id,18.),gl=a*smoothstep(.8,.86,vn(q*.3));
h=cb*mix(h,.02+f2*.012*vn(q*5.),a)*(1.-gl);c*=.4+.6*ck;
c=mix(c,vec3(1,.94,.88)*(.03+.05*id+.2*ck*vn(q*2.5)*vn(q*9.))*ck*(1.-.7*gl)+vec3(2.,.4,.05)*(1.-ck)*fk*ht*step(.75,id)*smoothstep(9.,4.,cz),a);
bw=mix(bw,gl,a);}}`;

/**
 * The sand's pixel, in main(), before its normal is taken (in the forest, from a few metres past
 * the first trees, no dunes nor ripples: a floor of litter, browner, softly mottled and without the sand's fine grain, `fo`): `c` its colour, `h` its height for the
 * bump, `pw` the pixel's size on it. Dunes (ridges some 7 m apart and broad mounds, on the dry
 * sand only, from 0.4 m over the water), patches, dimples the size of a footprint, wind ripples and
 * grain down to some 3.5 cm. The bump and colour octaves are gradient noise (`gn`), not value noise: its slope is zero at every lattice node, which lit one glint per node on the wet sand. Each octave has its own rotated domain and fades out from about 6 px per cell, so the 2×2 quad derivatives leave no moiré. `bw` is how wet it is (its shine drops by 85 % from 0 to 30 cm deep, no shine under water) is how wet it is: dark and smooth
 * up to where the sea last ran. `lc` is the light's net on the bed under the water (caustics, added
 * in WET once the sun's shadow is known): the creases of two warped
 * gradient noises that drift across each other, so it never repeats, from 30 cm deep, fading from 1.5 to 6 m deep and where
 * a pixel passes 4 cm (its lines broaden and dim first), so it never shimmers far away.
 *
 * Each noise is worked out only where its weight is not 0: the finest grain shows within a few
 * metres of the eye, and nothing is wet from 0.42 m over the water on.
 */
export const GRAIN = `{vec2 q=P.xz;float y=P.y-${FRAME.water}.,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
${BENT}
bw=y<.42?1.-smoothstep(.08,.3+.12*vn(q*.4),y):0.;
float fo=smoothstep(${FRAME.trees + 4}.,${FRAME.trees + 10}.,q.x),rp=fo>=1.||f1<=0.?0.:sin((dot(q,vec2(.95,.3))+1.2*vn(q*.3))*18.)*smoothstep(.3,.7,vn(q*.07+5.))*f1*(1.-.6*bw)*(1.-fo);
float dw=smoothstep(.4,1.6,y)*(1.-fo),gc=0.;
if(dw>0.){float dr=dot(q,vec2(.27,.86))+2.5*vn(q*.04);h+=dw*(.24*(sin(dr)+.35*sin(2.*dr))*smoothstep(.2,.7,vn(q*.025+7.))+1.1*gn(mat2(.8,.6,-.6,.8)*q*.06));}
h+=.018*rp;
if(pw*13.<1.)h+=(1.-smoothstep(.4,1.,pw*13.))*.03*gn(q*2.2);
if(pw*36.<1.)h+=(1.-.5*bw)*(1.-smoothstep(.4,1.,pw*36.))*.01*gn(mat2(.8,.6,-.6,.8)*q*6.+3.);
if(fo<1.){
if(pw*90.<1.)gc+=(1.-smoothstep(.4,1.,pw*90.))*.06*gn(mat2(.6,.8,-.8,.6)*q*37.+5.);
if(pw*170.<1.)h+=(1.-.5*bw)*(1.-smoothstep(.4,1.,pw*170.))*.005*gn(mat2(.6,-.8,.8,.6)*q*28.)*(1.-fo);
if(pw*420.<1.)gc+=(1.-smoothstep(.4,1.,pw*420.))*.13*gn(mat2(.8,-.6,.6,.8)*q*170.);}
c*=(1.+.2*gn(mat2(.6,.8,-.8,.6)*q*.13+9.))*(1.+.05*rp+(1.-fo)*gc);
c*=mix(vec3(1),vec3(.52,.47,.4),bw);
if(fo>0.){float m=.6*vn(q*.3+3.)+.4*vn(q*.9+8.);h+=fo*.05*vn(q*.9);c=mix(c,c*vec3(.82,.76,.66)*(1.-.3*smoothstep(.25,.85,m))*(1.+.06*f2*(vn(q*2.7)-.5)),fo);}
if(y<.42){
if(dp>0.&&dp<6.&&pw<.1){vec2 p=q+.7*vec2(gn(q*.7+T*.12),gn(q*.7+7.-T*.1));float k=9./(1.+30.*pw);
lc=.22*(pow(max(1.-abs(gn(mat2(.8,.6,-.6,.8)*p*1.1+T*.14)),0.),k)+pow(max(1.-abs(gn(mat2(.4,-.92,.92,.4)*p*1.7-T*.17)),0.),k))*(1.-smoothstep(.04,.1,pw))*smoothstep(0.,.3,dp)*(1.-smoothstep(1.5,6.,dp));}
bw*=(.35+.65*smoothstep(wl+.12,wl,y))*(1.-smoothstep(0.,.1,dp));}${CHAR}}`;

/** The caustics' cyan-white, times their strength lc where the sun reaches (WET). */
export const CAUSTIC_TINT = 'vec3(1.6,2.,2.2)';

/** The wet sand's mirror, in main(), after the light: `k` the sky its normal reflects (capped, or the sun's disc shows in it as white flecks), `fr` the fresnel term; then the caustics, cyan-white, where the sun reaches (`sv`). */
export const WET = `c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${CAUSTIC_TINT};`;

/**
 * The smoke's and the flames' pixel, in main(), given `fog` as the sea's: the share of haze over
 * it, an expression of `ds`. Blended with its colour times its alpha: a flame has none and only
 * adds its light. A ball is see-through at its outline (`a`), so no edge of it shows; what shows
 * is a noise in the world, the same through every ball, that climbs and drifts with the wind. The
 * smoke thins as it rises, is lit on the sun's side and from under by its fire, and fades out
 * within three metres of the eye. A flame is the same noise, faster, cut ever narrower up its
 * height (C.x), white-yellow at its heart and bright enough to bloom. C.x is clamped to [0, 1]:
 * where a small ball's face only grazes a pixel's samples it is extrapolated far out, and
 * exp(-h * 22) overflowed to infinity; the NaN it made came out as white squares in the bloom
 * (the user, 2026-11-25), as the fog's did on Tranquility (render.ts). PIXEL_PLUME: the pixel
 * mode's seams, once in the flame and once in the smoke.
 */
export const PLUME = (fog: string) => `{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${PIXEL_PLUME}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${fog})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${PIXEL_PLUME}c=mix(c,F.rgb,${fog});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`;
