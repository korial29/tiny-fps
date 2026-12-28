// The marks' program: each fragment multiplies what is drawn under it (blend ZERO, SRC_COLOR), so a
// mark takes the light, the shadow and the pixel mode's bands of the wall it is on. Each shape is
// drawn in a few flat tones with a ragged edge, never the same twice (the mark's seed), softened
// where its pixels are wide and gone before it is one pixel: no shimmer far off.
import { FADE, SHAPE, STYLE, UPRIGHT } from './data';

const S = Object.fromEntries(Object.entries(SHAPE).map(([k, v]) => [k, `${v}.5`])) as Record<
  keyof typeof SHAPE,
  string
>;

/** Seconds each shape takes to come: a scorch shows as the molten metal over it cools (melt/ MELT), soot under its fireball. */
const [SLOW, FAST] = ['2.2', '.12'];

/**
 * The vertices: aged by the clock T.x, drawn a little toward the eye along its own ray, so over their
 * face with no flicker and at the same place on screen.
 */
export const MARK_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec2 c;
uniform mat4 m;uniform vec3 E;uniform vec2 T;
out vec3 q;flat out vec3 k;out float A;
void main(){
if(T.x>=c.y){gl_Position=vec4(2,2,2,1);return;}
float g=T.x-c.x,d=distance(a.xyz,E);
q=b.xyz;k=vec3(mod(floor(b.w),8.),a.w,floor(b.w/8.)*8.);
A=fract(b.w)*(k.x<${S.SCORCH}?smoothstep(.4,${SLOW},g):k.x<${S.SOOT}?smoothstep(0.,${FAST},g):1.)
*clamp((c.y-T.x)/${FADE.toFixed(1)},0.,1.)*exp(-T.y*d);
gl_Position=m*vec4(a.xyz+(E-a.xyz)/max(d,1e-3)*min(d*.2,.012+.004*d),1);}`;

/**
 * `S(e, x)`: 1 inside `e`, 0 outside, over a pixel. `fine`: the finer grain goes first as the mark
 * gets small. `bare`: stone laid bare on a dark wall (data.ts STYLE), cooler than the wall, as a
 * warmer one reads as embers. `y`: TIGHT soot has shorter streaks, a wide dark heart and no patch
 * adrift.
 */
export const MARK_FRAG = `#version 300 es
precision highp float;
in vec3 q;flat in vec3 k;in float A;out vec4 o;
float px;
float h(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float h3(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f*=f*(3.-2.*f);vec2 e=vec2(0,1);
return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),
mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float S(float e,float x){float w=max(px*.7,.03);return 1.-smoothstep(e-w,e+w,x);}
void main(){
px=max(length(dFdx(q)),length(dFdy(q)));
float far=1.-smoothstep(.45,1.,px);
if(A*far<.004)discard;
vec2 p=q.xy;vec3 c=vec3(1);float r=length(p),s=k.y;
float fine=1.-smoothstep(.12,.3,px);
bool pale=k.z==${STYLE.PALE}.;vec3 bare=vec3(3,3.15,3.2);
if(k.x<${S.SCORCH}){
float e=r+((n(p*2.6+s)-.5)*.75+(n(p*7.+s*3.)-.5)*.35*fine)*min(1.,r*2.5);
c=mix(c,pale?bare:vec3(.72,.69,.66),S(pale?.84:.74,e));c=mix(c,vec3(.44,.41,.39),S(.5,e));c=mix(c,vec3(.2,.18,.17),S(.27,e));
c=mix(c,vec3(.55),step(.84,n(p*9.+s))*S(.9,r)*step(.5,r)*fine);
c=mix(vec3(1),c,S(.95,r));
}else if(k.x<${S.SOOT}){
r=length(q);vec3 w=q/max(r,1e-3);
float y=k.z==${STYLE.TIGHT}.?.4:1.;
float e=r*(1.05+.57*y-1.15*y*(.62*n3(w*3.1+s)+.38*n3(w*8.+s*2.)))+(n3(q*6.+s)-.5)*.34*y-.08*(1.-y)+(n3(q*17.+s)-.5)*.14*fine;
vec3 u=cross(dFdx(q),dFdy(q));
c=mix(c,pale&&abs(u.y)<${UPRIGHT}*length(u)?bare*.62:vec3(.8,.78,.76),S(.88,e));c=mix(c,vec3(.55,.52,.5),S(.68,e));c=mix(c,vec3(.3,.27,.25),S(.46,e));
c=mix(vec3(1),c,S(.96,r));
}else if(k.x<${S.CHIP}){
float e=r+(n(p*3.4+s)-.5)*.7*min(1.,r*2.5)+(n(p*9.+s)-.5)*.2*fine;
c=mix(c,vec3(.8),S(.9,e+.1));
c=mix(c,p.y+(n(p*4.+s)-.5)*.5>0.?pale?bare*.7:vec3(.55,.54,.53):pale?bare:vec3(1.16,1.15,1.12),S(pale?.9:.62,e));
c=mix(c,vec3(.17),S(.3,e));c=mix(vec3(1),c,S(.95,r));
}else if(k.x<${S.DENT}){
float e=r+(n(p*3.+s)-.5)*.35;
c=mix(c,vec3(.7),S(.8,e));c=mix(c,p.y>.1?vec3(.5):pale?bare:vec3(1.4),S(.52,e));c=mix(c,vec3(.2),S(.33,e));
}else if(k.x<${S.STAR}){
float a=atan(p.y,p.x)*1.11408+(n(p*4.+s)-.5)*.12*r+s,i=mod(floor(a+3.5),7.);
float l=abs(fract(a+.5)-.5+(h(vec2(i,s+5.))-.5)*.5)*r/1.11408,w=.016+px*.6;
float t=(1.-smoothstep(w*.5,w*1.6,l))*S(.45+.5*h(vec2(i,s)),r);
t=max(t,(1.-smoothstep(w*.5,w*1.6,abs(r-.32-.1*n(p*5.+s))))*step(.45,h(vec2(i+9.,s))));
c=mix(c,vec3(1.75),t*.9);c=mix(c,vec3(.25),S(.11,r+(n(p*9.+s)-.5)*.08));
}else if(k.x<${S.GASH}){
float a=s*1.7,x=dot(p,vec2(cos(a),sin(a))),y=dot(p,vec2(-sin(a),cos(a)))+(n(vec2(x*4.,s))-.5)*.14;
float w=.12*sqrt(max(1.-x*x*1.25,0.))*(.7+.6*n(vec2(x*6.+s,3)));
c=mix(c,pale?bare:vec3(1.16),(1.-smoothstep(w,w+max(px,pale?.12:.05),abs(y+.05)))*step(.01,w));
c=mix(c,vec3(.2),(1.-smoothstep(w*.75,w*.75+max(px,.03),abs(y)))*step(.01,w));
}else{
float e=r+(n(p*3.+s)-.5)*.5;
c=mix(c,vec3(.86),S(.85,e));
c=mix(c,mix(vec3(1.14),vec3(.58),smoothstep(-.2,.2,p.y)),1.-smoothstep(.3,.62,e));
c=mix(vec3(1),c,S(.95,r));}
o=vec4(mix(vec3(1),c,A*far),1);}`;
