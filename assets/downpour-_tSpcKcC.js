import{t as e}from"./shader-C0jAK5Zj.js";import{S as t,_ as n,a as r,b as i,c as a,d as o,f as s,g as c,h as l,i as u,l as d,m as f,n as p,o as m,p as h,r as g,s as _,t as v,u as y,v as b,x,y as S}from"./strikes-CJsnH72f.js";import{c as C,d as ee,f as te,i as ne,l as re,p as w,s as ie,t as ae}from"./glsl-D2TvGbvG.js";import{P as oe,Y as se,g as ce,j as T,m as le}from"./data-ZU821ZwE.js";import{Hm as ue,Kp as de,Kv as et,MD as tt,Mm as nt,Rm as rt,Sm as E,bf as it,hA as at,hD as ot,qp as st,qv as ct}from"./index-CHlkWhma.js";import{a as lt}from"./data-BFktovQA.js";import{a as D,c as ut,i as O,o as k,t as dt}from"./schedule-BbEyG1cB.js";var{layer:en,tile:A,broad:tn,gain:nn,high:rn,soaked:an,pool:on}=lt,j=`vec2(.8,.6)`,M=(e,t,n=``)=>`textureGrad(S,vec3(${e}*mp*${w(1/t)}${n},${en}.),${e}*mx*${w(1/t)},${e}*my*${w(1/t)})`,sn=`float mk=bs?clamp((${w(se)}-L)*${w(1/oe)},0.,1.):0.,mq=0.;
if(mk>.01){if(mk>.98)mk=1.;const mat2 ma=mat2(.87,.5,-.5,.87),mb=mat2(-.42,.91,-.91,-.42),mc=mat2(.34,.94,-.94,.34);
vec2 mp=P.xz+P.y*${j},mx=dx.xz+dx.y*${j},my=dy.xz+dy.y*${j};
vec4 md=${M(`mc`,tn)},mt;float mw=smoothstep(.4,.56,md.a);
if(mw<1.)mt=${M(`ma`,A)};
if(mw>0.){vec4 me=${M(`mb`,A,`+.37`)};mt=mw<1.?mix(mt,me,mw):me;}
float mh=mt.a+.5*(md.a-.48),up=smoothstep(.6,.9,n.y),ms=1.-smoothstep(${an.map(w).join(`,`)},c.r),ml=mix(.06,.4,ms)+.45*(1.-smoothstep(${on.map(w).join(`,`)},c.r)),mf=1.-smoothstep(.6,2.5,pw*${w(128/A)}),mm=smoothstep(ml+.3,ml,mh);
mq=mk*up*smoothstep(ml+.04,ml-.04,mh);
c*=mix(vec3(1),mt.rgb*${w(nn)}*(.76+.5*md.a)*(1.-.4*mm)*(1.-.35*mq),mk);
h+=mk*mf*${w(rn)}*max(mh,ml*up);bw=max(bw,mk*up*(.28+.35*mm));}
`,N=e=>`vec3(${e.map(w).join(`,`)})`,{foot:P,up:F,high:cn,rays:I,rgb:ln,near:un,breath:L}=_,dn=Math.hypot(...F),R=F.map(e=>e/dn),z=(cn-P[1])/R[1],er=[P[0]+R[0]*z,P[2]+R[2]*z],B=`(1.+${w(L[0])}*sin(T*${w(L[1])})*sin(T*${w(L[1]*.37)}+1.))`,tr=`#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T;out vec2 U;out float a;
const vec4 Ry[${I.length}]=vec4[](${I.map(e=>`vec4(${e.map(w).join(`,`)})`).join(`,`)});
void main(){vec4 r=Ry[gl_InstanceID];int k=gl_VertexID;U=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.);
vec3 u=${N(R)},f=${N(P)}+vec3(r.x,0,r.y),q=E-f,x=cross(q,u);float l=length(x);
a=r.w*${B}*smoothstep(${w(un[0])},${w(un[1])},l/r.z);
gl_Position=a<.004?vec4(2,2,2,1):m*vec4(f+u*mix(${w(-14)},${w(z)},U.y)+x/max(l,1e-3)*U.x*r.z,1);}`,nr=`#version 300 es
precision highp float;in vec2 U;in float a;layout(location=0)out vec4 o;
void main(){float x=1.-U.x*U.x,k=a*x*x*(.82+.18*sin(U.x*9.+1.)*sin(U.x*4.3))*smoothstep(0.,.14,U.y)*smoothstep(1.,.78,U.y)*mix(.8,1.,U.y);
o=vec4(${N(ln)}*k,k);}`,rr=9.81,ir=x.map(([e,t,n])=>{let r=2*Math.PI/e;return{kx:r*Math.cos(t),kz:r*Math.sin(t),w:n,om:Math.sqrt(rr*r)}}),ar=[-60,60],V=e=>e.map(w).join(`,`),H=`float sw(vec2 q,float dp,out float H,out vec2 g){H=0.;g=vec2(0);float a,s;
${ir.map(({kx:e,kz:t,w:n,om:r})=>`a=dot(q,vec2(${V([e,t])}))-T*${w(r)};s=.5+.5*sin(a);H+=${w(n)}*s*s;g+=${w(n)}*s*cos(a)*vec2(${V([e,t])});`).join(`
`)}
float o=max(smoothstep(${V(i.out)},-q.x),smoothstep(${V(i.aside)},abs(q.y-${w(ar[1])}))),d=smoothstep(${V(i.shoal)},dp);
vec2 l=mix(vec2(${V(i.lanes)}),vec2(${V(i.open)}),o);g*=d*(l.x+l.y);
return d*(1.-smoothstep(${V(i.far)},length(q-vec2(${V(ar)}))))*((l.x+l.y)*H-l.x);}
`,[or,sr,cr,lr]=i.calm,ur=`#define CROWD
#ifndef INSTANCES
uniform float T;uniform vec3 E;
#endif
${H}void crowd(){if(abs(c.z+${w(5)})>.1)return;float h;vec2 g;
P.y+=sw(p.xz,c.x,h,g)*max(smoothstep(${V([or,sr])},length(P-E)),smoothstep(${V([cr,lr])},abs(E.y-${w(T)})));}
`,U=e=>e.map(w).join(`,`),W=e=>`vec3(${U(e)})`,dr=Math.hypot(h[0],h[2]),G=[h[0]/dr,h[2]/dr],K=`uniform sampler2D Hm;
float rf(vec2 p){vec2 u=(p-vec2(${U(l.at)}))/${w(l.side)}+.5;return any(greaterThan(abs(u-.5),vec2(.499)))?${w(l.low)}:${w(l.high)}-${w(l.high-l.low)}*textureLod(Hm,u,0.).r;}
`,ei=`${ae}#ifdef BEACH
uniform vec4 Lg;uniform vec2 Lh;uniform float Rd;
${K}${H}float vh(vec2 q);
float fb(vec2 p){return .52*vn(p)+.27*vn(p*2.13+3.)+.14*vn(p*4.31+7.)+.07*vn(p*8.9+1.);}
float zg(float h,float s){float r=0.,u,i;
${a.bends.map(([e,t],n)=>`u=h/${w(e)};i=floor(u);r+=${w(t)}*(mix(vh(vec2(i,s+${n}.)),vh(vec2(i+1.,s+${n}.)),u-i)-.5);`).join(``)}return r;}
vec3 rg(vec2 q,float c,float w){vec2 i=floor(q/c),f=fract(q/c)-.5;float h=vh(i+3.),t=T*w+h*5.,k=mod(floor(t),64.);t=fract(t);
vec2 e=f-.44*(vec2(vh(i+k*1.7),vh(i.yx+k*2.3+9.))-.5);float l=length(e),a=exp(-pow((l-t*.27)*c/.016,2.))*(1.-t)*step(vh(i.yx+k),.8);return vec3(e/max(l,1e-3)*a,a);}
#endif
`,ti=`if(Lh.x>0.){float f=dot(d.xz,Lg.xy);if(f>.2){float X=dot(d.xz,vec2(-Lg.y,Lg.x))/f*Lh.y,h=d.y/f*Lh.y,w=max(px*Lh.y/f*.7,1.),z=Lg.w*91.;
if(h>-9.&&h<${w(a.top)}&&abs(X)<420.){float x=abs(X-zg(h,z)),v=1.-smoothstep(w*.5,w*1.6,x),b;
${a.branches.map(([e,t,n],r)=>{let[i,o]=[e*a.top,t*a.top];return`b=${w(i)}-h;if(b>0.&&b<${w(o)})v=max(v,(.75-.6*b/${w(o)})*(1.-smoothstep(w*.35,w*1.2,abs(X-zg(${w(i)},z)-b*${w(n)}-zg(h,z+${r+1}7.)+zg(${w(i)},z+${r+1}7.)))));`}).join(`
`)}
s+=${W(a.rgb)}*Lh.x*(v+.1*exp(-x/22.))*smoothstep(${w(a.top)},${w(a.top*.8)},h)*exp(-Lh.y*.00022);}}}
`,ni={head:ei,sky:`#ifdef BEACH
{float y=max(d.y,0.);vec2 q=d.xz/(y+.17),v=vec2(${U(G)})*T*${w(d.drift)};
float a=fb(q*.6+v),b=fb(q*vec2(1.5,1.9)+a*2.2+v*1.7),t=.45*a+.55*b;
vec3 cl=mix(${W(d.dark)},${W(d.pale)},smoothstep(.28,.74,t));
if(d.y>.05){vec2 g=E.xz+d.xz/d.y*(${w(_.high)}-E.y)-vec2(${U(er)});float r=length(g)/${w(_.gap)};
if(r<2.2){r+=(fb(g*.028+vec2(T*.012,5.))-.47)*3.4+(vn(g*.11)-.5)*.35;cl+=${W(_.rim)}*smoothstep(1.9,.8,r)*(.4+t);cl=mix(cl,${W(_.sky)},smoothstep(.95,-.3,r)*.9*${B});}}
float az=atan(d.z,-d.x),sh=smoothstep(.45,.8,vn(vec2(az*3.5+T*.006,1.)))*smoothstep(.34,.02,y);
cl=mix(cl,H[4]*(1.-.12*sh),max(exp(-y*6.5),.4*sh));
if(Lg.z>0.){float al=max(dot(normalize(d.xz+1e-5),Lg.xy),0.);cl+=${W(d.glow)}*Lg.z*(.14+.85*pow(al,5.)*smoothstep(.95,.05,y))*(.35+1.1*t);}
s=mix(s,cl,smoothstep(-.06,0.,d.y));
${ti}}
#endif
`,own:`#ifdef BEACH
if(L<-4.5){vec2 q=P.xz,sg;float sH;sw(q,C.x,sH,sg);float d=C.x+P.y-WATERLINE-${w(T)}-(${te});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${re},fo;vec3 V=(E-P)/ds;
${ee(`q`,`ds`,`d`)}
gd*=1.25;gd+=sg*(1.-smoothstep(2.,8.,pf));
float rk=Rd*(1.-smoothstep(${U(f.fade)},pf))*smoothstep(0.,.12,d);vec3 ri=vec3(0);
if(rk>0.){${f.cells.map(([e,t],n)=>`ri+=rg(q+${n*7}.3,${w(e)},${w(t)});`).join(``)}gd-=ri.xy*rk*.55;}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${rt}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07)),op=smoothstep(1.,4.,C.x);
vec2 wq=vec2(dot(q,vec2(${U(G)})),dot(q,vec2(${w(-G[1])},${w(G[0])})));
float wf=vn(wq*vec2(.4,1.)-vec2(T*.5,0.))*.6+.4*vn(wq*vec2(1.3,3.1)-vec2(T*.8,3.)),wb=vn(wq*vec2(2.6,6.3)-vec2(T*.9,0.))*.6+.4*vn(wq*vec2(6.,14.));
fo=smoothstep(.03+.06*fn,0.,d)+.7*smoothstep(.3,.6,fn-.45*wb+.17+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.55,d));
fo+=op*(smoothstep(.0,.3,wf*(.45+.95*sH)-.29-.42*wb)*.42+.2*smoothstep(.6,.8,vn(wq*vec2(.09,.9)+vec2(-T*.05,2.*wf)))*(1.-wb));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${nt}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
${ue}
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.08;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.3))*(.55+1.5*op*sH*sH)*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+min(K1(r,0.),1.)*fr)*(1.-fo)+(fo*.72+ri.z*rk*.16)*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}
#endif
`,surface:`${C}#ifdef BEACH
${sn}float wt=0.,pd=0.;
#ifndef FLESH
{float wd=length(P-E),ot=wd<${w(t.shine[1])}?step(rf(P.xz+n.xz*.3)-.6,P.y):1.;
float up=smoothstep(.3,.8,n.y);c*=mix(1.,mix(${w(t.side)},${w(t.up)},up),ot*(1.-bw));
wt=ot*up*(1.-smoothstep(${U(t.shine)},wd));
if(wt>0.){pd=mk<1.?(1.-mk)*smoothstep(.56,.72,vn(P.xz*.45+4.)*.75+.25*vn(P.xz*1.9))*smoothstep(.93,.99,n.y):0.;pd+=mq;h*=1.-.75*pd*wt;if(bs)bw=max(bw,wt*(.22+.6*pd));}
float bl=smoothstep(${U(_.above)},P.y)*(1.-smoothstep(${U(_.wide)},length(cross(P-${W(_.foot)},${W(R)}))));
if(bl>0.)c*=1.+bl*step(rf(P.xz+n.xz*.3)-.6,P.y)*mix(1.,${w(_.floor)},max(n.y,0.))*${B}*${W(_.pool)};}
#endif
#endif
`,spec:`${ie}#ifdef BEACH
if(!bs)R=mix(R,vec2(.3,70.),.7*wt);
#endif
`,reflect:`${ne}#ifdef BEACH
if(bs)c=mix(c,min(k,1.)*.9,wt*pd*(.12+.6*fr));else c+=wt*min(k,1.)*(.03+.3*fr+.1*pd);
if(pd*wt*Rd>0.)c+=rg(P.xz,.31,1.9).z*pd*wt*(1.-smoothstep(${U(f.fade)},length(fwidth(P.xz))))*.1*H[4];
#endif
`},ri=e=>`vec3(${e.map(w).join(`,`)})`,{jets:q,drops:J,mist:ii}=O,Y=q+J+ii+1,ai=k.rings*k.slices*6,oi=`#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T;uniform vec4 B;uniform float Z;
${K}${H}float lv(vec2 p){float H;vec2 g;return ${w(T)}+sw(p,max(${w(T)}-rf(p),0.),H,g);}
`,si=`float hs(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float no(vec2 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
vec3 hz(vec3 c,float d){return mix(${ri(m.fog.slice(0,3))},c,exp(-${w(m.fog[3])}*d));}
`,ci=`${oi}uniform float Px;out vec4 V;out vec4 W;
vec3 r3(uint i){uvec3 u=uvec3(i*1597334673u+7u,i*3812015801u+13u,i*2798796415u+29u);u^=u>>15;u*=2246822519u;u^=u>>13;u*=3266489917u;u^=u>>16;return vec3(u)*2.3283064e-10;}
void main(){int i=gl_InstanceID,k=gl_VertexID;uint n=uint(i)+uint(B.w*65536.)*${Y}u;vec3 r=r3(n),s=r3(n+7919u*${Y}u);
vec2 q=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:-1.);
float K=i<${q}?0.:i<${q+J}?1.:i<${q+J+ii}?2.:3.;
float t=B.z-(K<2.?r.x*r.x*${w(O.rise)}:K<3.?.25+.5*r.x:0.),life=K<2.?${w(O.life)}:K<3.?${w(O.drift)}*(.6+.4*s.x):${w(D.life)};
gl_Position=vec4(2,2,2,1);V=vec4(0);W=vec4(0);if(t<=0.||t>=life)return;
float a=6.2832*r.z,y0=lv(B.xy),u=t/life,w,l;vec2 d=vec2(cos(a),sin(a));
vec3 wind=vec3(${w(h[0])},0,${w(h[2])}),f=wind*(t-${w(O.blown)}*(1.-exp(-t/${w(O.blown)}))),c,v;
if(K<2.){float up=${w(O.up)}*sqrt(Z)*(K<1.?.2+.8*sqrt(r.y):.45+.6*r.y),o=up*mix(${w(O.aside[0])},${w(O.aside[1])},s.x*s.x)*(K<1.?.8-.5*r.y:2.6);
float D=${w(O.drag)},z=exp(-D*t),y=(1.-z)/D;v=vec3(d*o*z,up*z-2.*${w(O.fall)}*t).xzy;c=vec3(d.x*o*y,up*y-${w(O.fall)}*t*t,d.y*o*y)+vec3(d*.5*s.y*Z,0).xzy;
if(c.y<-1.2)return;
w=K<1.?(.34+.62*t)*(.7+.6*s.z)*(1.15-.65*max(s.x*s.x,r.y*r.y*.7))*Z:max(.02+.035*s.z,Px*distance(E,c+vec3(B.x,0,B.y))*.8);l=w*(K<1.?1.25:1.)+min(length(v),16.)*(K<1.?.075:.045);
W.x=(K<1.?.92*(1.-smoothstep(.35,1.,u)):.95*(1.-u))*smoothstep(-1.2,.3,c.y);
}else if(K<3.){v=vec3(0,1,0);w=(1.1+2.1*sqrt(u))*(.7+.6*s.z);l=w*.85;c=vec3(d.x*(.6+u),.6+r.y*6.*(1.-.55*u),d.y*(.6+u));f*=1.15;W.x=.3*smoothstep(0.,.14,u)*(1.-u)*(1.-u);
}else{v=vec3(0,1,0);w=l=${w(D.r)}*(.6+.7*u);c=vec3(0,.9,0);f*=0.;W.x=(1.-u)*(1.-u);}
c+=f+vec3(B.x,y0,B.y);vec3 e=E-c;float D=length(e);e/=max(D,1e-3);
vec3 y=v-e*dot(v,e);y=length(y)<.01?vec3(0,1,0):normalize(y);vec3 x=cross(y,e);
// Not in the face of who sails through it.
W.x*=smoothstep(.4,2.6,D-w*.5);
V=vec4(q,s.y*61.+r.x*17.,u);W.yzw=vec3(K,max(c.y-y0,0.),D);gl_Position=m*vec4(c+x*q.x*w+y*q.y*l,1);}`,li=`#version 300 es
precision highp float;in vec4 V;in vec4 W;uniform vec3 Lc;layout(location=0)out vec4 o;
${si}void main(){float d=length(V.xy),k;if(d>1.||W.x<.004)discard;
if(W.y>2.5){k=(1.-d)*(1.-d)*W.x;o=vec4(${ri(D.rgb)}*k,0);return;}
if(W.y>.5&&W.y<1.5){k=W.x*(1.-d);o=vec4(hz(Lc,W.w)*k,k);return;}
float n=no(vec2(V.x*2.6,V.y*1.5)+V.z);
if(W.y>1.5){k=W.x*smoothstep(1.,.2,d+.5*(n-.5));o=vec4(hz(Lc*.9,W.w)*k,k);return;}
// A sheet of water: torn at its edge, opening into holes as it falls apart.
k=smoothstep(.02,.24,1.-d-(n-.36)*(1.1+1.1*V.w))*W.x;if(k<.01)discard;
float h=no(V.yx*vec2(1.2,3.2)+V.z*1.7);
o=vec4(hz(Lc*(.36+.62*h+.2*smoothstep(0.,7.,W.z)),W.w)*k,k);}`,ui=`${oi}out vec4 P;
void main(){int q=gl_VertexID/6,k=gl_VertexID-q*6,j=q/${k.slices},i=q-j*${k.slices};
if(k==1||k==2||k==4)i++;if(k>1&&k!=3)j++;
float r=float(j)/${w(k.rings)},a=6.2832*float(i)/${w(k.slices)},R=Z*mix(${w(k.from)},${w(k.to)},1.-exp(-B.z*${w(k.open)}));
vec2 d=vec2(cos(a),sin(a))*r,p=B.xy+d*R;float D=distance(E,vec3(p.x,0,p.y));P=vec4(d,B.z,D);
gl_Position=m*vec4(p.x,lv(p)+.05+.0015*D,p.y,1);}`,di=`#version 300 es
precision highp float;in vec4 P;uniform vec4 B;uniform vec3 Lc;layout(location=0)out vec4 o;
${si}void main(){float r=length(P.xy),u=P.z/${w(k.life)},R=mix(3.,9.,min(u*2.,1.));
float n=no(P.xy*R+B.w*37.),y=no(P.xy*1.7+B.w*53.),e=r+.34*(no(P.xy*3.+B.w*91.)-.5);
float g=smoothstep(.3,.02,abs(e-.76))*smoothstep(.12,.55,y+.5*exp(-P.z)),b=smoothstep(.85,.2,e)*exp(-P.z*.75)*1.3,l=smoothstep(.86,.6,e)*(.62-.1*u);
float k=smoothstep(.0,.3,max(max(g,b),l)-(n*.8+.45*u))*smoothstep(1.,.88,e)*(1.-u)*min(P.z*8.,1.)*.78;
if(k<.01)discard;o=vec4(hz(Lc*(.72+.25*n),P.w)*k,k);}`,ea=de+st+k.life*60,ta={at:1e6,x:0,z:0,off:0,side:1,size:0,seed:0},na=(e,t)=>{let n=t.assault?.barges??[],r,i,a=!0,o=[],[s,c]=[0,0],l=(e,t)=>(t.x-s)**2+(t.z-c)**2-(e.x-s)**2-(e.z-c)**2,u=()=>e.drawArrays(e.TRIANGLES,0,ai),d=()=>e.drawArraysInstanced(e.TRIANGLES,0,6,Y);return{setup(t){let n=[`m`,`E`,`T`,`B`,`Z`,`Hm`,`Lc`,`Px`];r=E(e,ui,di,n),e.uniform1i(r[1].Hm,t),i=E(e,ci,li,n),e.uniform1i(i[1].Hm,t),a=!0},draw({landing:t=-1,lanes:f,holder:p},m,h,g,_,v){if(!a&&!(t>=0&&t<ea))return;o.length=0;for(let e=0;e<n.length;e++)for(let r of dt(n,e,f?.[e],p))t>r.at&&t<r.at+k.life*60&&o.push(r);[s,c]=[h[0],h[2]],o.sort(l),a&&o.push(ta);let y=([n,r],i,a)=>{e.useProgram(n),e.uniformMatrix4fv(r.m,!1,m),e.uniform3f(r.E,h[0],h[1],h[2]),e.uniform1f(r.T,_),e.uniform1f(r.Px,g),e.uniform3f(r.Lc,v[0],v[1],v[2]);for(let n of o){let o=(t-n.at)/60;o<i&&(e.uniform4f(r.B,n.x,n.z,o,n.seed),e.uniform1f(r.Z,n.size),a())}};o.length&&(y(r,k.life,u),y(i,O.drift+1,d)),a=!1}}},X=(e,t)=>e?v(e,t)*(s.far+(s.near-s.far)*e.power):0,ra=(e,t)=>{let[n,i]=[et(e).flat(),ct(e)],[a,o]=[new Float32Array(n),new Float32Array(i)],[c,l]=[new Float32Array(4),new Float32Array(2)],d=NaN,f,m=NaN,h=-1/0,g=!1;return{reset:()=>void(m=NaN),set:(e,_,y)=>{let b=Math.floor(e/S.slot);e<h&&r(),(b!==d||e<h)&&(d=b,f=u(b),g=!1),h=e,f&&!g&&!_&&e>=f.at&&(f=p(f,[-Math.sin(y),-Math.cos(y)]),g=!0);let x=_?0:X(f,e),C=x<.003?0:x;if(C!==m){m=C;for(let e=0;e<15;e++)a[e]=n[e]*(1+C*(e<9?s.ambient:s.sky));for(let e=0;e<3;e++)o[e]=i[e]*(1+C*s.sky);f&&(c[0]=f.dx,c[1]=f.dz,c[3]=f.seed,l[1]=f.away),c[2]=C,l[0]=C&&f?v(f,e):0,t(`uniform3fv`,`H`,a),t(`uniform4fv`,`F`,o),t(`uniform4fv`,`Lg`,c),t(`uniform2fv`,`Lh`,l)}}}},ia=Math.hypot(...h),aa=`vec3(${h.map(e=>w(e/ia)).join(`,`)})`,Z=`vec3 r3(uint i){uvec3 u=uvec3(i*1597334673u+7u,i*3812015801u+13u,i*2798796415u+29u);u^=u>>15;u*=2246822519u;u^=u>>13;u*=3266489917u;u^=u>>16;return vec3(u)*2.3283064e-10;}
`,oa=`#version 300 es
uniform mat4 m;uniform vec3 E,Of;uniform vec4 Bx;uniform float Px,Al;out float a;out vec2 U;
${K}${Z}void main(){vec3 r=r3(uint(gl_InstanceID)),B=Bx.xyx,p=E+mod(r*B+Of-E+B*.5,B)-B*.5;
int k=gl_VertexID;U=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.);
vec3 q=p-E;float l=length(q),w=max(Bx.w,Px*l*.55),g=fract(r.x*91.7);
a=Al*(.55+.45*g)*max(Bx.w/w,.38)*smoothstep(.04,.14,l/Bx.x)*smoothstep(.5,.4,max(abs(q.x),abs(q.z))/Bx.x);
gl_Position=vec4(2,2,2,1);if(p.y<max(rf(p.xz),0.)||a<=.01)return;
vec3 s=normalize(cross(${aa},q));gl_Position=m*vec4(p+s*U.x*w-${aa}*U.y*Bx.z*(.7+.6*g),1);}`,sa=`#version 300 es
precision highp float;in float a;in vec2 U;uniform vec3 Lc;layout(location=0)out vec4 o;
void main(){float k=a*(1.-.6*abs(U.x))*smoothstep(0.,.2,U.y)*smoothstep(1.,.6,U.y);o=vec4(Lc*k,k);}`,ca=`#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T,Px;out vec3 U;out float a;
${K}${H}${Z}void main(){uint i=uint(gl_InstanceID);vec3 r=r3(i);float u=T/${w(b.life)}+r.x*37.,t=fract(u);
vec2 b=r3(i*131u+uint(mod(floor(u),4096.))).xy*${w(b.side)},e=E.xz,p=e+mod(b-e+${w(b.side/2)},${w(b.side)})-${w(b.side/2)};
float y=rf(p),H,s=${w(b.land)};vec2 g;if(y<${w(T)}){y=${w(T)}+sw(p,${w(T)}-y,H,g);s=${w(b.sea)};}
s*=.7+.6*r.y;vec3 c=vec3(p.x,y,p.y);float l=length(c-E);s=max(s,Px*l*1.6);
int k=gl_VertexID;U=vec3(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.,t);
a=smoothstep(.5,.3,length(p-e)/${w(b.side)})*smoothstep(.3,1.,l);
vec3 x=normalize(vec3(E.z-c.z,0,c.x-E.x)+1e-5);gl_Position=m*vec4(c+(x*U.x+vec3(0,U.y*1.2+.06,0))*s,1);}`,la=`#version 300 es
precision highp float;in vec3 U;in float a;uniform vec3 Lc;layout(location=0)out vec4 o;
void main(){float t=U.z,x=abs(U.x),y=U.y,h=.55*sin(min(t*1.5+.25,1.)*3.1416);
float k=smoothstep(.12,.03,abs(x-.12-.45*t-.4*y))*step(y,h)*smoothstep(0.,.1,y);
float r=length(U.xy*vec2(1.,3.8)-vec2(0,.25));k=max(k,.6*smoothstep(.14,.03,abs(r-.2-.7*t)));
k*=a*.48*(1.-t*t);if(k<.01)discard;o=vec4(Lc*k,k);}`,Q=11,ua=()=>{let{at:e,side:t,low:n,high:r}=l,i=2/t,a=-2/(r-n);return new Float32Array([i,0,0,0,0,0,a,0,0,i,0,0,-e[0]*i,-e[1]*i,1-n*a,1])},da=(e,t)=>(n,r,i)=>{let a=ra({...e,...t},r),s=t.sky[1].map((e,t)=>e*o[t]),c=na(n,e),u=t.sky[1].map((e,t)=>e*ut[t]),d=[...u],f,p=!1,m,v,x,S,C=(e,t,r,i,a)=>{let o=1+.9*X(g(a),a),[c,l]=v;n.useProgram(c),n.uniformMatrix4fv(l.m,!1,t),n.uniform3f(l.E,r[0],r[1],r[2]),n.uniform1f(l.T,a),n.uniform1f(l.Px,i),n.uniform3f(l.Lc,s[0]*o,s[1]*o,s[2]*o),n.drawArraysInstanced(n.TRIANGLES,0,6,Math.round(b.n*e.splashes));let[u,d]=m;n.useProgram(u),n.uniformMatrix4fv(d.m,!1,t),n.uniform3f(d.E,r[0],r[1],r[2]),n.uniform1f(d.Px,i),n.uniform3f(d.Lc,s[0]*o,s[1]*o,s[2]*o);for(let{side:t,high:r,long:i,wide:o,alpha:s,n:c}of y)n.uniform3f(d.Of,h[0]*a%t,r+h[1]*a%r,h[2]*a%t),n.uniform4f(d.Bx,t,r,i,o),n.uniform1f(d.Al,s),n.drawArraysInstanced(n.TRIANGLES,0,6,Math.round(c*e.drops))};return{setup(e){let t=ua();n.activeTexture(n.TEXTURE0+Q);let r=n.createTexture();n.bindTexture(n.TEXTURE_2D,r);let i=l.texels;n.texStorage2D(n.TEXTURE_2D,1,n.DEPTH_COMPONENT24,i,i),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.activeTexture(n.TEXTURE0);let o=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,o),n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,r,0),n.drawBuffers([n.NONE]),n.viewport(0,0,i,i),n.clear(n.DEPTH_BUFFER_BIT),e(t),n.bindFramebuffer(n.FRAMEBUFFER,null),n.deleteFramebuffer(o),m=E(n,oa,sa,[`m`,`E`,`Of`,`Bx`,`Px`,`Al`,`Hm`,`Lc`]),n.uniform1i(m[1].Hm,Q),v=E(n,ca,la,[`m`,`E`,`T`,`Px`,`Hm`,`Lc`]),n.uniform1i(v[1].Hm,Q),x=E(n,tr,nr,[`m`,`E`,`T`]),c.setup(Q),S=n.createVertexArray(),a.reset(),p=!1},rain:e=>{f=e,p=!1},light(e,t,n){p||=(r(`uniform1i`,`Hm`,Q),r(`uniform1f`,`Rd`,+!!f),!0),a.set(e,t,n)},draw(e,t,r,a,o={}){it(n,i.layers,!1),n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),n.depthMask(!1),n.bindVertexArray(S);let[s,l]=x;n.useProgram(s),n.uniformMatrix4fv(l.m,!1,e),n.uniform3f(l.E,t[0],t[1],t[2]),n.uniform1f(l.T,a),n.drawArraysInstanced(n.TRIANGLES,0,6,_.rays.length);let p=1+.9*X(g(a),a);u.forEach((e,t)=>d[t]=e*p),c.draw(o,e,t,r,a,d),f&&C(f,e,t,r,a),n.depthMask(!0),n.disable(n.BLEND),it(n,i.layers,!0)}}},eo=()=>{let e=[];for(let t=n.step,r=n.step;t<n.reach;r*=n.grow,t+=r)e.push(t);return[...e,...n.rings]},to=e=>{let t=ot(e.relief),n=tt.water+T,r=eo(),[i,a]=[t.x0+(t.nx-1)*t.cell,t.z0+(t.nz-1)*t.cell],o=[...r.map(e=>t.x0-e).reverse()];for(let e=0;e<t.nx;e++)o.push(t.x0+e*t.cell);let s=[...r.map(e=>t.z0-e).reverse()];for(let e=0;e<t.nz;e++)s.push(t.z0+e*t.cell);s.push(...r.map(e=>a+e)),o.push(i+1100);let c=(e,n)=>{let r=at(Math.round((e-t.x0)/t.cell),0,t.nx-1),i=at(Math.round((n-t.z0)/t.cell),0,t.nz-1);return Math.max(t.h[r+i*t.nx]-ce*Math.max(t.x0-e,0),le)},l=[],u=(e,t)=>[e,n,t,0,1,0,n-c(e,t),0,-5,0];for(let e=0;e<s.length-1;e++)for(let t=0;t<o.length-1;t++){let[r,i,a,d]=[o[t],o[t+1],s[e],s[e+1]];if(Math.min(c(r,a),c(i,a),c(i,d),c(r,d))<n){let[e,t,n,o]=[u(r,a),u(i,a),u(i,d),u(r,d)];l.push(...e,...n,...t,...e,...o,...n)}}return l},$={...e,defines:(t,n)=>e.defines({...t,cove:t.cove&&{...t.cove,sea:c}},n),uniforms:[`Lg`,`Lh`,`Rd`,`Hm`],glsl:{...e.glsl,...ni}},no=e=>{let t={tints:e.tints,sky:m.sky,fog:m.fog,sun:{dir:e.sun.dir,color:m.sun}};return{air:t,sea:to(e),shader:$,swell:ur,weather:da(e,t)}};export{$ as STORM_SHADER,no as storm};