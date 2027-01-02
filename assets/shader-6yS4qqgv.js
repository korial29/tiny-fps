import{Bm as e,CA as t,Hm as n,Hx as r,Ig as i,Lg as a,Lm as o,Pm as s,Rg as c,Ux as l,Wm as u,Xj as d,ch as f,dh as p,fh as m,lh as h,oh as g,uh as _,wA as v}from"./index-hKVmtJZi.js";import{B as y,J as b,j as x,nt as S,u as C}from"./data-DTDSlywx.js";import{t as w}from"./caustics-jW9Batuu.js";var T=e=>{let t=String(+e.toPrecision(7));return/[.e]/.test(t)?t:`${t}.`},E=Array.from({length:7},(e,t)=>{let[n,r]=[.6*Math.exp(.66*t),(t-2)*.8];return{k:n,dx:Math.cos(r),dz:Math.sin(r),speed:Math.sqrt(n)*1.3,phase:r*5}}),D=({k:e,dx:t,dz:n,speed:r,phase:i},a)=>`gd+=vec2(${T(t)},${T(n)})*cos(dot(vec2(${T(e*t)},${T(e*n)}),w)-T*${T(r)}${i<0?``:`+`}${T(i)})*(1.-smoothstep(.15,.6,${T(e)}*pf))*${a};`,O=(e,t,n)=>`vec2 w=${e}+1.5*vn(${e}*.09+T*.04),gd=vec2(0);
${E.slice(0,5).map(e=>D(e,`.055`)).join(``)}
${t===null?``:`if(${t}<18.){float m=.04-.04*smoothstep(6.,18.,${t});${E.slice(5).map(e=>D(e,`m`)).join(``)}}
`}gd*=.35+.65*smoothstep(0.,.6,${n});`,k=`${x}+${x}*sin(T*.55+q.y*.13+4.*vn(q*.05))`,A=t=>`{vec2 q=P.xz;float d=C.x-(${k});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${t},fo;vec3 V=(E-P)/ds;
${O(`q`,`ds`,`d`)}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${e}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${s}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
${u}
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`,[j,M]=y.FADE,N=`if(y<.42){wl=${x}-(${k});dp=wl-y;
if(dp>0.&&dp<${T(M)}&&pw<.1){float pf=pw,rh=min(dp,${T(y.HOLD)})*(1.-smoothstep(${T(j)},${T(M)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${O(`sq`,null,`dp`)}
q-=gd*${T(y.BEND)}*rh;}}`,P=[(v.sections[1][0]+v.sections[1][1])/2,v.sections[2][1]-2],F=`float cz=abs(q.y-125.);if(cz<40.){
float ht=max(max(1.-abs(q.x-${P[0]}.)/26.,1.-abs(q.x-${P[1]}.)/14.),0.),
wd=cz/(1.+1.2*smoothstep(${P[1]-14}.,${P[1]+6}.,q.x))+6.*vn(vec2(q.x*.06,q.y*.15))+30.
-30.*smoothstep(8.,20.,q.x)*(1.-smoothstep(${P[1]+8}.,${P[1]+26}.,q.x))-3.*ht;
if(wd<29.)c*=mix(vec3(1),vec3(.13,.09,.07),(1.-smoothstep(18.,29.,wd))*(.7+.3*vn(q*.7)));
if(wd<19.){vec2 u=q*2.5+2.*vn(q*.3),ic=floor(u),fc=fract(u);float d1=9.,d2=9.,id=0.;
for(int j=0;j<9;j++){vec2 g=vec2(j%3,j/3)-1.,o=ic+g,pt=g+vec2(h3(vec3(o,1)),h3(vec3(o,2)))-fc;float d=dot(pt,pt);
if(d<d1){d2=d1;d1=d;id=h3(vec3(o,3));}else if(d<d2)d2=d;}
float fk=1.-smoothstep(.3,1.,pw*8.),e=sqrt(d2)-sqrt(d1),fe=fk*min(19.-wd,1.),ck=mix(1.,smoothstep(0.,.1,e),fe),cb=mix(1.,smoothstep(0.,.25,e),fe),a=step(wd+1.5*id,18.),gl=a*smoothstep(.8,.86,vn(q*.3));
h=cb*mix(h,.02+f2*.012*vn(q*5.),a)*(1.-gl);c*=.4+.6*ck;
c=mix(c,vec3(1,.94,.88)*(.03+.05*id+.2*ck*vn(q*2.5)*vn(q*9.))*ck*(1.-.7*gl)+vec3(2.,.4,.05)*(1.-ck)*fk*ht*step(.75,id)*smoothstep(9.,4.,cz),a);
bw=mix(bw,gl,a);}}`,I=`{vec2 q=P.xz;float y=P.y-WATERLINE,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
${N}
bw=y<.42?1.-smoothstep(.08,.3+.12*vn(q*.4),y):0.;
float fo=smoothstep(LITTER_X,LITTER_X+6.,q.x),rp=fo>=1.||f1<=0.?0.:sin((dot(q,vec2(.95,.3))+1.2*vn(q*.3))*18.)*smoothstep(.3,.7,vn(q*.07+5.))*f1*(1.-.6*bw)*(1.-fo);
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
lc=.22*(${w(`gn`,[`mat2(.8,.6,-.6,.8)`,`mat2(.4,-.92,.92,.4)`],`p`,`k`)})*(1.-smoothstep(.04,.1,pw))*smoothstep(0.,.3,dp)*(1.-smoothstep(1.5,6.,dp));}
bw*=(.35+.65*smoothstep(wl+.12,wl,y))*(1.-smoothstep(0.,.1,dp));}
#ifndef NOCHAR
${F}
#endif
}`,L=`c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${C};`,R=e=>`{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${o}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${e})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${n}c=mix(c,F.rgb,${e});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`,z=`#ifdef TURF
if(bs&&L>${T(b+S*.02)}){vec2 tq=P.xz;float tg=clamp((L-(${T(b)}))/${T(S)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`,B=`1.-exp(-F.a*ds*(1.+${r}*exp(${l}*(U-E.y))))`,V=`#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${t.water}.
#define LITTER_X ${t.trees+4}.
#endif
float vn(vec2 p);
float gn(vec2 p);
#endif
`,H=`#ifdef BEACH
if(L<-6.5)${g(B)}
if(L<-5.5)${R(B)}
if(L<-4.5)${A(B)}
#endif
`,U=`#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${b}))<.005;if(bs)${I}
${z}if(abs(L-(${p}))<.001)${m}
//FOREST
if(abs(L-${d.GRATE}.)<.5)h*=4.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${t.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${h}))<.005)${_}
#endif
`,W=`#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${d.STEEL}.)<.5||abs(L-${d.METAL}.)<.5)R=vec2(${a});
if(abs(L-${d.GRATE}.)<.5)R=vec2(${i});
if(dm>0.)R=vec2(${c});
#endif
`,G=`#ifdef BEACH
${L}
${f}
c+=(step(abs(L-${d.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${d.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${d.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
#endif
`,K=e=>`vec3(${e.map(e=>T(e)).join(`,`)})`,q=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${K(e)}
#define SEA_DEEP ${K(t)}
#define SEA_TAKE ${K(n)}
`+(r?`#define TURF
#define TURF_RGB ${K(r.rgb)}
`:``),J=e=>e.open?.water===void 0?``:`#define WATERLINE ${T(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,Y={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+J(e)+(e.cove?q(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:V,sky:`#ifdef BEACH
if(d.y>0.){vec2 q=d.xz/(d.y+.1)*2.+T*.003;float f=vn(q)+.5*vn(q*2.3+5.)+.25*vn(q*5.1);
f=smoothstep(1.05,1.4,f)*smoothstep(0.,.05,d.y)*(1.-smoothstep(.12,.4,d.y));
s=mix(s,vec3(1.22,1.2,1.17)*(.8+.3*max(dot(d,O),0.)),f*.9);}
#endif
`,noise:`#ifdef BEACH
// Gradient noise, about -0.7 to 0.7: unlike vn its slope is not zero at the lattice's nodes, so a
// bump made of it lights no regular grid of glints under a sharp highlight (the wet sand's). The
// quintic fade keeps the slope smooth across the cells' edges, which a bump would show as squares.
vec2 gg(vec2 i){float a=6.2832*vh(i);return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gg(i),f),dot(gg(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(gg(i+vec2(0,1)),f-vec2(0,1)),dot(gg(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
#endif
`,own:H,rock:`#ifdef BEACH
//ROCK
#endif
`,surface:U,spec:W,reflect:G}};export{U as a,k as c,W as i,T as l,V as n,B as o,G as r,O as s,Y as t};