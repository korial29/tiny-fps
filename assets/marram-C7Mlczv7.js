import{$p as e,$x as t,Ab as n,Ap as r,Bh as i,Ck as a,Fp as o,Gb as s,H_ as c,Hp as l,ID as u,Ip as d,Kp as f,Lp as p,Np as m,Op as h,Pp as g,Qp as _,Rh as v,Rp as y,Sy as b,Ty as x,Wb as S,Wp as C,XA as w,Xp as T,Yp as E,Zp as D,by as ee,ck as O,cm as te,dm as ne,em as re,fm as ie,gm as ae,hm as oe,im as se,jp as ce,kp as le,lE as ue,mm as de,ok as k,pm as et,py as tt,qp as nt,qx as rt,rm as it,sk as A,sm as at,uE as ot,um as st,vy as ct,wk as j,zh as lt,zp as ut}from"./index-y9XAkdth.js";import{a as dt}from"./emit-BFAur05e.js";import{_ as en,c as tn,i as nn,t as rn}from"./caustics-Df5m32yR.js";import{$ as an,B as M,E as on,F as sn,G as cn,H as ln,I as un,J as N,K as dn,L as er,M as tr,N as nr,O as rr,Q as ir,R as ar,S as or,U as sr,V as P,W as cr,Y as F,Z as lr,a as ur,c as dr,et as ei,g as ti,h as ni,i as ri,j as I,k as ii,m as ai,nt as oi,o as si,p as ci,q as li,r as L,s as ui,tt as di,u as ea,v as ta,x as na}from"./data-DTDSlywx.js";import{a as R,d as ra,i as ia,l as aa,n as oa,p as sa,s as z,t as ca,u as la}from"./stroke-B-SiUFM4.js";var ua=`{vec3 gn=normalize(N);float gp=max(length(dFdx(P)),length(dFdy(P)));
float g1=vn3(P*.13),g2=vn3(P*.5+3.),gu=0.;
vec3 gb=vec3(.6,.585,.56)*(.62+.52*g1+.2*g2)*mix(vec3(.97,.99,1.03),vec3(1.05,1.,.93),g2),gc=gb;
float f0=1.-smoothstep(.15,.6,gp*17.),gf=1.-smoothstep(.15,.6,gp*5.),gd=smoothstep(.2,.8,g2);
if(f0>0.){gd=smoothstep(.2,.8,vn3(P*1.8+11.));vec3 q0=P*17.,b0=floor(q0-.5),bi=b0;float bd=9.;
for(int a=0;a<8;a++){vec3 c=b0+vec3(a&1,(a>>1)&1,a>>2),e=q0-c-.15-.7*hs(c+.5);float d=dot(e,e);if(d<bd){bd=d;bi=c;}}
vec3 h0=hs(bi+2.3);bool mi=h0.z<.04+.18*(1.-gd);
gc=mix(gb,mi?vec3(.07,.07,.08):(h0.x<.45?vec3(.8,.78,.74):h0.x<.62?vec3(.74,.6,.54):h0.x<.85?vec3(.6,.6,.59):vec3(.44,.45,.47))*(.9+.2*h0.y)*(.78+.36*g1),f0*.75);gu-=mi?f0:0.;}
if(gf>0.){vec3 q=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6)*P*5.,ci=floor(q),gh=hs(ci+.5),gj=hs(ci+3.7);
vec3 d=abs(fract(q)-.5-.3*(gj-.5))/vec3(.26+.12*gh.y,.12+.06*gj.z,.18+.1*gh.z);
float k=gf*step(gh.x,.2+.55*gd)*(1.-smoothstep(.8,1.,max(max(d.x,d.y),d.z)));
gc=mix(gc,vec3(.8,.53,.43)*(.9+.2*gj.y)*(.85+.3*g1),k);gu+=.5*k;}
float ck=0.,cw=max(.012,gp*.6);
if(cw<.08){float n=vn3(P*.45+21.),cr=abs(n-.5)*2.+(gp<.03?.15*abs(vn3(P*2.+5.)-.5):0.),vr=abs(n-.12)*4.,a=min(.012/cw,1.);
ck=(1.-smoothstep(cw*.4,cw,cr))*a*step(.35,g1);gc=mix(gc,vec3(.86,.84,.8),(1.-smoothstep(cw*.3,cw*.8,vr))*a*step(.62,g2)*.8);}
if(gn.y<.8)gc*=mix(vec3(1),vec3(.55,.52,.47),smoothstep(.5,.8,vn3(vec3(P.x*2.2,P.y*.12,P.z*2.2)+1.))*(1.-smoothstep(.3,.8,gn.y))*.8);
float lc=0.;
if(gn.y>.15){lc=smoothstep(.52,.6,vn3(P*1.3+13.)+.45*g2+(gp<.05?.2*vn3(P*8.)-.1:0.)-.24)*smoothstep(.15,.6,gn.y);
gc=mix(gc,g1>.45?vec3(.76,.74,.58)*(.85+.3*g2):vec3(.2,.21,.17),lc*.8);}
if(C.x<${ln/2}.){float rk=clamp((${ln}.-C.x)*.01,0.,1.),up=step(.7,gn.y);
vec3 rs=mix(vec3(.5,.52,.48),vec3(.74,.64,.48),rk)*(.72+.42*g1+.18*g2)*(.88+.24*vn3(P*2.3+7.));
vec2 jq=mix(vec2(abs(gn.x)>abs(gn.z)?P.z:P.x,P.y*2.2),P.xz,up)/1.1;jq.x+=(1.-up)*hs(vec3(floor(jq.y),3.,1.)).x;

#ifdef PAVED
if(up>.5){vec2 pq=P.xz/2.6;pq.x+=.5*mod(floor(pq.y),2.)+.3*hs(vec3(floor(pq.y),7.,3.)).x;vec3 ph=hs(vec3(floor(pq),9.));rs*=.86+.26*ph.x;jq=vec2(fract(pq.x)/1.1*2.6,fract(pq.y)/1.1*2.6);jq=clamp(min(jq,2.6/1.1-jq),0.,.5);}
#endif
vec2 jf=.5-abs(fract(jq)-.5);float jd=min(jf.x,jf.y)*1.1,jw=max(.014,gp*.7),jt=(1.-smoothstep(jw,jw*2.5,jd))*(1.-smoothstep(.06,.25,gp));
#ifdef PAVED
jt*=1.-.75*up*smoothstep(.02,.09,gp);
#endif
float mk=smoothstep(.55,.75,.6*vn3(P*.45+5.)+.25*g2+.25*C.y+.12*gn.y-.06)*smoothstep(-.3,.6,gn.y);
#ifdef PAVED
if(up>.5&&C.y>1.5){float pe=C.y-2.,pw0=.05;
mk=.8*clamp((pw0-jd)/max(gp,.02)+.5,0.,1.)*min(1.,2.*pw0/gp)*smoothstep(.5,.56,vn3(P*.6+5.)+.2*pe);
mk=max(mk,smoothstep(-.04-gp,.04+gp,pe-.45-.7*vn3(P*1.7+2.)));}
#endif
vec3 mc=mix(vec3(.11,.19,.05),vec3(.2,.24,.07),rk)*(.75+.5*g2);
gc=mix(rs,mc,max(mk,jt*.6));ck=jt*.35;lc=0.;}
gc=mix(gc,vec3(.12,.11,.1),ck*.9);
t.rgb=gc;t.a=.5+.25*(g2-.5)+.08*gu-.3*ck+.05*lc;}`,[da,eo]=[[.75,.04,.03],[.9,.6,.05]],B=(e,t,n,r,i,a)=>{for(let o of[t,n,r])e.push(o[0],o[1],o[2],i[0],i[1],i[2],a[0],a[1],-1,a[2])},to=(e,t,r,i,a,o)=>{let s=e=>A(a,e,91),c=2+Math.floor(3*s(0)),l=.8+.4*s(1),u=da.map((e,t)=>e*l*(t?1+.5*s(2):1));if(o&&s(5)<.5){let[e,n,a]=[.11+.02*c,r+1.6,[0,1,0]],s=u.map(e=>.7*e);B(o,[t-e,n,i],[t+e,n,i],[t,n+.2,i],a,s),B(o,[t,n,i-e],[t,n,i+e],[t,n+.2,i],a,s)}for(let a=0;a<c;a++){let o=n*(a/c+.3*s(3+a)),l=[t+.5*s(10+a)*Math.cos(o),r+1.55+.35*s(20+a),i+.5*s(10+a)*Math.sin(o)],d=.16+.1*s(30+a),[f,p]=[.4*(s(40+a)-.5),.4*(s(50+a)-.5)],m=(e,t)=>l[1]+f*e+p*t,h=Math.hypot(f,1,p),g=[-f/h,1/h,-p/h];for(let t=0;t<5;t++){let[r,i]=[n*t/5+o,n*(t+.5)/5+o],a=[l[0]+d*Math.cos(i),0,l[2]+d*Math.sin(i)];a[1]=m(a[0]-l[0],a[2]-l[2])+.02;let s=e=>{let t=[l[0]+.55*d*Math.cos(e),0,l[2]+.55*d*Math.sin(e)];return t[1]=m(t[0]-l[0],t[2]-l[2]),t};B(e,l,s(r),a,g,u),B(e,l,a,s(r+n/5),g,u)}let _=.3*d;B(e,[l[0]+_,l[1]+.015,l[2]],[l[0]-_/2,l[1]+.015,l[2]+_*.87],[l[0]-_/2,l[1]+.015,l[2]-_*.87],g,eo)}},no=(e,t,n,r,i,[a,o],s=1)=>{let c=(e,n)=>((e-t)*a+(n-r)*o)/(Math.hypot(e-t,n-r)||1),l=e=>A(i,e,83),[u,d,f]=[(.95+.3*l(0))*s,(.55+.25*l(1))*s,1.6*l(2)],p=[];for(let e=0;e<8;e++){let i=f+Math.PI/2*(e%4)+.5*(l(10+e)-.5),a=(e<4?u:.6*u)*(.8+.4*l(20+e));p.push([t+a*Math.cos(i),e<4?n-.15:n+d*(.8+.4*l(30+e)),r+a*Math.sin(i)])}let[m,h,g]=tn[1],_=(n,i,a,o)=>{let[s,c,l]=[p[n],p[i],p[a]],[u,d,f]=[c[0]-s[0],c[1]-s[1],c[2]-s[2]],[_,v,y]=[l[0]-s[0],l[1]-s[1],l[2]-s[2]],[b,x,S]=[d*y-f*v,f*_-u*y,u*v-d*_],C=(b*(s[0]+c[0]+l[0]-3*t)+S*(s[2]+c[2]+l[2]-3*r)+x<0?-1:1)/(Math.hypot(b,x,S)||1);[b,x,S]=[b*C,x*C+.5,S*C];let w=1/Math.hypot(b,x,S);for(let t of[n,i,a]){let n=o*(t<4?.7:1);e.push(p[t][0],p[t][1],p[t][2],b*w,x*w,S*w,m*n,h*n,se,g*n)}};_(4,5,6,.7),_(4,6,7,.64);for(let e=0;e<4;e++){let t=(e+1)%4,n=.45+.13*l(40+e);c((p[e][0]+p[t][0])/2,(p[e][2]+p[t][2])/2)<-.35||(_(e,t,4+t,n),_(e,4+t,4+e,n*.94))}for(let n=0;n<12;n++){let i=4+(n+1)%4,a=n<8?p[n]:p[n-4].map((e,t)=>(e+p[i][t])/2);if(c(a[0],a[2])<-.1)continue;let o=Math.atan2(a[2]-r,a[0]-t)+.8*(l(50+n)-.5),[s,u]=[[.45,.75,1.1][n>>2]+.3*(l(62+n)-.5),.85+.45*l(74+n)],[d,f,_]=[Math.cos(o),Math.sin(o),.3+.1*l(86+n)],v=[a[0]+d*u*Math.cos(s),a[1]+u*Math.sin(s),a[2]+f*u*Math.cos(s)],y=1/Math.hypot(.5,1),b=.8+.3*l(98+n);for(let[t,n]of[[[a[0]+f*_,a[1],a[2]-d*_],.55],[[a[0]-f*_,a[1],a[2]+d*_],.55],[v,1]]){let r=n*b;e.push(t[0],t[1],t[2],d*.5*y,y,f*.5*y,m*r,h*r,it,g*r)}}},V=.28,H=(e,t,n)=>(e*2+ +t)*4+n,ro=Array.from({length:24},(e,t)=>{let n=t%4;return H(2-Math.floor(t/4)%3,t>=12,n)}),io=e=>7e3+13*e,ao=(e,t)=>8+5*A(e,1,77)+(2-t),oo=()=>{let[e,t,r,i]=[[],[],[],[]];return{add:(a,o,s,c,l,d,f,p,m=1)=>{let h=Math.abs(Math.floor(l))%4,g=ao(io(h),d),_=ao(l,d)*m,v=u(a+f,s+p,1.3);e.push(a,o,s,n*A(l,90,77),_/g,f,p,.3+.7*m,c/V,v,n*A(l,91,77),g,1,0,0,0),t.push(a+.5*f,o+.5*_,s+.5*p,.5*_+5*(.3+.7*m)),r.push(H(d,!1,h)),i.push(H(d,!0,h))},done:()=>{let n=[],a=[],o=[];for(let e=0;e<3;e++)for(let t of[!1,!0])for(let r=0;r<4;r++){let i=n.length/10;nn(n,0,0,0,V,io(r),e,0,0,t?0:Math.max(e,1)),a[H(e,t,r)*2]=i,a[H(e,t,r)*2+1]=n.length/10-i;let s=i;for(;s*10<n.length&&Math.abs(n[s*10+8]- -1.084)<8e-4;)s++;o[H(e,t,r)]=s-i}return{mesh:n,ranges:a,hard:o,inst:e,sphere:t,near:r,far:i,order:ro}}}},U=(e,n,r,i,a,[o,s])=>{let c=Math.min(i,...r.map((e,t)=>(e-n[t])/3)),l=(e,t)=>[0,1,2].map(i=>{let a=e>>i&1,o=a?r[i]:n[i];return i===t?o:o+(a?-c:c)}),u=(e,t)=>x([0,1,2].map(n=>t>>n&1?e>>n&1?1:-1:0)),d=(r,i)=>{i[1]<-.5||dt(r,()=>i,c=>{let l=r[c],u=ta+(1-ta)*t((l[1]-n[1]-.5)/1.5);e.push(...l,...i,ln-100*o,s,w.ROCK,a*u)})};for(let e=0;e<3;e++){let[t,n]=[1<<(e+1)%3,1<<(e+2)%3];for(let r of[0,1<<e])d([r,r|t,r|t|n,r|n].map(t=>l(t,e)),u(r,1<<e));let[r,i]=[(e+1)%3,(e+2)%3];for(let a of[0,t,n,t|n])d([l(a,r),l(a,i),l(a|1<<e,i),l(a|1<<e,r)],u(a,t|n))}for(let e=0;e<8;e++){let t=[l(e,0),l(e,1),l(e,2)];d([t[0],t[1],t[2],t[2]],u(e,7))}},so=e=>{let[t,n,r]=e??[.64,.59,.48],i=(t+n+r)/3;return{warm:Math.min(Math.max((t-r)/.3,0),.99),dark:.75+.4*Math.min(i/.6,1)}},co=e=>{let t=[],{warm:n,dark:r}=so(e?.sand?.[0]),i=e=>e.map(e=>e.toFixed(4)).join(),a=new Set((e?.terraces??[]).map(i));return(e?.ruins??[]).forEach((e,o)=>{let[s,c,l,u,d,f]=e;if(!a.has(i(e))){let e=r*(F[0]+(F[1]-F[0])*A(o,3,47));U(t,[s,c,l],[u,d,f],dr,e,[n,A(o,4,47)]);return}let p=r*di.shade*(.95+.1*A(o,3,48)),{rim:m,out:h,bevel:g,moss:_}=di;U(t,[s,c,l],[u,d-m,f],dr,p,[n,0]),U(t,[s-h,d-m,l-h],[u+h,d,f+h],g,p*1.12,[n,_*(.8+.4*A(o,4,48))])}),t},lo=`bool tk=abs(c.z-(${re}))<.0008;float hv=Pc.w,H=hv*Pb.x;vec3 q=p;
if(tk){q.xz*=Pc.x;q.y*=Pb.x;}else{q.y-=hv;q*=Pb.w;q.y+=H;}
float cs=cos(Pa.w),sn=sin(Pa.w);q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z);
float t=tk?clamp(q.y/H,0.,1.):1.,ph=Pc.z;
q.xz+=(Pb.yz+vec2(sin(T*.8+ph),sin(T*.63+ph*1.3))*.012*H)*t*t;
if(!tk){float e=length(p-vec3(0,hv,0));q.y+=.05*e*sin(T*2.3+ph+e);}
P=Pa.xyz+q;N=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);Rp=P;Wa=0.;C=c;
float b=Pc.y;if(b>0.){float k=min(2.*b,1.),f=1.-max(2.*b-1.2,0.),g=4.*c.y;C.xyw=(c.xyw+(vec3(${en.join(`,`)})*g-c.xyw)*k)*f;}
Lb=vec3(-1);Lp=p+vec3(0,2.*ph,0);`,uo=`if(Lb.x>=0.&&abs(C.z-(${it}))<.0003&&dot(P-E,P-E)<144.){float t=Lb.z,s=Lb.x+Lb.y,x=s>1e-4?(Lb.y-Lb.x)/s*(1.-t):0.,y=t-.38;if(x*x*4.+y*y*2.6>1.)discard;}`,es=`
#ifdef FADE
if(abs(L-(${re}))<.0008){float kr=1.-smoothstep(.3,1.,pw*14.);if(kr>0.){float kn=1.-smoothstep(.3,1.,pw*38.),kf=1.-smoothstep(.3,1.,pw*55.),a=kn>0.?vn(vec2((Lp.x+Lp.z)*18.,Lp.y*.6)):.5,b=kf>0.?.5+.5*sin((Lp.x*.8-Lp.z)*110.+a*6.):.5,r=.5+.5*sin(Lp.y*28.+3.*kn*(a-.5)),fb=.6*a+.4*b;c*=mix(1.,.7+.6*fb,kn)*(1.-.3*kr*smoothstep(.5,.95,r));h+=kn*.015*fb-kr*.02*r;}}
#endif
`,ts=`
#ifdef FADE
if(Lb.x>=0.&&abs(L-(${it}))<.0003){float kv=(1.-smoothstep(.3,.9,pw*25.))*(1.-smoothstep(8.,12.,length(P-E)));if(kv>0.){float t=Lb.z,x=abs(Lb.y-Lb.x),v=abs(fract(t*9.-x*7.)*2.-1.),y=t-.38,r=x*x*4.+y*y*2.6;c*=mix(1.,(.8+.16*v+.12*smoothstep(.85,1.,v))*(1.-.3*r*r),kv);c=mix(c,c*1.35+vec3(.02,.02,.008),kv*(1.-smoothstep(.006,.026,x)));}}
#endif
`,ns=`#version 300 es
#define FADE
#define BEACH
${m}${c}${h}${o}${r}
${E}#ifdef VISION
${_}#endif
${oe}void main(){
${ae}if(dz())discard;
float L=C.z,s=0.,g=0.,kb=0.,h=0.,pw=max(length(dFdx(P)),length(dFdy(P)));vec3 c=C.xyw,n=normalize(N),m=n,w=n,y=vec3(1),sw=y,V=normalize(E-P);
//FOREST
${D}
${nt}
${T}
${g}
c=c*e(l)+e(sp*R.x);
${p}${le},ht=0.;float xr=0.;vec3 fc=F.rgb;
${e}o=vec4(${ce},1);
${y}}`,W={x:700,z:125,top:400,rim:75},G=[0,20,38,52,62,70,75,81,90,102,117,134,154,176,200,226,255,286,320,356,394,434,476,520,566,614,664,716,770],rs=2.25,K={x:W.x-170,z:W.z-300,top:220,foot:300},is=(e,t,n)=>{let r=(r,i)=>1-Math.abs(2*k(e*r+n/500,t*r+n/700,i)-1);return Math.min((.65*r(11,31)+.35*r(27,32))**1.5*1.25,1)},as=(e,t)=>k(Math.cos(e)*1.6+5,Math.sin(e)*1.6+5,t),os=e=>Math.exp(-((Math.atan2(Math.sin(e-rs),Math.cos(e-rs))/.38)**2)),ss=Math.atan2(K.z-W.z,K.x-W.x),cs=e=>{let t=560+240*as(e,41)+160*Math.max(Math.cos(e-ss),0)**2,n=Math.cos(e);return n<0?Math.min(t,(W.x-192)/-n):t},ls=(e,n)=>{let{top:r,rim:i}=W,[a,o]=[Math.cos(n),Math.sin(n)],s=os(n),c=r+70*(as(n,42)-.5)-95*s,l=cs(n),u=1.5+.9*as(n,43),d=r-85,f;if(e<=i)f=d+(Math.max(c,d+4)-d)*t((e-30)/(i-30));else{let n=Math.max((l-e)/(l-i),0),r=95*s*(1-t((e-i)/260));f=((c+r)*n**u-r*n)*(1+.16*(is(a,o,e)-.5)*t((e-i)/40)*(1-.6*t((e-420)/200)))+14*(k((W.x+a*e)/90,(W.z+o*e)/90,33)-.5)*t(1-n)*t(6*n)}let[p,m]=[W.x+a*e,W.z+o*e],h=Math.hypot(p-K.x,m-K.z)/K.foot,g=K.top*Math.max(1-h,0)**1.6*(.9+.2*k(p/60,m/60,44))-25*Math.exp(-((h/.12)**2)),_=Math.max(Math.min(30,f,g),.001),v=Math.max(_-Math.abs(f-g),0)/_;return Math.max(f,g)+v*v*_/4},us=(e,n,r,i)=>{let a=r/W.top,o=k(e/40,n/40,34),s=a+.12*(o-.5),c=[.025,.07,.03],l=[.09,.1,.05],u=[.075,.065,.06],d=[.06,.035,.03],f=rt(c,l,t((s-.28)/.14));f=rt(f,u,t((s-.42-.12*i)/.1)),f=rt(f,d,t((s-.9)/.08));let p=.45+.9*i+.2*(o-.5);return f.map(e=>e*p)},ds=()=>{let e=G.length,t=new Float64Array(e*96*4);for(let r=0;r<e;r++)for(let i=0;i<96;i++){let a=i/96*n,[o,s]=[W.rim,G[e-1]],c=G[r]<=o?G[r]:o+(cs(a)-o)*(G[r]-o)/(s-o),l=(r*96+i)*4;t[l]=W.x+Math.cos(a)*c,t[l+1]=ls(c,a),t[l+2]=W.z+Math.sin(a)*c,t[l+3]=is(Math.cos(a),Math.sin(a),c)}let r=(e,t)=>(e*96+(t+96)%96)*4,i=(n,i)=>{let[a,o]=[r(n,i-1),r(n,i+1)],[s,c]=[r(Math.max(n-1,0),i),r(Math.min(n+1,e-1),i)],l=[t[o]-t[a],t[o+1]-t[a+1],t[o+2]-t[a+2]],u=[t[c]-t[s],t[c+1]-t[s+1],t[c+2]-t[s+2]],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]];d[1]<0&&(d=d.map(e=>-e));let f=Math.hypot(d[0],d[1],d[2])||1;return n?d.map(e=>e/f):[0,1,0]},a=(e,n,a)=>{let o=r(n,a),[s,c,l]=[t[o],t[o+1],t[o+2]],u=us(s,l,c,t[o+3]);e.push(s,c,l,...i(n,a),u[0],u[1],-1,u[2])},o=[];for(let t=0;t<e-1;t++)for(let e=0;e<96;e++)a(o,t,e),a(o,t+1,e),a(o,t+1,e+1),a(o,t,e),a(o,t+1,e+1),a(o,t,e+1);return o},ec=e=>{let[t,n,r,i]=[28,a.sea-840,125,560],o=e=>{let n=e/t;return 70*(4*n*(1-n))**.7*(.45+.75*k(n*5,3,9))},s=(e,s)=>[n-60*s,s?o(e):a.water-1,r+(e/t-.5)*i,.6,.8,0,on[0],on[1],-1,on[2]];for(let n=0;n<t;n++)e.push(...s(n,0),...s(n+1,0),...s(n+1,1),...s(n,0),...s(n+1,1),...s(n,1))},tc=ct(b([[0,-1],[1,0],[0,1]],4),[1,1,1]),nc=(e,t)=>{let[n,r]=[a.shore+4,j.sections[2][1]];for(let i=0;i<nr;i++){let a=e=>A(i,e,31),[o,s]=[n+(r-n)*a(1),3+(ei-3)*a(2)*a(2)];if(s<j.r+1.5&&j.sections.some(([e,t])=>o>e&&o<t))continue;let[c,l,u]=[125+(a(3)<.5?s:-s),.12+.3*a(4)*a(4),.03+.04*a(5)];ee(e,tc,[o,t(o,c)+.2*l,c],tt(7*a(5),0),[0,0,0],[l*(.6+a(6)),.7*l,l],[u,u,u])}},rc=(e,t,[n,r,i,a],[o,s,c,l])=>{let u=o>=i||c<=n||s>=a||l<=r?[[n,r,i,a]]:[[n,r,o,a],[c,r,i,a],[Math.max(o,n),r,Math.min(c,i),s],[Math.max(o,n),l,Math.min(c,i),a]];for(let[n,r,i,a]of u)if(i>n&&a>r){let o=(e,n)=>[e,t[1],n,...t.slice(3)],[s,c,l,u]=[o(n,r),o(i,r),o(i,a),o(n,a)];e.push(...s,...l,...c,...s,...u,...l)}},ic=new WeakMap,ac=e=>{let t=ic.get(e);if(t)return t;let n=e.relief&&ot(e.relief),[r,i,o,s,c]=n?[n.x0,n.z0,n.cell,n.nx,n.nz]:[a.sea,0,10,(a.east-a.sea)/10+1,26],[l,u]=e.cove?.sand??[sn,tr],d=P.length,f=(e,t)=>[...P.map(t=>e-t).reverse(),...Array.from({length:t},(t,n)=>e+n*o),...P.map(n=>e+(t-1)*o+n)],[p,m]=[f(r,s),f(i,c)],[h,g]=[p.length,m.length],_=new Float64Array(h*g);for(let e=0;e<g;e++)for(let t=0;t<h;t++){let[i,l]=[O(t-d,0,s-1),O(e-d,0,c-1)],u=n?n.h[i+l*s]:a.water+(r+i*o-a.shore)*.1;_[t+e*h]=Math.max(u-ti*Math.max(r-p[t],0),ai)}let v=(e,t)=>_[O(e,0,h-1)+O(t,0,g-1)*h],y=[],b=[];for(let t=0;t<g;t++)for(let r=0;r<h;r++){let[i,o,s]=[p[r],m[t],v(r,t)],[c,d]=[Math.max(r-1,0),Math.min(r+1,h-1)],[f,_]=[Math.max(t-1,0),Math.min(t+1,g-1)],S=n?x([(v(c,t)-v(d,t))/(p[d]-p[c]),1,(v(r,f)-v(r,_))/(m[_]-m[f])]):[0,1,0],C=.92+.16*k(i/11,o/11,5),w=O((i-(e.cove?.litter??a.trees+2))/14,0,1),T=l.map((e,t)=>(e+(u[t]-e)*w)*C),E=e.cove?.turf,D=E&&n?E.at(i,o):0;y.push([i,n?s:a.water-.02,o,...S,T[0],T[1],N+oi*D,T[2]]),b.push([i,a.water+I,o,0,1,0,a.water+I-s,0,-5,0])}let S=[[],[]],C=n?.hole??[0,0,0,0],w=e.station?.hatch;for(let e=0;e<g-1;e++)for(let t=0;t<h-1;t++){let[n,r,i,o]=[t+e*h,t+1+e*h,t+1+(e+1)*h,t+(e+1)*h];p[t]>=C[0]&&p[t+1]<=C[2]&&m[e]>=C[1]&&m[e+1]<=C[3]?w&&rc(S[0],y[n],[p[t],m[e],p[t+1],m[e+1]],w):S[0].push(...y[n],...y[i],...y[r],...y[n],...y[o],...y[i]),Math.min(_[n],_[r],_[i],_[o])<a.water+.05&&S[1].push(...b[n],...b[i],...b[r],...b[n],...b[o],...b[i])}if(ec(S[0]),n&&!e.cove){let e={relief:n};nc(S[0],(t,n)=>ue(e,t,n))}return ic.set(e,S),S},oc=e=>ac(e)[0],sc=e=>ac(e)[1],q=e=>{let t=String(+e.toPrecision(7));return/[.e]/.test(t)?t:`${t}.`},cc=Array.from({length:7},(e,t)=>{let[n,r]=[.6*Math.exp(.66*t),(t-2)*.8];return{k:n,dx:Math.cos(r),dz:Math.sin(r),speed:Math.sqrt(n)*1.3,phase:r*5}}),lc=({k:e,dx:t,dz:n,speed:r,phase:i},a)=>`gd+=vec2(${q(t)},${q(n)})*cos(dot(vec2(${q(e*t)},${q(e*n)}),w)-T*${q(r)}${i<0?``:`+`}${q(i)})*(1.-smoothstep(.15,.6,${q(e)}*pf))*${a};`,uc=(e,t,n)=>`vec2 w=${e}+1.5*vn(${e}*.09+T*.04),gd=vec2(0);
${cc.slice(0,5).map(e=>lc(e,`.055`)).join(``)}
${t===null?``:`if(${t}<18.){float m=.04-.04*smoothstep(6.,18.,${t});${cc.slice(5).map(e=>lc(e,`m`)).join(``)}}
`}gd*=.35+.65*smoothstep(0.,.6,${n});`,dc=`${I}+${I}*sin(T*.55+q.y*.13+4.*vn(q*.05))`,el=e=>`{vec2 q=P.xz;float d=C.x-(${dc});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${e},fo;vec3 V=(E-P)/ds;
${uc(`q`,`ds`,`d`)}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${l}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${d}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
${f}
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`,[tl,nl]=M.FADE,rl=`if(y<.42){wl=${I}-(${dc});dp=wl-y;
if(dp>0.&&dp<${q(nl)}&&pw<.1){float pf=pw,rh=min(dp,${q(M.HOLD)})*(1.-smoothstep(${q(tl)},${q(nl)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${uc(`sq`,null,`dp`)}
q-=gd*${q(M.BEND)}*rh;}}`,J=[(j.sections[1][0]+j.sections[1][1])/2,j.sections[2][1]-2],il=`float cz=abs(q.y-125.);if(cz<40.){
float ht=max(max(1.-abs(q.x-${J[0]}.)/26.,1.-abs(q.x-${J[1]}.)/14.),0.),
wd=cz/(1.+1.2*smoothstep(${J[1]-14}.,${J[1]+6}.,q.x))+6.*vn(vec2(q.x*.06,q.y*.15))+30.
-30.*smoothstep(8.,20.,q.x)*(1.-smoothstep(${J[1]+8}.,${J[1]+26}.,q.x))-3.*ht;
if(wd<29.)c*=mix(vec3(1),vec3(.13,.09,.07),(1.-smoothstep(18.,29.,wd))*(.7+.3*vn(q*.7)));
if(wd<19.){vec2 u=q*2.5+2.*vn(q*.3),ic=floor(u),fc=fract(u);float d1=9.,d2=9.,id=0.;
for(int j=0;j<9;j++){vec2 g=vec2(j%3,j/3)-1.,o=ic+g,pt=g+vec2(h3(vec3(o,1)),h3(vec3(o,2)))-fc;float d=dot(pt,pt);
if(d<d1){d2=d1;d1=d;id=h3(vec3(o,3));}else if(d<d2)d2=d;}
float fk=1.-smoothstep(.3,1.,pw*8.),e=sqrt(d2)-sqrt(d1),fe=fk*min(19.-wd,1.),ck=mix(1.,smoothstep(0.,.1,e),fe),cb=mix(1.,smoothstep(0.,.25,e),fe),a=step(wd+1.5*id,18.),gl=a*smoothstep(.8,.86,vn(q*.3));
h=cb*mix(h,.02+f2*.012*vn(q*5.),a)*(1.-gl);c*=.4+.6*ck;
c=mix(c,vec3(1,.94,.88)*(.03+.05*id+.2*ck*vn(q*2.5)*vn(q*9.))*ck*(1.-.7*gl)+vec3(2.,.4,.05)*(1.-ck)*fk*ht*step(.75,id)*smoothstep(9.,4.,cz),a);
bw=mix(bw,gl,a);}}`,al=`{vec2 q=P.xz;float y=P.y-WATERLINE,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
${rl}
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
lc=.22*(${rn(`gn`,[`mat2(.8,.6,-.6,.8)`,`mat2(.4,-.92,.92,.4)`],`p`,`k`)})*(1.-smoothstep(.04,.1,pw))*smoothstep(0.,.3,dp)*(1.-smoothstep(1.5,6.,dp));}
bw*=(.35+.65*smoothstep(wl+.12,wl,y))*(1.-smoothstep(0.,.1,dp));}
#ifndef NOCHAR
${il}
#endif
}`,ol=`c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${ea};`,sl=e=>`{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${ut}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${e})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${C}c=mix(c,F.rgb,${e});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`,cl=`#ifdef TURF
if(bs&&L>${q(N+oi*.02)}){vec2 tq=P.xz;float tg=clamp((L-(${q(N)}))/${q(oi)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`,ll=`1.-exp(-F.a*ds*(1.+${S}*exp(${s}*(U-E.y))))`,ul=`#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${a.water}.
#define LITTER_X ${a.trees+4}.
#endif
float vn(vec2 p);
float gn(vec2 p);
#endif
`,dl=`#ifdef BEACH
if(L<-6.5)${te(ll)}
if(L<-5.5)${sl(ll)}
if(L<-4.5)${el(ll)}
#endif
`,eu=`#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${N}))<.005;if(bs)${al}
${cl}if(abs(L-(${et}))<.001)${de}
//FOREST
if(abs(L-${w.GRATE}.)<.5)h*=4.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${a.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${ne}))<.005)${ie}
#endif
`,tu=`#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${w.STEEL}.)<.5||abs(L-${w.METAL}.)<.5)R=vec2(${lt});
if(abs(L-${w.GRATE}.)<.5)R=vec2(${v});
if(dm>0.)R=vec2(${i});
#endif
`,nu=`#ifdef BEACH
${ol}
${st}
c+=(step(abs(L-${w.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${w.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${w.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
#endif
`,Y=e=>`vec3(${e.map(e=>q(e)).join(`,`)})`,ru=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${Y(e)}
#define SEA_DEEP ${Y(t)}
#define SEA_TAKE ${Y(n)}
`+(r?`#define TURF
#define TURF_RGB ${Y(r.rgb)}
`:``),iu=e=>e.open?.water===void 0?``:`#define WATERLINE ${q(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,au={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+iu(e)+(e.cove?ru(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:ul,sky:`#ifdef BEACH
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
`,own:dl,rock:`#ifdef BEACH
//ROCK
#endif
`,surface:eu,spec:tu,reflect:nu}},X=64,ou=(e,t,n,[r,i,a],o,s,c)=>{let l={seams:R(128),marks:R(128),rust:R(128)};for(let t of e)z(l.seams,t,0,t,128,ur,c+t);for(let e of t)z(l.seams,0,e,128,e,ur,c+50+e);for(let e of n)for(let t of[-1,1]){let n=e+t*r*X;aa(l.seams,n,0,n,128,i*X,a*X,c+3*e+t)}for(let e=0;e<o.scratches;e++){let t=8+48*A(e,0,c+20)+64*(e&1),n=128*A(e,1,c+20),r=Math.PI/2+.8*(A(e,2,c+20)-.5),i=12+18*A(e,3,c+20);z(l.marks,t,n,t+Math.cos(r)*i,n+Math.sin(r)*i,ri,c+30+e,L.scratch)}for(let t=0;t<o.chips;t++){let n=e[t%e.length]+(A(t,0,c+60)<.5?-1:1)*(2+1.5*A(t,1,c+60));oa(l.marks,n,128*A(t,2,c+60),1.6+1.4*A(t,3,c+60),c+61+t,L.chip)}for(let n=0;n<o.rust;n++){let r=t.length==0,i=r?e[n%e.length]+2*Math.cos(s):6+116*A(n,0,c+70),a=r?8+112*A(n,1,c+70):t[n%t.length]+2,o=cr*X*(.6+.4*A(n,2,c+70));ra(l.rust,i,a,r?s:Math.PI/2,o,li*X,ni,c+71+n)}return l},su=e=>{let t={seams:R(128),marks:R(128),rust:R(128)};for(let n=0;n<8;n++){let r=n*16;z(t.seams,0,r+.7,128,r+.7,un,e+n);let i=(-128*A(n,0,8)%128+128)%128;for(let a of[i,i+64])z(t.seams,a+.5,r+1,a+.5,r+16,un,e+20+n+a,.8);for(let i=0;i<or;i++){let a=r+4+9*A(n,i,e+40),o=128*A(n,i+4,e+40),s=X*(.4+.7*A(n,i+8,e+40));z(t.marks,o,a,o+s,a+1.5*(A(n,i+12,e+40)-.5),na,e+41+9*n+i,L.grain)}}for(let n=0;n<rr;n++){let r=Math.floor(4*A(n,0,e+80))*2+(n&1),i=10+108*A(n,1,e+80),a=r*16+8+.5;ia(t.marks,i,a,2,L.knot),ii.forEach((r,o)=>{let s=2*Math.PI*A(n,2+o,e+80);ca(t.marks,i,a,r*X,s,s+5,ri,e+85+3*n+o,L.knot)})}return t},cu=(e,t,{seams:n,marks:r,rust:i},a)=>{la(e,t,i,L.rust,sr,dn,cn);for(let e=0;e<16384;e++)n.w[e]=Math.max(n.w[e]*a,r.w[e]);la(e,t,n,1,sa,ui,si)},lu=()=>{let e=at().slice();cu(e,w.METAL,ou([0,64],[0,64],[0,64],ar,er,0,901),L.plate);let t=[0,32,64,96].map(e=>e+.5);return cu(e,w.STEEL,ou(t,[],[t[0],t[2]],an,ir,lr,951),L.steel),cu(e,w.WOOD,su(981),1),e},uu=[.36,.37,.38],du=.18,ed={rgb:[.62,.45,.04],tip:.3},td={half:.11,sides:8,e:.45},nd={wide:1,front:-1,back:.45,mid:.5,skid:.18,stripes:5,node:.15,plate:.035,turn:.25},rd={long:1.3,gap:.06,chamfer:.05,wander:.16,profile:[[.28,-.25],[.28,.08],[.26,.13],[.21,.3],[.155,.93],[.135,.98],[.09,1]],cap:{half:.12,high:.035,lift:.01,sides:8,e:.4,inset:.12},steel:[.16,.17,.17]},id={long:1,half:.27,sides:12,e:.3,bulge:.04,cloth:[.46,.42,.31],wander:.14,earth:[.24,.19,.12],steel:[.33,.34,.33],post:.03},ad={seawall:.4,casemate:.36,barrier:.46,tower:.4,wet:.9,panel:2.5,wallPanel:3},od={n:16,e:.35},sd=[[-.62,-.6],[-.62,.5],[-.65,1.05],[-.73,1.55],[-.88,2],[-1.06,2.36],[-1.22,2.6],[-1.2,2.75],[-1.04,2.82],[.48,2.82],[.6,2.72],[.6,-.6]],cd=.8,ld=[.52,.48,.38],ud={rgb:[.24,.27,.16],long:1.6,high:1,cols:8,rows:4},dd=[.42,.43,.45],ef=[.03,.03,.035],Z={keep:.6,wide:[2.4,3.2],tall:[.7,1.05],wobble:.22,sides:6,sink:.12,top:[.19,.4,.08],mid:[.13,.31,.06]},Q={blades:13,root:.14,rise:[1.38,.22],arch:.55,long:[.7,.45],wide:.04,steps:3,dry:.22,rgb:[.3,.38,.16],tip:[.55,.58,.3],straw:[.66,.6,.38],fan:4,fanWide:.16},tf={x:-5.45,top:-1.6,width:4.4,height:6.05,reach:.55,layer:.03,behind:.05,lamp:ci},nf=(e,t,n,r,i,a,o)=>{let s=e=>A(i,e,191);if(s(0)>=Z.keep)return;let c=a*(Z.wide[0]+(Z.wide[1]-Z.wide[0])*s(1))/2,l=a*(Z.tall[0]+(Z.tall[1]-Z.tall[0])*s(2)),u=Z.sides,d=2*Math.PI*s(3),f=.85+.3*s(4),p=(e,a)=>{let s=d+2*Math.PI*(e%u)/u,p=1+Z.wobble*(A(i,e%u+8,193)-.5)*2,[m,h]=a===0?[c*p,-Z.sink]:a===1?[.8*c*p,.6*l]:[0,l],[g,_]=[Math.cos(s),Math.sin(s)],[v,y,b]=a===2?[0,1,0]:[g*(a?.75:.5),a?.66:.87,_*(a?.75:.5)],x=a===0?o:(a===1?Z.mid:Z.top).map(e=>e*f);return[t+m*g,n+h,r+m*_,v,y,b,x[0],x[1],se,x[2]]},m=(t,n,r)=>e.push(...t,...n,...r),h=p(0,2);for(let e=0;e<u;e++){let[t,n,r,i]=[p(e,0),p(e+1,0),p(e,1),p(e+1,1)];m(t,n,i),m(t,i,r),m(r,i,h)}},$=(e,t,n,r,i,a,o,s)=>{let c=1/Math.hypot(i,1.4,a);e.push(t,n,r,i*c,1.4*c,a*c,o[0]*s,o[1]*s,se,o[2]*s)},rf=(e,t,n,r,i,a)=>{let o=e=>A(a,e,175);for(let t=0;t<Q.blades;t++){let o=e=>A(a,t*8+e,177),s=2*Math.PI*(t+.8*o(0))/Q.blades,[c,l]=[Math.cos(s),Math.sin(s)],u=Q.root*Math.sqrt(o(1)),[d,f,p]=[n+u*c,r,i+u*l],m=Q.rise[0]+Q.rise[1]*(o(2)-.5)-.25*(u/Q.root),h=Q.long[0]+Q.long[1]*o(3),g=o(4)<Q.dry,_=.82+.3*o(5),v=s+Math.PI/2+.6*(o(6)-.5),[y,b]=[Math.cos(v),Math.sin(v)],x=e=>g?Q.straw:Q.rgb.map((t,n)=>t+(Q.tip[n]-t)*e*e);for(let t=0;t<Q.steps;t++){let[n,r]=[t/Q.steps,(t+1)/Q.steps],i=m-Q.arch*r*r,a=h/Q.steps,[o,s,u]=[d+c*Math.cos(i)*a,f+Math.sin(i)*a,p+l*Math.cos(i)*a],[g,v]=[Q.wide*(1-n)**.8,Q.wide*(1-r)**.8],[S,C]=[c*Math.sin(i),l*Math.sin(i)],[w,T]=[x(n),x(r)],[E,D]=[_*(.6+.4*n),_*(.6+.4*r)];$(e,d-y*g,f,p-b*g,S,C,w,E),$(e,d+y*g,f,p+b*g,S,C,w,E),$(e,o+y*v,s,u+b*v,S,C,T,D),t<Q.steps-1&&($(e,d-y*g,f,p-b*g,S,C,w,E),$(e,o+y*v,s,u+b*v,S,C,T,D),$(e,o-y*v,s,u-b*v,S,C,T,D)),[d,f,p]=[o,s,u]}}for(let e=0;e<Q.fan;e++){let a=Math.PI*(e+.6*o(e))/Q.fan,[s,c]=[Math.cos(a),Math.sin(a)],l=.25*(o(10+e)-.5),u=(Q.long[0]+.5*Q.long[1])*(.75+.3*o(20+e)),d=Q.fanWide,f=.85+.25*o(30+e);$(t,n-s*d,r,i-c*d,0,0,Q.rgb,.65*f),$(t,n+s*d,r,i+c*d,0,0,Q.rgb,.65*f),$(t,n+s*l*u-c*.15*u,r+u,i+c*l*u+s*.15*u,0,0,Q.tip,f)}};export{U as A,oc as C,uo as D,es as E,no as F,to as I,ua as L,so as M,oo as N,ts as O,V as P,sc as S,ns as T,cd as _,tf as a,au as b,ud as c,sd as d,uu as f,dd as g,ld as h,td as i,co as j,lo as k,id as l,od as m,nf as n,ad as o,du as p,rd as r,ef as s,rf as t,ed as u,nd as v,ds as w,ec as x,lu as y};