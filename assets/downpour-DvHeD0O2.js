import{t as e}from"./shader-PHUG4n4N.js";import{S as t,_ as n,a as r,b as i,c as a,d as o,f as s,g as c,h as l,i as u,l as d,m as f,n as p,o as m,p as h,r as g,s as _,t as v,u as y,v as b,x,y as S}from"./strikes-B7w6YHWq.js";import{f as C,i as ee,l as te,m as w,p as ne,s as re,t as ie,u as ae}from"./glsl-DWS3-PW8.js";import{Hm as oe,Kp as se,Kv as ce,Mm as le,PD as T,Rm as ue,Sm as E,_A as de,_D as et,bf as tt,qp as nt,qv as rt}from"./index-DtV4LVKt.js";import{P as it,Y as D,g as at,j as O,m as ot,rt as st}from"./data-ZU821ZwE.js";import{i as k,l as ct,n as A,t as lt}from"./data-BeY1NN9g.js";import{a as j,c as ut,i as M,o as N,t as dt}from"./schedule-BVYyHs05.js";var{layer:en,tile:tn,broad:nn,gain:rn,high:an,soaked:on,pool:sn}=ct,P=e=>e.map(w).join(`,`),F=`vec2(.8,.6)`,I=(e,t,n,r=``)=>`textureGrad(S,vec3(${e}*mp*${t}${r},${n}),${e}*mx*${t},${e}*my*${t})`,cn=[[.2*A.long,.98*A.long,.98,-.2],[.98,.2,-.2*A.long,.98*A.long]].map(e=>`mat2(${P(e)})`),ln=`P.x>${w(lt.grit)}&&abs(P.z-${w(T.wide/2)})<${w(T.wide/2+lt.beside)}`,un=`float mk=bs?clamp((${w(D)}-L)*${w(1/it)},0.,1.):0.,mq=0.,gm=0.;
if(mk>.01||bs&&(L>${w(D+.01*st)}||${ln})){if(mk>.98)mk=1.;float er=smoothstep(.97,.83,mk),tg=clamp((L-(${w(D)}))*${w(1/st)},0.,1.);
mat2 ma=mat2(.87,.5,-.5,.87),mb=mat2(-.42,.91,-.91,-.42);const mat2 mc=mat2(.34,.94,-.94,.34);
vec2 mp=P.xz+P.y*${F},mx=dx.xz+dx.y*${F},my=dy.xz+dy.y*${F};
vec4 md=${I(`mc`,w(1/nn),`${en}.`)},mt;float mw=smoothstep(.4,.56,md.a),mz=${w(1/tn)},mr=0.,ly=${en}.,te=tg+1.1*(md.a-.48)-.4*(1.-smoothstep(0.,.3,tg));
if(te>.1&&tg>0.){mz=${w(1/k.tile)};ly=${k.layer}.;}
else if(mk<.9+.2*(md.a-.48)){mr=1.;mp=P.xz;mx=dx.xz;my=dy.xz;mz=${w(1/A.tile)};ly=${A.layer}.;ma=${cn[0]};mb=${cn[1]};
vec2 sl=abs(N.xz);mw=smoothstep(.35,.65,mix(.5,sl.y/(sl.x+sl.y+1e-4),smoothstep(.05,.2,sl.x+sl.y))+1.6*(md.a-.48));}
if(mw<1.)mt=${I(`ma`,`mz`,`ly`)};
if(mw>0.){vec4 me=${I(`mb`,`mz`,`ly`,`+.37`)};mt=mw<1.?mix(mt,me,mw):me;}
float mf=1.-smoothstep(.6,2.5,pw*mz*128.);vec3 sd=c*vec3(${P(A.sand)})*(.5+1.05*md.a);
if(ly==${k.layer}.){te+=.5*(mt.a-.45);gm=smoothstep(.4,.56,te);
c=mix(sd,vec3(${P(k.soil)})*(.5+1.1*md.a),smoothstep(.1,.36,te));
c=mix(c,mt.rgb*mix(vec3(${P(k.lush)}),vec3(${P(k.dry)}),smoothstep(.35,.8,vn(P.xz*.19+2.)*.7+.6*(md.a-.2)))*(.6+.6*md.a),gm);
h+=mf*${w(k.high)}*mt.a*gm;}
else{float mh=mt.a+.5*(md.a-.48),up=smoothstep(.6,.9,n.y),ms=1.-smoothstep(${P(on)},C.x),ml=mix(.06,.4,ms)+.45*(1.-smoothstep(${P(sn)},C.x)),mm=smoothstep(ml+.3,ml,mh);
vec3 mo=c*mt.rgb*${w(rn)}*(.76+.5*md.a)*(1.-.4*mm);if(er>0.)mo*=mix(vec3(1),vec3(${P(A.wet)}),er);mk=min(mk*${w(1/A.share)},1.);
if(mk<1.){sd*=mix(vec3(1),vec3(${P(A.under)})/max(vec3(C.xy,C.w),.02),smoothstep(0.,.3,mk))*mix(vec3(1),mt.rgb*${w(rn)},${w(A.grit)});
mk=smoothstep(-.15,.15,mk*1.3-.15-clamp(1.-mh-.5*(md.a-.48),0.,1.));mo=mix(sd,mo,mk);h+=(1.-mk)*mf*${w(A.grit*an)}*mt.a;}
mq=mk*up*smoothstep(ml+.04,ml-.04,mh);
c=mo*(1.-.35*mq);
h+=mk*mf*${w(an)}*(1.+${w(A.high-1)}*mr)*max(mh,ml*up);bw=max(bw,mk*up*(.28+.35*mm)*(1.-.4*mr));}}
`,L=e=>`vec3(${e.map(w).join(`,`)})`,{foot:R,up:dn,high:er,rays:tr,rgb:nr,near:rr,breath:z}=_,ir=Math.hypot(...dn),B=dn.map(e=>e/ir),V=(er-R[1])/B[1],ar=[R[0]+B[0]*V,R[2]+B[2]*V],H=`(1.+${w(z[0])}*sin(T*${w(z[1])})*sin(T*${w(z[1]*.37)}+1.))`,or=`#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T;out vec2 U;out float a;
const vec4 Ry[${tr.length}]=vec4[](${tr.map(e=>`vec4(${e.map(w).join(`,`)})`).join(`,`)});
void main(){vec4 r=Ry[gl_InstanceID];int k=gl_VertexID;U=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.);
vec3 u=${L(B)},f=${L(R)}+vec3(r.x,0,r.y),q=E-f,x=cross(q,u);float l=length(x);
a=r.w*${H}*smoothstep(${w(rr[0])},${w(rr[1])},l/r.z);
gl_Position=a<.004?vec4(2,2,2,1):m*vec4(f+u*mix(${w(-14)},${w(V)},U.y)+x/max(l,1e-3)*U.x*r.z,1);}`,sr=`#version 300 es
precision highp float;in vec2 U;in float a;layout(location=0)out vec4 o;
void main(){float x=1.-U.x*U.x,k=a*x*x*(.82+.18*sin(U.x*9.+1.)*sin(U.x*4.3))*smoothstep(0.,.14,U.y)*smoothstep(1.,.78,U.y)*mix(.8,1.,U.y);
o=vec4(${L(nr)}*k,k);}`,cr=9.81,lr=x.map(([e,t,n])=>{let r=2*Math.PI/e;return{kx:r*Math.cos(t),kz:r*Math.sin(t),w:n,om:Math.sqrt(cr*r)}}),ur=[-60,60],U=e=>e.map(w).join(`,`),W=`float sw(vec2 q,float dp,out float H,out vec2 g){H=0.;g=vec2(0);float a,s;
${lr.map(({kx:e,kz:t,w:n,om:r})=>`a=dot(q,vec2(${U([e,t])}))-T*${w(r)};s=.5+.5*sin(a);H+=${w(n)}*s*s;g+=${w(n)}*s*cos(a)*vec2(${U([e,t])});`).join(`
`)}
float o=max(smoothstep(${U(i.out)},-q.x),smoothstep(${U(i.aside)},abs(q.y-${w(ur[1])}))),d=smoothstep(${U(i.shoal)},dp);
vec2 l=mix(vec2(${U(i.lanes)}),vec2(${U(i.open)}),o);g*=d*(l.x+l.y);
return d*(1.-smoothstep(${U(i.far)},length(q-vec2(${U(ur)}))))*((l.x+l.y)*H-l.x);}
`,[dr,ei,ti,ni]=i.calm,ri=`#define CROWD
#ifndef INSTANCES
uniform float T;uniform vec3 E;
#endif
${W}void crowd(){if(abs(c.z+${w(5)})>.1)return;float h;vec2 g;
P.y+=sw(p.xz,c.x,h,g)*max(smoothstep(${U([dr,ei])},length(P-E)),smoothstep(${U([ti,ni])},abs(E.y-${w(O)})));}
`,G=e=>e.map(w).join(`,`),K=e=>`vec3(${G(e)})`,ii=Math.hypot(h[0],h[2]),q=[h[0]/ii,h[2]/ii],J=`uniform sampler2D Hm;
float rf(vec2 p){vec2 u=(p-vec2(${G(l.at)}))/${w(l.side)}+.5;return any(greaterThan(abs(u-.5),vec2(.499)))?${w(l.low)}:${w(l.high)}-${w(l.high-l.low)}*textureLod(Hm,u,0.).r;}
`,ai=`${ie}#ifdef BEACH
uniform vec4 Lg;uniform vec2 Lh;uniform float Rd;
${J}${W}float vh(vec2 q);
float fb(vec2 p){return .52*vn(p)+.27*vn(p*2.13+3.)+.14*vn(p*4.31+7.)+.07*vn(p*8.9+1.);}
float zg(float h,float s){float r=0.,u,i;
${a.bends.map(([e,t],n)=>`u=h/${w(e)};i=floor(u);r+=${w(t)}*(mix(vh(vec2(i,s+${n}.)),vh(vec2(i+1.,s+${n}.)),u-i)-.5);`).join(``)}return r;}
vec3 rg(vec2 q,float c,float w){vec2 i=floor(q/c),f=fract(q/c)-.5;float h=vh(i+3.),t=T*w+h*5.,k=mod(floor(t),64.);t=fract(t);
vec2 e=f-.44*(vec2(vh(i+k*1.7),vh(i.yx+k*2.3+9.))-.5);float l=length(e),a=exp(-pow((l-t*.27)*c/.016,2.))*(1.-t)*step(vh(i.yx+k),.8);return vec3(e/max(l,1e-3)*a,a);}
#endif
`,oi=`if(Lh.x>0.){float f=dot(d.xz,Lg.xy);if(f>.2){float X=dot(d.xz,vec2(-Lg.y,Lg.x))/f*Lh.y,h=d.y/f*Lh.y,w=max(px*Lh.y/f*.7,1.),z=Lg.w*91.;
if(h>-9.&&h<${w(a.top)}&&abs(X)<420.){float x=abs(X-zg(h,z)),v=1.-smoothstep(w*.5,w*1.6,x),b;
${a.branches.map(([e,t,n],r)=>{let[i,o]=[e*a.top,t*a.top];return`b=${w(i)}-h;if(b>0.&&b<${w(o)})v=max(v,(.75-.6*b/${w(o)})*(1.-smoothstep(w*.35,w*1.2,abs(X-zg(${w(i)},z)-b*${w(n)}-zg(h,z+${r+1}7.)+zg(${w(i)},z+${r+1}7.)))));`}).join(`
`)}
s+=${K(a.rgb)}*Lh.x*(v+.1*exp(-x/22.))*smoothstep(${w(a.top)},${w(a.top*.8)},h)*exp(-Lh.y*.00022);}}}
`,si={head:ai,sky:`#ifdef BEACH
{float y=max(d.y,0.);vec2 q=d.xz/(y+.17),v=vec2(${G(q)})*T*${w(d.drift)};
float a=fb(q*.6+v),b=fb(q*vec2(1.5,1.9)+a*2.2+v*1.7),t=.45*a+.55*b;
vec3 cl=mix(${K(d.dark)},${K(d.pale)},smoothstep(.28,.74,t));
if(d.y>.05){vec2 g=E.xz+d.xz/d.y*(${w(_.high)}-E.y)-vec2(${G(ar)});float r=length(g)/${w(_.gap)};
if(r<2.2){r+=(fb(g*.028+vec2(T*.012,5.))-.47)*3.4+(vn(g*.11)-.5)*.35;cl+=${K(_.rim)}*smoothstep(1.9,.8,r)*(.4+t);cl=mix(cl,${K(_.sky)},smoothstep(.95,-.3,r)*.9*${H});}}
float az=atan(d.z,-d.x),sh=smoothstep(.45,.8,vn(vec2(az*3.5+T*.006,1.)))*smoothstep(.34,.02,y);
cl=mix(cl,H[4]*(1.-.12*sh),max(exp(-y*6.5),.4*sh));
if(Lg.z>0.){float al=max(dot(normalize(d.xz+1e-5),Lg.xy),0.);cl+=${K(d.glow)}*Lg.z*(.14+.85*pow(al,5.)*smoothstep(.95,.05,y))*(.35+1.1*t);}
s=mix(s,cl,smoothstep(-.06,0.,d.y));
${oi}}
#endif
`,own:`#ifdef BEACH
if(L<-4.5){vec2 q=P.xz,sg;float sH;sw(q,C.x,sH,sg);float d=C.x+P.y-WATERLINE-${w(O)}-(${ne});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${te},fo;vec3 V=(E-P)/ds;
${C(`q`,`ds`,`d`)}
gd*=1.25;gd+=sg*(1.-smoothstep(2.,8.,pf));
float rk=Rd*(1.-smoothstep(${G(f.fade)},pf))*smoothstep(0.,.12,d);vec3 ri=vec3(0);
if(rk>0.){${f.cells.map(([e,t],n)=>`ri+=rg(q+${n*7}.3,${w(e)},${w(t)});`).join(``)}gd-=ri.xy*rk*.55;}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${ue}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07)),op=smoothstep(1.,4.,C.x);
vec2 wq=vec2(dot(q,vec2(${G(q)})),dot(q,vec2(${w(-q[1])},${w(q[0])})));
float wf=vn(wq*vec2(.4,1.)-vec2(T*.5,0.))*.6+.4*vn(wq*vec2(1.3,3.1)-vec2(T*.8,3.)),wb=vn(wq*vec2(2.6,6.3)-vec2(T*.9,0.))*.6+.4*vn(wq*vec2(6.,14.));
fo=smoothstep(.03+.06*fn,0.,d)+.7*smoothstep(.3,.6,fn-.45*wb+.17+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.55,d));
fo+=op*(smoothstep(.0,.3,wf*(.45+.95*sH)-.29-.42*wb)*.42+.2*smoothstep(.6,.8,vn(wq*vec2(.09,.9)+vec2(-T*.05,2.*wf)))*(1.-wb));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${le}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
${oe}
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.08;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.3))*(.55+1.5*op*sH*sH)*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+min(K1(r,0.),1.)*fr)*(1.-fo)+(fo*.72+ri.z*rk*.16)*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}
#endif
`,surface:`${ae(``,ln)}#ifdef BEACH
${un}float wt=0.,pd=0.;
#ifndef FLESH
{float wd=length(P-E),ot=wd<${w(t.shine[1])}?step(rf(P.xz+n.xz*.3)-.6,P.y):1.;
float up=smoothstep(.3,.8,n.y);c*=mix(1.,mix(${w(t.side)},${w(t.up)},up),ot*(1.-bw));
wt=ot*up*(1.-smoothstep(${G(t.shine)},wd));
if(wt>0.){pd=mk<1.?(1.-mk)*smoothstep(.56,.72,vn(P.xz*.45+4.)*.75+.25*vn(P.xz*1.9))*smoothstep(.93,.99,n.y):0.;pd=pd*(1.-.85*gm)+mq;h*=1.-.75*pd*wt;if(bs)bw=max(bw,wt*(.22+.6*pd));}
float bl=smoothstep(${G(_.above)},P.y)*(1.-smoothstep(${G(_.wide)},length(cross(P-${K(_.foot)},${K(B)}))));
if(bl>0.)c*=1.+bl*step(rf(P.xz+n.xz*.3)-.6,P.y)*mix(1.,${w(_.floor)},max(n.y,0.))*${H}*${K(_.pool)};}
#endif
#endif
`,spec:`${re}#ifdef BEACH
if(!bs)R=mix(R,vec2(.3,70.),.7*wt);
#endif
`,reflect:`${ee}#ifdef BEACH
if(bs)c=mix(c,min(k,1.)*.9,wt*pd*(.12+.6*fr));else c+=wt*min(k,1.)*(.03+.3*fr+.1*pd);
if(pd*wt*Rd>0.)c+=rg(P.xz,.31,1.9).z*pd*wt*(1.-smoothstep(${G(f.fade)},length(fwidth(P.xz))))*.1*H[4];
#endif
`},ci=e=>`vec3(${e.map(w).join(`,`)})`,{jets:Y,drops:X,mist:li}=M,Z=Y+X+li+1,ui=N.rings*N.slices*6,di=`#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T;uniform vec4 B;uniform float Z;
${J}${W}float lv(vec2 p){float H;vec2 g;return ${w(O)}+sw(p,max(${w(O)}-rf(p),0.),H,g);}
`,ea=`float hs(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float no(vec2 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
vec3 hz(vec3 c,float d){return mix(${ci(m.fog.slice(0,3))},c,exp(-${w(m.fog[3])}*d));}
`,ta=`${di}uniform float Px;out vec4 V;out vec4 W;
vec3 r3(uint i){uvec3 u=uvec3(i*1597334673u+7u,i*3812015801u+13u,i*2798796415u+29u);u^=u>>15;u*=2246822519u;u^=u>>13;u*=3266489917u;u^=u>>16;return vec3(u)*2.3283064e-10;}
void main(){int i=gl_InstanceID,k=gl_VertexID;uint n=uint(i)+uint(B.w*65536.)*${Z}u;vec3 r=r3(n),s=r3(n+7919u*${Z}u);
vec2 q=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:-1.);
float K=i<${Y}?0.:i<${Y+X}?1.:i<${Y+X+li}?2.:3.;
float t=B.z-(K<2.?r.x*r.x*${w(M.rise)}:K<3.?.25+.5*r.x:0.),life=K<2.?${w(M.life)}:K<3.?${w(M.drift)}*(.6+.4*s.x):${w(j.life)};
gl_Position=vec4(2,2,2,1);V=vec4(0);W=vec4(0);if(t<=0.||t>=life)return;
float a=6.2832*r.z,y0=lv(B.xy),u=t/life,w,l;vec2 d=vec2(cos(a),sin(a));
vec3 wind=vec3(${w(h[0])},0,${w(h[2])}),f=wind*(t-${w(M.blown)}*(1.-exp(-t/${w(M.blown)}))),c,v;
if(K<2.){float up=${w(M.up)}*sqrt(Z)*(K<1.?.2+.8*sqrt(r.y):.45+.6*r.y),o=up*mix(${w(M.aside[0])},${w(M.aside[1])},s.x*s.x)*(K<1.?.8-.5*r.y:2.6);
float D=${w(M.drag)},z=exp(-D*t),y=(1.-z)/D;v=vec3(d*o*z,up*z-2.*${w(M.fall)}*t).xzy;c=vec3(d.x*o*y,up*y-${w(M.fall)}*t*t,d.y*o*y)+vec3(d*.5*s.y*Z,0).xzy;
if(c.y<-1.2)return;
w=K<1.?(.34+.62*t)*(.7+.6*s.z)*(1.15-.65*max(s.x*s.x,r.y*r.y*.7))*Z:max(.02+.035*s.z,Px*distance(E,c+vec3(B.x,0,B.y))*.8);l=w*(K<1.?1.25:1.)+min(length(v),16.)*(K<1.?.075:.045);
W.x=(K<1.?.92*(1.-smoothstep(.35,1.,u)):.95*(1.-u))*smoothstep(-1.2,.3,c.y);
}else if(K<3.){v=vec3(0,1,0);w=(1.1+2.1*sqrt(u))*(.7+.6*s.z);l=w*.85;c=vec3(d.x*(.6+u),.6+r.y*6.*(1.-.55*u),d.y*(.6+u));f*=1.15;W.x=.3*smoothstep(0.,.14,u)*(1.-u)*(1.-u);
}else{v=vec3(0,1,0);w=l=${w(j.r)}*(.6+.7*u);c=vec3(0,.9,0);f*=0.;W.x=(1.-u)*(1.-u);}
c+=f+vec3(B.x,y0,B.y);vec3 e=E-c;float D=length(e);e/=max(D,1e-3);
vec3 y=v-e*dot(v,e);y=length(y)<.01?vec3(0,1,0):normalize(y);vec3 x=cross(y,e);
// Not in the face of who sails through it.
W.x*=smoothstep(.4,2.6,D-w*.5);
V=vec4(q,s.y*61.+r.x*17.,u);W.yzw=vec3(K,max(c.y-y0,0.),D);gl_Position=m*vec4(c+x*q.x*w+y*q.y*l,1);}`,na=`#version 300 es
precision highp float;in vec4 V;in vec4 W;uniform vec3 Lc;layout(location=0)out vec4 o;
${ea}void main(){float d=length(V.xy),k;if(d>1.||W.x<.004)discard;
if(W.y>2.5){k=(1.-d)*(1.-d)*W.x;o=vec4(${ci(j.rgb)}*k,0);return;}
if(W.y>.5&&W.y<1.5){k=W.x*(1.-d);o=vec4(hz(Lc,W.w)*k,k);return;}
float n=no(vec2(V.x*2.6,V.y*1.5)+V.z);
if(W.y>1.5){k=W.x*smoothstep(1.,.2,d+.5*(n-.5));o=vec4(hz(Lc*.9,W.w)*k,k);return;}
// A sheet of water: torn at its edge, opening into holes as it falls apart.
k=smoothstep(.02,.24,1.-d-(n-.36)*(1.1+1.1*V.w))*W.x;if(k<.01)discard;
float h=no(V.yx*vec2(1.2,3.2)+V.z*1.7);
o=vec4(hz(Lc*(.36+.62*h+.2*smoothstep(0.,7.,W.z)),W.w)*k,k);}`,ra=`${di}out vec4 P;
void main(){int q=gl_VertexID/6,k=gl_VertexID-q*6,j=q/${N.slices},i=q-j*${N.slices};
if(k==1||k==2||k==4)i++;if(k>1&&k!=3)j++;
float r=float(j)/${w(N.rings)},a=6.2832*float(i)/${w(N.slices)},R=Z*mix(${w(N.from)},${w(N.to)},1.-exp(-B.z*${w(N.open)}));
vec2 d=vec2(cos(a),sin(a))*r,p=B.xy+d*R;float D=distance(E,vec3(p.x,0,p.y));P=vec4(d,B.z,D);
gl_Position=m*vec4(p.x,lv(p)+.05+.0015*D,p.y,1);}`,ia=`#version 300 es
precision highp float;in vec4 P;uniform vec4 B;uniform vec3 Lc;layout(location=0)out vec4 o;
${ea}void main(){float r=length(P.xy),u=P.z/${w(N.life)},R=mix(3.,9.,min(u*2.,1.));
float n=no(P.xy*R+B.w*37.),y=no(P.xy*1.7+B.w*53.),e=r+.34*(no(P.xy*3.+B.w*91.)-.5);
float g=smoothstep(.3,.02,abs(e-.76))*smoothstep(.12,.55,y+.5*exp(-P.z)),b=smoothstep(.85,.2,e)*exp(-P.z*.75)*1.3,l=smoothstep(.86,.6,e)*(.62-.1*u);
float k=smoothstep(.0,.3,max(max(g,b),l)-(n*.8+.45*u))*smoothstep(1.,.88,e)*(1.-u)*min(P.z*8.,1.)*.78;
if(k<.01)discard;o=vec4(hz(Lc*(.72+.25*n),P.w)*k,k);}`,aa=se+nt+N.life*60,oa={at:1e6,x:0,z:0,off:0,side:1,size:0,seed:0},sa=(e,t)=>{let n=t.assault?.barges??[],r,i,a=!0,o=[],[s,c]=[0,0],l=(e,t)=>(t.x-s)**2+(t.z-c)**2-(e.x-s)**2-(e.z-c)**2,u=()=>e.drawArrays(e.TRIANGLES,0,ui),d=()=>e.drawArraysInstanced(e.TRIANGLES,0,6,Z);return{setup(t){let n=[`m`,`E`,`T`,`B`,`Z`,`Hm`,`Lc`,`Px`];r=E(e,ra,ia,n),e.uniform1i(r[1].Hm,t),i=E(e,ta,na,n),e.uniform1i(i[1].Hm,t),a=!0},draw({landing:t=-1,lanes:f,holder:p},m,h,g,_,v){if(!a&&!(t>=0&&t<aa))return;o.length=0;for(let e=0;e<n.length;e++)for(let r of dt(n,e,f?.[e],p))t>r.at&&t<r.at+N.life*60&&o.push(r);[s,c]=[h[0],h[2]],o.sort(l),a&&o.push(oa);let y=([n,r],i,a)=>{e.useProgram(n),e.uniformMatrix4fv(r.m,!1,m),e.uniform3f(r.E,h[0],h[1],h[2]),e.uniform1f(r.T,_),e.uniform1f(r.Px,g),e.uniform3f(r.Lc,v[0],v[1],v[2]);for(let n of o){let o=(t-n.at)/60;o<i&&(e.uniform4f(r.B,n.x,n.z,o,n.seed),e.uniform1f(r.Z,n.size),a())}};o.length&&(y(r,N.life,u),y(i,M.drift+1,d)),a=!1}}},Q=(e,t)=>e?v(e,t)*(s.far+(s.near-s.far)*e.power):0,ca=(e,t)=>{let[n,i]=[ce(e).flat(),rt(e)],[a,o]=[new Float32Array(n),new Float32Array(i)],[c,l]=[new Float32Array(4),new Float32Array(2)],d=NaN,f,m=NaN,h=-1/0,g=!1;return{reset:()=>void(m=NaN),set:(e,_,y)=>{let b=Math.floor(e/S.slot);e<h&&r(),(b!==d||e<h)&&(d=b,f=u(b),g=!1),h=e,f&&!g&&!_&&e>=f.at&&(f=p(f,[-Math.sin(y),-Math.cos(y)]),g=!0);let x=_?0:Q(f,e),C=x<.003?0:x;if(C!==m){m=C;for(let e=0;e<15;e++)a[e]=n[e]*(1+C*(e<9?s.ambient:s.sky));for(let e=0;e<3;e++)o[e]=i[e]*(1+C*s.sky);f&&(c[0]=f.dx,c[1]=f.dz,c[3]=f.seed,l[1]=f.away),c[2]=C,l[0]=C&&f?v(f,e):0,t(`uniform3fv`,`H`,a),t(`uniform4fv`,`F`,o),t(`uniform4fv`,`Lg`,c),t(`uniform2fv`,`Lh`,l)}}}},la=Math.hypot(...h),ua=`vec3(${h.map(e=>w(e/la)).join(`,`)})`,da=`vec3 r3(uint i){uvec3 u=uvec3(i*1597334673u+7u,i*3812015801u+13u,i*2798796415u+29u);u^=u>>15;u*=2246822519u;u^=u>>13;u*=3266489917u;u^=u>>16;return vec3(u)*2.3283064e-10;}
`,eo=`#version 300 es
uniform mat4 m;uniform vec3 E,Of;uniform vec4 Bx;uniform float Px,Al;out float a;out vec2 U;
${J}${da}void main(){vec3 r=r3(uint(gl_InstanceID)),B=Bx.xyx,p=E+mod(r*B+Of-E+B*.5,B)-B*.5;
int k=gl_VertexID;U=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.);
vec3 q=p-E;float l=length(q),w=max(Bx.w,Px*l*.55),g=fract(r.x*91.7);
a=Al*(.55+.45*g)*max(Bx.w/w,.38)*smoothstep(.04,.14,l/Bx.x)*smoothstep(.5,.4,max(abs(q.x),abs(q.z))/Bx.x);
gl_Position=vec4(2,2,2,1);if(p.y<max(rf(p.xz),0.)||a<=.01)return;
vec3 s=normalize(cross(${ua},q));gl_Position=m*vec4(p+s*U.x*w-${ua}*U.y*Bx.z*(.7+.6*g),1);}`,to=`#version 300 es
precision highp float;in float a;in vec2 U;uniform vec3 Lc;layout(location=0)out vec4 o;
void main(){float k=a*(1.-.6*abs(U.x))*smoothstep(0.,.2,U.y)*smoothstep(1.,.6,U.y);o=vec4(Lc*k,k);}`,no=`#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T,Px;out vec3 U;out float a;
${J}${W}${da}void main(){uint i=uint(gl_InstanceID);vec3 r=r3(i);float u=T/${w(b.life)}+r.x*37.,t=fract(u);
vec2 b=r3(i*131u+uint(mod(floor(u),4096.))).xy*${w(b.side)},e=E.xz,p=e+mod(b-e+${w(b.side/2)},${w(b.side)})-${w(b.side/2)};
float y=rf(p),H,s=${w(b.land)};vec2 g;if(y<${w(O)}){y=${w(O)}+sw(p,${w(O)}-y,H,g);s=${w(b.sea)};}
s*=.7+.6*r.y;vec3 c=vec3(p.x,y,p.y);float l=length(c-E);s=max(s,Px*l*1.6);
int k=gl_VertexID;U=vec3(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.,t);
a=smoothstep(.5,.3,length(p-e)/${w(b.side)})*smoothstep(.3,1.,l);
vec3 x=normalize(vec3(E.z-c.z,0,c.x-E.x)+1e-5);gl_Position=m*vec4(c+(x*U.x+vec3(0,U.y*1.2+.06,0))*s,1);}`,ro=`#version 300 es
precision highp float;in vec3 U;in float a;uniform vec3 Lc;layout(location=0)out vec4 o;
void main(){float t=U.z,x=abs(U.x),y=U.y,h=.55*sin(min(t*1.5+.25,1.)*3.1416);
float k=smoothstep(.12,.03,abs(x-.12-.45*t-.4*y))*step(y,h)*smoothstep(0.,.1,y);
float r=length(U.xy*vec2(1.,3.8)-vec2(0,.25));k=max(k,.6*smoothstep(.14,.03,abs(r-.2-.7*t)));
k*=a*.48*(1.-t*t);if(k<.01)discard;o=vec4(Lc*k,k);}`,$=11,io=()=>{let{at:e,side:t,low:n,high:r}=l,i=2/t,a=-2/(r-n);return new Float32Array([i,0,0,0,0,0,a,0,0,i,0,0,-e[0]*i,-e[1]*i,1-n*a,1])},ao=(e,t)=>(n,r,i)=>{let a=ca({...e,...t},r),s=t.sky[1].map((e,t)=>e*o[t]),c=sa(n,e),u=t.sky[1].map((e,t)=>e*ut[t]),d=[...u],f,p=!1,m,v,x,S,C=(e,t,r,i,a)=>{let o=1+.9*Q(g(a),a),[c,l]=v;n.useProgram(c),n.uniformMatrix4fv(l.m,!1,t),n.uniform3f(l.E,r[0],r[1],r[2]),n.uniform1f(l.T,a),n.uniform1f(l.Px,i),n.uniform3f(l.Lc,s[0]*o,s[1]*o,s[2]*o),n.drawArraysInstanced(n.TRIANGLES,0,6,Math.round(b.n*e.splashes));let[u,d]=m;n.useProgram(u),n.uniformMatrix4fv(d.m,!1,t),n.uniform3f(d.E,r[0],r[1],r[2]),n.uniform1f(d.Px,i),n.uniform3f(d.Lc,s[0]*o,s[1]*o,s[2]*o);for(let{side:t,high:r,long:i,wide:o,alpha:s,n:c}of y)n.uniform3f(d.Of,h[0]*a%t,r+h[1]*a%r,h[2]*a%t),n.uniform4f(d.Bx,t,r,i,o),n.uniform1f(d.Al,s),n.drawArraysInstanced(n.TRIANGLES,0,6,Math.round(c*e.drops))};return{setup(e){let t=io();n.activeTexture(n.TEXTURE0+$);let r=n.createTexture();n.bindTexture(n.TEXTURE_2D,r);let i=l.texels;n.texStorage2D(n.TEXTURE_2D,1,n.DEPTH_COMPONENT24,i,i),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.activeTexture(n.TEXTURE0);let o=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,o),n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,r,0),n.drawBuffers([n.NONE]),n.viewport(0,0,i,i),n.clear(n.DEPTH_BUFFER_BIT),e(t),n.bindFramebuffer(n.FRAMEBUFFER,null),n.deleteFramebuffer(o),m=E(n,eo,to,[`m`,`E`,`Of`,`Bx`,`Px`,`Al`,`Hm`,`Lc`]),n.uniform1i(m[1].Hm,$),v=E(n,no,ro,[`m`,`E`,`T`,`Px`,`Hm`,`Lc`]),n.uniform1i(v[1].Hm,$),x=E(n,or,sr,[`m`,`E`,`T`]),c.setup($),S=n.createVertexArray(),a.reset(),p=!1},rain:e=>{f=e,p=!1},light(e,t,n){p||=(r(`uniform1i`,`Hm`,$),r(`uniform1f`,`Rd`,+!!f),!0),a.set(e,t,n)},draw(e,t,r,a,o={}){tt(n,i.layers,!1),n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),n.depthMask(!1),n.bindVertexArray(S);let[s,l]=x;n.useProgram(s),n.uniformMatrix4fv(l.m,!1,e),n.uniform3f(l.E,t[0],t[1],t[2]),n.uniform1f(l.T,a),n.drawArraysInstanced(n.TRIANGLES,0,6,_.rays.length);let p=1+.9*Q(g(a),a);u.forEach((e,t)=>d[t]=e*p),c.draw(o,e,t,r,a,d),f&&C(f,e,t,r,a),n.depthMask(!0),n.disable(n.BLEND),tt(n,i.layers,!0)}}},oo=()=>{let e=[];for(let t=n.step,r=n.step;t<n.reach;r*=n.grow,t+=r)e.push(t);return[...e,...n.rings]},so=e=>{let t=et(e.relief),n=T.water+O,r=oo(),[i,a]=[t.x0+(t.nx-1)*t.cell,t.z0+(t.nz-1)*t.cell],o=[...r.map(e=>t.x0-e).reverse()];for(let e=0;e<t.nx;e++)o.push(t.x0+e*t.cell);let s=[...r.map(e=>t.z0-e).reverse()];for(let e=0;e<t.nz;e++)s.push(t.z0+e*t.cell);s.push(...r.map(e=>a+e)),o.push(i+1100);let c=(e,n)=>{let r=de(Math.round((e-t.x0)/t.cell),0,t.nx-1),i=de(Math.round((n-t.z0)/t.cell),0,t.nz-1);return Math.max(t.h[r+i*t.nx]-at*Math.max(t.x0-e,0),ot)},l=[],u=(e,t)=>[e,n,t,0,1,0,n-c(e,t),0,-5,0];for(let e=0;e<s.length-1;e++)for(let t=0;t<o.length-1;t++){let[r,i,a,d]=[o[t],o[t+1],s[e],s[e+1]];if(Math.min(c(r,a),c(i,a),c(i,d),c(r,d))<n){let[e,t,n,o]=[u(r,a),u(i,a),u(i,d),u(r,d)];l.push(...e,...n,...t,...e,...o,...n)}}return l},co={...e,defines:(t,n)=>e.defines({...t,cove:t.cove&&{...t.cove,sea:c}},n),uniforms:[`Lg`,`Lh`,`Rd`,`Hm`],glsl:{...e.glsl,...si}},lo=e=>{let t={tints:e.tints,sky:m.sky,fog:m.fog,sun:{dir:e.sun.dir,color:m.sun}};return{air:t,sea:so(e),shader:co,swell:ri,weather:ao(e,t)}};export{co as STORM_SHADER,lo as storm};