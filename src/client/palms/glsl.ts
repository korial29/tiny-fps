// Landfall's palms and ferns in the scene's shaders, brought by its chunk (Decor.instanced,
// Decor.fade, Decor.forest) and spliced into the generic code of instances/glsl.ts.
import { BARK, LEAF } from '../foliage/layers';
import { DRY } from '../jungle/constants';

/**
 * VERT's instance mode for a palm (//INSTANCE): its variant's trunk stretched to its height and
 * its crown scaled on top, turned, leant by its top as palm() leans it, swayed by the wind, singed
 * as singe() would (jungle/constants.ts); its point in its own frame for the bark (Lp).
 */
export const PALM_INSTANCE = `bool tk=abs(c.z-(${BARK}))<.0008;float hv=Pc.w,H=hv*Pb.x;vec3 q=p;
if(tk){q.xz*=Pc.x;q.y*=Pb.x;}else{q.y-=hv;q*=Pb.w;q.y+=H;}
float cs=cos(Pa.w),sn=sin(Pa.w);q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z);
float t=tk?clamp(q.y/H,0.,1.):1.,ph=Pc.z;
q.xz+=(Pb.yz+vec2(sin(T*.8+ph),sin(T*.63+ph*1.3))*.012*H)*t*t;
if(!tk){float e=length(p-vec3(0,hv,0));q.y+=.05*e*sin(T*2.3+ph+e);}
P=Pa.xyz+q;N=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);Rp=P;Wa=0.;C=c;
float b=Pc.y;if(b>0.){float k=min(2.*b,1.),f=1.-max(2.*b-1.2,0.),g=4.*c.y;C.xyw=(c.xyw+(vec3(${DRY.join(',')})*g-c.xyw)*k)*f;}
Lb=vec3(-1);Lp=p+vec3(0,2.*ph,0);`;

/**
 * FADE's pixel (//FADE): a fern's leaflet is a triangle (frond(): rib's foot, rib's end, tip, VERT's
 * Lb); only a blade is kept in it, an ellipse rounded on both sides that the triangle's sides
 * sharpen to a point at the tip, narrow at the rib (no vertex more); within 12 m, past which a
 * triangle reads as one. Not on a palm (Lb -1), nor on a fern's far block (MASS, off LEAF by more than
 * the band here).
 */
export const FERN_BLADE = `if(Lb.x>=0.&&abs(C.z-(${LEAF}))<.0003&&dot(P-E,P-E)<144.){float t=Lb.z,s=Lb.x+Lb.y,x=s>1e-4?(Lb.y-Lb.x)/s*(1.-t):0.,y=t-.38;if(x*x*4.+y*y*2.6>1.)discard;}`;

/**
 * The land's per-layer paint (//FOREST), under FADE: a palm's bark in its own frame (VERT's Lp).
 * The scars of its fallen fronds ring it every 22 cm, bent by one 2D noise stretched up the trunk,
 * and fine streaks run along it. Each fades out as it gets finer than a pixel (`pw`, metres a
 * pixel), not at a set distance: the rings show as far as the screen can draw them, the streaks
 * only close up, and nothing shimmers. One noise at most, none past the rings' bend (two 3D
 * noises cost 1.2 ms on trunks filling the view).
 */
export const BARK_PIXEL = `
#ifdef FADE
if(abs(L-(${BARK}))<.0008){float kr=1.-smoothstep(.3,1.,pw*14.);if(kr>0.){float kn=1.-smoothstep(.3,1.,pw*38.),kf=1.-smoothstep(.3,1.,pw*55.),a=kn>0.?vn(vec2((Lp.x+Lp.z)*18.,Lp.y*.6)):.5,b=kf>0.?.5+.5*sin((Lp.x*.8-Lp.z)*110.+a*6.):.5,r=.5+.5*sin(Lp.y*28.+3.*kn*(a-.5)),fb=.6*a+.4*b;c*=mix(1.,.7+.6*fb,kn)*(1.-.3*kr*smoothstep(.5,.95,r));h+=kn*.015*fb-kr*.02*r;}}
#endif
`;

/**
 * A fern's leaflet close up (//FOREST, under FADE): a pale midrib from the frond's rib to the tip,
 * veins slanting off it toward the tip, the leaf darker between them and at its edge. All of it from
 * the triangle's corners (VERT's Lb, as FERN_BLADE): no noise and no texture read, for leaves lie
 * many deep. It fades out as the veins get finer than a pixel (`pw`), and by 12 m, where the blade
 * ends. Not on a palm (Lb -1), nor on a fern's far block (MASS).
 */
export const FERN_VEINS = `
#ifdef FADE
if(Lb.x>=0.&&abs(L-(${LEAF}))<.0003){float kv=(1.-smoothstep(.3,.9,pw*25.))*(1.-smoothstep(8.,12.,length(P-E)));if(kv>0.){float t=Lb.z,x=abs(Lb.y-Lb.x),v=abs(fract(t*9.-x*7.)*2.-1.),y=t-.38,r=x*x*4.+y*y*2.6;c*=mix(1.,(.8+.16*v+.12*smoothstep(.85,1.,v))*(1.-.3*r*r),kv);c=mix(c,c*1.35+vec3(.02,.02,.008),kv*(1.-smoothstep(.006,.026,x)));}}
#endif
`;
