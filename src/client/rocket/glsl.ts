// The puffs' own small program: a quad an instance, turned to the eye and aged by the GPU.
import { FOG_LAYER, FOG_RISE } from '../render/constants';
import { DITHER } from '../render/shader/pieces';

/**
 * T is the time, E the eye, R and G the view's right and up. Smoke and fire slow down as they go,
 * turn as they swell, and thin out right before the eye (but a VENT's, which is always there). So does a trail seen
 * end on, where all its puffs line up: he who fires down it would see nothing else. Their
 * depth is taken nearer by a part of their radius: a ball of fire is not cut flat by the floor it burst on.
 */
export const PUFF_VERT = `#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;
uniform mat4 m;uniform vec3 E,R,G;uniform vec4 F;uniform float T,U;
out vec2 v,w;flat out vec4 k;flat out float h;
void main(){float kind=floor(c.z),al=fract(c.z),t=kind>1.5?0.:(T-a.w)/b.w;gl_Position=vec4(2,2,2,1);
if(t<0.||t>=1.)return;
int i=int[](0,1,2,2,1,3)[gl_VertexID];vec2 q=vec2(i&1,i>>1)*2.-1.;vec3 p=a.xyz,o;v=w=q;
if(kind>1.5){vec3 d=normalize(E-p),x=b.xyz-d*dot(b.xyz,d);float l=length(x);x=l>1e-3?x/l:R;
o=x*(q.x*(c.x+l*.5)+l*.5)+cross(d,x)*q.y*c.x;}
else{float s=t*b.w;vec3 vel=b.xyz;if(kind==-1.){vel=(fract(c.w*vec3(57.3,113.7,231.1))-.5)*1.1;float e=length(cross(b.xyz,normalize(E-p)));al*=min(9.*e*e,1.);}
float r=mix(c.x,c.y,kind>.5?1.-pow(1.-t,3.):sqrt(t)),n=c.w*6.283+(c.w-.5)*(kind>.5?1.6:1.1)*t;
p+=vel*(1.-exp(-4.*s))*.25;p.y+=(kind>.5?.5:.16)*s;
v=mat2(cos(n),sin(n),-sin(n),cos(n))*q;o=(R*q.x+G*q.y)*r;
if(kind>-1.5)al*=smoothstep(r*.4,r*.4+1.3,length(E-p));if(al<.03)return;}
vec3 d=E-p;float D=length(d);gl_Position=m*vec4(p+o,1);
vec4 n=m*vec4(p+o+d/D*min(length(o)*.8,D*.4),1);gl_Position.z=n.z/n.w*gl_Position.w;
k=vec4(kind,t,al,c.w);h=1.-exp(-F.a*D*(1.+${FOG_LAYER}*exp(${FOG_RISE}*(U-E.y))));}`;

/**
 * N the billows (noise.ts), L the smoke's colour toward the sun and K away from it, S the sun in the
 * view. Colours come out times their opacity; a glow has none and adds. V greys it in a vision. A layer under 1.6 % is
 * left out: the scene's 11-11-10 bit floats round it to a green tint, a hundred layers deep. Pd:
 * the pixel mode's (Art.puffs): the flames' and flashes' opacity in Pd.x steps, dithered (pxd()),
 * the smoke solid in flat greys with a dithered fringe (pxs() with the gain Pd.y, pxg()); 0, none.
 */
export const PUFF_FRAG = `#version 300 es
precision highp float;in vec2 v,w;flat in vec4 k;flat in float h;uniform sampler2D N;uniform vec3 L,K,S;uniform vec4 F;uniform float V;uniform vec2 Pd;out vec4 o;
${DITHER}void main(){float q=1.-dot(w,w),t=k.y,a;vec3 c;if(q<=0.)discard;
if(k.x>1.5){q=max(1.-dot(w*vec2(1.,1.35+.75*w.x),w*vec2(1.,1.35+.75*w.x)),0.)*(1.-.3*w.x);float g=q*q*q;c=(vec3(1.3,.36,.05)*q*q+vec3(1.5,1.1,.6)*g*g)*k.z;a=min(q*q*.7,.8)*k.z;}
else{float e=k.x>.5?.7*t*(1.-q):0.,s=sin(e),z=cos(e);
vec2 u=mat2(z,s,-s,z)*v*(k.x>.5?.24:.2)+k.w*vec2(7.3,3.1);vec2 n=texture(N,u).rg;
if(k.x<.5){float d=q+(n.r-.5)*.9-.2*t;a=smoothstep(.05,.7,d)*k.z*(1.-t*t)*(1.-.2*t)*smoothstep(0.,.03,t);
float y=clamp(.5+.5*dot(normalize(vec3(w,sqrt(q))+vec3(n-.5,0)*.8),S),0.,1.);
c=mix(K,L,y*(.6+.4*n.r));if(k.x<-1.5)c=mix(K*.45,L*.7,y*y*(.5+.5*n.r));c+=vec3(1.3,.5,.12)*exp(-t*45.)*q;}
else{float d=q*1.1+(n.r-.5)*.95,y=.72+.7*q+(n.r-.5)*.75-1.45*t;a=smoothstep(0.,.5,d-.04-.55*t*t)*k.z*(1.-smoothstep(.55,1.,t));
c=mix(vec3(.34,.07,.018),vec3(1.15,.27,.03),smoothstep(0.,.45,y));c=mix(c,vec3(2.1,.95,.22),smoothstep(.4,.8,y));c=mix(c,vec3(2.6,2.1,1.3),smoothstep(.85,1.4,y));}
if(a<.016)discard;c*=a;}
if(Pd.x>0.){float s=k.x<.5?pxs(a,Pd.y):floor(a*Pd.x+pxd())/Pd.x;c=(k.x<.5?pxg(c/max(a,1e-4)):c/max(a,1e-4))*s;a=s;if(s<=0.)discard;}
c=mix(c,F.rgb*a,h);if(V>0.)c=dot(c,vec3(.3,.59,.11))*vec3(.55,.8,1.2);o=vec4(c,a);}`;
