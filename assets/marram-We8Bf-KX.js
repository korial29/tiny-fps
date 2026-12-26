import{$y as e,Bc as t,Bx as n,Cx as r,Em as i,Fm as a,Gc as o,Gp as s,Gu as c,Hc as l,Im as u,Jc as d,Kc as f,Kp as p,Lc as m,Mx as h,Ov as g,Qc as _,Rc as v,Rp as y,Tx as b,Uc as x,Up as S,Uu as C,Vb as w,Vx as T,Wc as E,Wu as D,Xp as ee,Yc as te,Zc as ne,_S as O,_l as re,al as ie,bl as ae,cl as k,eb as oe,el as se,ex as ce,fl as le,gf as ue,gl as de,hl as fe,il as pe,kv as me,ll as he,nl as ge,ob as _e,pl as ve,qc as ye,qp as A,rl as be,tb as xe,tl as Se,ul as Ce,vh as we,vl as Te,wh as j,wx as M,xl as Ee,yl as De,zb as Oe,zc as ke}from"./index-Bs8HMlme.js";import{a as Ae}from"./emit-jtOEDq6K.js";import{a as N,d as je,i as Me,l as Ne,n as Pe,p as Fe,s as P,t as Ie,u as Le}from"./stroke-BluVEbgG.js";import{$ as Re,B as ze,E as Be,F as Ve,G as He,H as Ue,I as We,J as F,K as Ge,L as Ke,M as qe,N as Je,O as Ye,Q as Xe,R as Ze,S as Qe,U as $e,V as et,W as tt,Y as nt,Z as rt,a as it,c as at,et as ot,g as st,h as ct,i as lt,j as I,k as ut,m as dt,nt as ft,o as pt,p as mt,q as ht,r as L,s as gt,tt as _t,u as vt,v as yt,x as bt}from"./data-DTDSlywx.js";import{t as xt}from"./stone-DGK4Ezmw.js";var St=`{vec3 gn=normalize(N);float gp=max(length(dFdx(P)),length(dFdy(P)));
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
if(C.x<${Ue/2}.){float rk=clamp((${Ue}.-C.x)*.01,0.,1.),up=step(.7,gn.y);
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
t.rgb=gc;t.a=.5+.25*(g2-.5)+.08*gu-.3*ck+.05*lc;}`,[Ct,wt]=[[.75,.04,.03],[.9,.6,.05]],R=(e,t,n,r,i,a)=>{for(let o of[t,n,r])e.push(o[0],o[1],o[2],i[0],i[1],i[2],a[0],a[1],-1,a[2])},Tt=(e,t,n,r,a,o)=>{let s=e=>M(a,e,91),c=2+Math.floor(3*s(0)),l=.8+.4*s(1),u=Ct.map((e,t)=>e*l*(t?1+.5*s(2):1));if(o&&s(5)<.5){let[e,i,a]=[.11+.02*c,n+1.6,[0,1,0]],s=u.map(e=>.7*e);R(o,[t-e,i,r],[t+e,i,r],[t,i+.2,r],a,s),R(o,[t,i,r-e],[t,i,r+e],[t,i+.2,r],a,s)}for(let a=0;a<c;a++){let o=i*(a/c+.3*s(3+a)),l=[t+.5*s(10+a)*Math.cos(o),n+1.55+.35*s(20+a),r+.5*s(10+a)*Math.sin(o)],d=.16+.1*s(30+a),[f,p]=[.4*(s(40+a)-.5),.4*(s(50+a)-.5)],m=(e,t)=>l[1]+f*e+p*t,h=Math.hypot(f,1,p),g=[-f/h,1/h,-p/h];for(let t=0;t<5;t++){let[n,r]=[i*t/5+o,i*(t+.5)/5+o],a=[l[0]+d*Math.cos(r),0,l[2]+d*Math.sin(r)];a[1]=m(a[0]-l[0],a[2]-l[2])+.02;let s=e=>{let t=[l[0]+.55*d*Math.cos(e),0,l[2]+.55*d*Math.sin(e)];return t[1]=m(t[0]-l[0],t[2]-l[2]),t};R(e,l,s(n),a,g,u),R(e,l,a,s(n+i/5),g,u)}let _=.3*d;R(e,[l[0]+_,l[1]+.015,l[2]],[l[0]-_/2,l[1]+.015,l[2]+_*.87],[l[0]-_/2,l[1]+.015,l[2]-_*.87],g,wt)}},[z,Et,B]=[n.trees+5,70,14],[V,Dt]=[z-B-80,i/4*B],Ot=2*(V+Dt)+250+2*(Et-B),[H,kt]=[[.2,.13,.06],[.05,.045,.04]],At=e=>{for(let t=0;t<e.length;t+=10){let n=oe(e[t],e[t+2],1.3);if(n>0){let[r,i,a]=[Math.min(2*n,1),1-Math.max(2*n-1.2,0),4*e[t+7]];for(let n=0;n<3;n++){let o=t+(n<2?6+n:9);e[o]=(e[o]+(H[n]*a-e[o])*r)*i}}}},jt=e=>{if(e>Ot/2){let[t,n,r,i]=jt(Ot-e);return[t,250-n,r,-i]}let[t,n]=[(e-V)/B,B-Et];return e<V?[80+e,-Et,0,-1]:e<V+Dt?[z-B+B*Math.sin(t),n-B*Math.cos(t),Math.sin(t),-Math.cos(t)]:[z,n+e-V-Dt,1,0]},Mt=(t,n)=>{let[r,i,a,o]=jt(t),s=n+e*a*_e(i);return[r+a*s,i+o*s,xe(r)]},Nt=[[1,0,0],[0,0,1],[0,1,0]],Pt=[0,.4,.8,1.2,1.7,2.3,3,3.7,4.5,5.5,6.5,7.7,9,10.2,11.5,12.8,14.2,15.6,17,18.5,20,21.6,23.2,25,27,29,31.5,34,37,40,44,49,57,65,76,88,104,120],Ft=-h-.2,It=1.6,Lt=.5,Rt=[.55,.85,.25],zt=[.2,.08],Bt=.12,Vt=[.3,.7,1.3,2.2,3.5],Ht=[.3,.5],Ut=[.4,.33,.24],Wt=[.3,.2,.08],Gt=[[.16,.34,.07],[.1,.26,.06],[.22,.29,.08]],Kt=(e,t)=>Ce(S(e,t),ie),qt=[5,7,9].map(e=>Kt(A([[.9,0],[1.1,1]],e),[1,1,1])),Jt=[A([[0,-1],[1,0],[0,1]],4),A([[0,-1],[.85,-.45],[.9,.35],[0,1]],5)].map(e=>S(e,[1,1,1])),Yt=(e,t,n,r,i,a,o,[s,c,l])=>{let[u,d]=[Math.cos(n),Math.sin(n)],[f,p,m]=t;for(let t=0;t<o;t++){let n=(t+.5)/o,h=Math.max(r-2.1*n,-1.45),[g,_]=[Math.cos(h)*i/o,Math.sin(h)*i/o],[v,y,b]=[f+u*g,p+_,m+d*g],x=a*(.3+2.8*n*(1-n));for(let t of[-x,x]){let n=(f+v)/2+.4*u*g-d*t,r=(p+y)/2+.4*_-.45*x,i=(m+b)/2+.4*d*g+u*t,a=_*(i-m)-d*g*(r-p),o=d*g*(n-f)-u*g*(i-m),h=u*g*(r-p)-_*(n-f),S=(o<0?-1:1)/(Math.hypot(a,o,h)||1);[a,o,h]=[a*S,o*S+.6,h*S];let C=1/Math.hypot(a,o,h);e.push(f,p,m,a*C,o*C,h*C,s*.6,c*.6,k,l*.6),e.push(v,y,b,a*C,o*C,h*C,s*.6,c*.6,k,l*.6),e.push(n,r,i,a*C,o*C,h*C,s,c,k,l)}[f,p,m]=[v,y,b]}},Xt=(e,t,n,r,a,o,c,l,u,d=c,f=1)=>{let m=e=>M(o,e,77),h=(8+5*m(1)+(2-c))*f,g=[3,6,8][d],_=d?Array.from({length:g+1},(e,t)=>t/g):[0,.12,.7,1],v=e=>[t+l*e*e,n+h*e,r+u*e*e],y=(t,n)=>{for(let r=t;r<e.length;r+=10){let t=n(e.slice(r,r+3));for(let n of[6,7,9])e[r+n]*=t}},b=e=>.5+.5*j(Math.hypot(e[0]-x[0],e[1]-x[1],e[2]-x[2])/2.4),x=v(1),S=e.length;for(let t=0;t<g;t++){let n=_[t],r=a*(.62+.38*(1-n)*(1-n)),i=t%2?.8:1;p(e,qt[d],v(n),v(_[t+1]),[1,0,0],1,r,Ut.map(e=>e*i))}y(S,e=>{let t=(e[1]-n)/h;return(.5+.5*j(t/.1))*(1-.45*j((t-.7)/.3))});let C=e.length,w=[8,10,12][d];for(let t=0;t<w;t++)Yt(e,x,i*(t+.6*m(10+t))/w,[1.15,.55,-.05][t%3]+.3*m(30+t),(3.8+m(50+t)+(2-c)*.3)*(.3+.7*f),.75*(.8+(2-c)*.15)*(.6+.4*f),[4,6,10][d],Gt[t%3]);for(let t=0;d>1&&t<1+Math.floor(2*m(80));t++)Yt(e,x,i*m(81+t),-.9,3+m(83+t),.6,5,H.map(e=>e*2.2));for(let t=0;d>1&&t<5;t++){let n=i*(t/3+m(70));s(e,Jt[0],[x[0]+.24*Math.cos(n),x[1]-.3,x[2]+.24*Math.sin(n)],Nt,[0,0,0],.17,Wt)}y(C,b)},Zt=(e,t,n,r,a,o,s)=>{let c=e=>M(a,e,79),l=n+.1+.3*o,u=o?.9:.45;for(let n=0;n<s;n++){let a=i*(n+c(n))/s,d=(o?1.3:1.38)+.3*c(10+n),f=o?2.3*(1.1+.5*c(20+n)):2.5+1.1*c(20+n),[p,m,h,g]=[0,0,0,0];for(let e=0;e<6;e++){let t=Math.max(d-2.1*(e+.5)/6,-1.45);p+=Math.cos(t)*f/6,m+=Math.sin(t)*f/6,e===2&&([h,g]=[p,m])}let[_,v]=[Math.cos(a),Math.sin(a)],[y,b,x]=Gt[(n+o)%2],S=(t,n,r,i,a)=>{let o=1/Math.hypot(1-i,i);e.push(t,n,r,_*(1-i)*o,i*o,v*(1-i)*o,y*a,b*a,k,x*a)},C=(e,n)=>S(t+_*h-v*u*e,l+g,r+v*h+_*u*e,n,.85);S(t,l,r,.8,.4),C(1,.8),C(-1,.8),C(1,.6),C(-1,.6),S(t+_*p,l+m,r+v*p,.6,1)}},Qt=(e,t,n,r,a,o,s=o?7:12,c=o?8:7,l)=>{let u=e=>M(a,e,79),d=e.length;l&&Zt(l,t,n,r,a,o,o?3:Math.ceil(s/2)+1);for(let a=0;a<s;a++)Yt(e,[t,n+.1+.3*o,r],i*(a+u(a))/s,(o?1.3:1.38)+.3*u(10+a),o?2.3*(1.1+.5*u(20+a)):2.5+1.1*u(20+a),o?.45:.36,c,Gt[(a+o)%2]);for(let i=d;i<e.length;i+=10){let a=.45+.55*j(Math.hypot(e[i]-t,e[i+1]-n,e[i+2]-r)/(1.9+.2*o));for(let t of[6,7,9])e[i+t]*=a}},$t=(e,t,n,r,i,[a,o],s=1)=>{let c=(e,n)=>((e-t)*a+(n-r)*o)/(Math.hypot(e-t,n-r)||1),l=e=>M(i,e,83),[u,d,f]=[(.95+.3*l(0))*s,(.55+.25*l(1))*s,1.6*l(2)],p=[];for(let e=0;e<8;e++){let i=f+Math.PI/2*(e%4)+.5*(l(10+e)-.5),a=(e<4?u:.6*u)*(.8+.4*l(20+e));p.push([t+a*Math.cos(i),e<4?n-.15:n+d*(.8+.4*l(30+e)),r+a*Math.sin(i)])}let[m,h,g]=Gt[1],_=(n,i,a,o)=>{let[s,c,l]=[p[n],p[i],p[a]],[u,d,f]=[c[0]-s[0],c[1]-s[1],c[2]-s[2]],[_,v,y]=[l[0]-s[0],l[1]-s[1],l[2]-s[2]],[b,x,S]=[d*y-f*v,f*_-u*y,u*v-d*_],C=(b*(s[0]+c[0]+l[0]-3*t)+S*(s[2]+c[2]+l[2]-3*r)+x<0?-1:1)/(Math.hypot(b,x,S)||1);[b,x,S]=[b*C,x*C+.5,S*C];let w=1/Math.hypot(b,x,S);for(let t of[n,i,a]){let n=o*(t<4?.7:1);e.push(p[t][0],p[t][1],p[t][2],b*w,x*w,S*w,m*n,h*n,he,g*n)}};_(4,5,6,.7),_(4,6,7,.64);for(let e=0;e<4;e++){let t=(e+1)%4,n=.45+.13*l(40+e);c((p[e][0]+p[t][0])/2,(p[e][2]+p[t][2])/2)<-.35||(_(e,t,4+t,n),_(e,4+t,4+e,n*.94))}for(let n=0;n<12;n++){let i=4+(n+1)%4,a=n<8?p[n]:p[n-4].map((e,t)=>(e+p[i][t])/2);if(c(a[0],a[2])<-.1)continue;let o=Math.atan2(a[2]-r,a[0]-t)+.8*(l(50+n)-.5),[s,u]=[[.45,.75,1.1][n>>2]+.3*(l(62+n)-.5),.85+.45*l(74+n)],[d,f,_]=[Math.cos(o),Math.sin(o),.3+.1*l(86+n)],v=[a[0]+d*u*Math.cos(s),a[1]+u*Math.sin(s),a[2]+f*u*Math.cos(s)],y=1/Math.hypot(.5,1),b=.8+.3*l(98+n);for(let[t,n]of[[[a[0]+f*_,a[1],a[2]-d*_],.55],[[a[0]-f*_,a[1],a[2]+d*_],.55],[v,1]]){let r=n*b;e.push(t[0],t[1],t[2],d*.5*y,y,f*.5*y,m*r,h*r,k,g*r)}}},en=.28,U=(e,t,n)=>(e*2+ +t)*4+n,tn=Array.from({length:24},(e,t)=>{let n=t%4;return U(2-Math.floor(t/4)%3,t>=12,n)}),nn=e=>7e3+13*e,rn=(e,t)=>8+5*M(e,1,77)+(2-t),an=()=>{let[e,t,n,r]=[[],[],[],[]];return{add:(a,o,s,c,l,u,d,f,p=1)=>{let m=Math.abs(Math.floor(l))%4,h=rn(nn(m),u),g=rn(l,u)*p,_=oe(a+d,s+f,1.3);e.push(a,o,s,i*M(l,90,77),g/h,d,f,.3+.7*p,c/en,_,i*M(l,91,77),h,1,0,0,0),t.push(a+.5*d,o+.5*g,s+.5*f,.5*g+5*(.3+.7*p)),n.push(U(u,!1,m)),r.push(U(u,!0,m))},done:()=>{let i=[],a=[];for(let e=0;e<3;e++)for(let t of[!1,!0])for(let n=0;n<4;n++){let r=i.length/10;Xt(i,0,0,0,en,nn(n),e,0,0,t?0:Math.max(e,1)),a[U(e,t,n)*2]=r,a[U(e,t,n)*2+1]=i.length/10-r}return{mesh:i,ranges:a,inst:e,sphere:t,near:n,far:r,order:tn}}}},W=(e,t,[i,a,o,s,c,l=0],u)=>{let{reach:d}=w(c,o,s),f=t(i,a)+l,p=f+ce(s),m=e.length;xt(e,u,e=>{let t=d(e);return[i+e[0]*t,p+e[1]*t,a+e[2]*t]},f,f+s,c,.72+.14*M(c,5,41),l?void 0:t);for(let t=m;t<e.length;t+=10){let i=n.water+.4+1.2*r(.4*e[t],.4*e[t+2],9);e[t+9]*=.4+.6*j((e[t+1]-i)/1.5)}on(e,m)},on=(e,t)=>{for(let n=t;n<e.length;n+=30){let[t,r,i]=[n,n+10,n+20],[a,o,s]=[e[r]-e[t],e[r+1]-e[t+1],e[r+2]-e[t+2]],[c,l,u]=[e[i]-e[t],e[i+1]-e[t+1],e[i+2]-e[t+2]],[d,f,p]=[o*u-s*l,s*c-a*u,a*l-o*c],m=Math.hypot(d,f,p)||1;for(let n of[t,r,i]){let[t,r,i]=[.75*e[n+3]+.25*d/m,.75*e[n+4]+.25*f/m,.75*e[n+5]+.25*p/m],a=Math.hypot(t,r,i)||1;[e[n+3],e[n+4],e[n+5]]=[t/a,r/a,i/a]}}},sn=(e,t,r)=>{let i=[],a=(e,n)=>M(e,n,90+t),o=e=>100+e+50*t;Oe.forEach(e=>W(i,r,e,4));for(let t=0;t<7;t++)W(i,e,[34+8*t+5*a(t,1),266+26*a(t,2),2.5+2.5*a(t,3),1.8+2.4*a(t,4),o(t)],3);for(let t=0;t<6;t++){let[n,r]=[94+7*t+4*a(t,5),264+t%3*9+6*a(t,6)],[s,c]=[7+3*a(t,7),7+5*a(t,8)+2*t];W(i,e,[n,r,s,c,o(10+t)],4);let l=[n+1.5*a(t,9)-.75,r+1.5*a(t,10)-.75,.6*s,.55*c];W(i,e,[...l,o(20+t),.8*c],3),a(t,11)<.5&&W(i,e,[l[0]+.5,l[1]-.4,.35*s,.4*c,o(30+t),1.3*c],2)}for(let t=0;t<5;t++)W(i,e,[12-9*t+4*a(t,12),264+9*t+6*a(t,13),2.5+2*a(t,14),4+5*a(t,15),o(40+t)],3);for(let r=0;r<8;r++){let o=r/7;W(i,e,[n.sea-12-62*o+6*a(r,13),286-14*o*o+8*a(r,14),7-4.5*o,6-4*o,140+r+50*t],2)}return i},cn=(e,t,n,r,i,[a,o])=>{let s=Math.min(r,...n.map((e,n)=>(e-t[n])/3)),c=(e,r)=>[0,1,2].map(i=>{let a=e>>i&1,o=a?n[i]:t[i];return i===r?o:o+(a?-s:s)}),l=(e,t)=>ee([0,1,2].map(n=>t>>n&1?e>>n&1?1:-1:0)),u=(n,r)=>{r[1]<-.5||Ae(n,()=>r,s=>{let c=n[s],l=yt+(1-yt)*j((c[1]-t[1]-.5)/1.5);e.push(...c,...r,Ue-100*a,o,O.ROCK,i*l)})};for(let e=0;e<3;e++){let[t,n]=[1<<(e+1)%3,1<<(e+2)%3];for(let r of[0,1<<e])u([r,r|t,r|t|n,r|n].map(t=>c(t,e)),l(r,1<<e));let[r,i]=[(e+1)%3,(e+2)%3];for(let a of[0,t,n,t|n])u([c(a,r),c(a,i),c(a|1<<e,i),c(a|1<<e,r)],l(a,t|n))}for(let e=0;e<8;e++){let t=[c(e,0),c(e,1),c(e,2)];u([t[0],t[1],t[2],t[2]],l(e,7))}},ln=e=>{let[t,n,r]=e??[.64,.59,.48],i=(t+n+r)/3;return{warm:Math.min(Math.max((t-r)/.3,0),.99),dark:.75+.4*Math.min(i/.6,1)}},un=e=>{let t=[],{warm:n,dark:r}=ln(e?.sand?.[0]),i=e=>e.map(e=>e.toFixed(4)).join(),a=new Set((e?.terraces??[]).map(i));return(e?.ruins??[]).forEach((e,o)=>{let[s,c,l,u,d,f]=e;if(!a.has(i(e))){let e=r*(nt[0]+(nt[1]-nt[0])*M(o,3,47));cn(t,[s,c,l],[u,d,f],at,e,[n,M(o,4,47)]);return}let p=r*_t.shade*(.95+.1*M(o,3,48)),{rim:m,out:h,bevel:g,moss:_}=_t;cn(t,[s,c,l],[u,d-m,f],at,p,[n,0]),cn(t,[s-h,d-m,l-h],[u+h,d,f+h],g,p*1.12,[n,_*(.8+.4*M(o,4,48))])}),t},dn=`bool tk=abs(c.z-(${ie}))<.0008;float hv=Pc.w,H=hv*Pb.x;vec3 q=p;
if(tk){q.xz*=Pc.x;q.y*=Pb.x;}else{q.y-=hv;q*=Pb.w;q.y+=H;}
float cs=cos(Pa.w),sn=sin(Pa.w);q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z);
float t=tk?clamp(q.y/H,0.,1.):1.,ph=Pc.z;
q.xz+=(Pb.yz+vec2(sin(T*.8+ph),sin(T*.63+ph*1.3))*.012*H)*t*t;
if(!tk){float e=length(p-vec3(0,hv,0));q.y+=.05*e*sin(T*2.3+ph+e);}
P=Pa.xyz+q;N=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);Rp=P;Wa=0.;C=c;
float b=Pc.y;if(b>0.){float k=min(2.*b,1.),f=1.-max(2.*b-1.2,0.),g=4.*c.y;C.xyw=(c.xyw+(vec3(${H.join(`,`)})*g-c.xyw)*k)*f;}
Lb=vec3(-1);Lp=p+vec3(0,2.*ph,0);`,fn=`if(Lb.x>=0.&&abs(C.z-(${k}))<.0003&&dot(P-E,P-E)<144.){float t=Lb.z,s=Lb.x+Lb.y,x=s>1e-4?(Lb.y-Lb.x)/s*(1.-t):0.,y=t-.38;if(x*x*4.+y*y*2.6>1.)discard;}`,pn=`
#ifdef FADE
if(abs(L-(${ie}))<.0008){float kr=1.-smoothstep(.3,1.,pw*14.);if(kr>0.){float kn=1.-smoothstep(.3,1.,pw*38.),kf=1.-smoothstep(.3,1.,pw*55.),a=kn>0.?vn(vec2((Lp.x+Lp.z)*18.,Lp.y*.6)):.5,b=kf>0.?.5+.5*sin((Lp.x*.8-Lp.z)*110.+a*6.):.5,r=.5+.5*sin(Lp.y*28.+3.*kn*(a-.5)),fb=.6*a+.4*b;c*=mix(1.,.7+.6*fb,kn)*(1.-.3*kr*smoothstep(.5,.95,r));h+=kn*.015*fb-kr*.02*r;}}
#endif
`,mn=`
#ifdef FADE
if(Lb.x>=0.&&abs(L-(${k}))<.0003){float kv=(1.-smoothstep(.3,.9,pw*25.))*(1.-smoothstep(8.,12.,length(P-E)));if(kv>0.){float t=Lb.z,x=abs(Lb.y-Lb.x),v=abs(fract(t*9.-x*7.)*2.-1.),y=t-.38,r=x*x*4.+y*y*2.6;c*=mix(1.,(.8+.16*v+.12*smoothstep(.85,1.,v))*(1.-.3*r*r),kv);c=mix(c,c*1.35+vec3(.02,.02,.008),kv*(1.-smoothstep(.006,.026,x)));}}
#endif
`,hn=`#version 300 es
#define FADE
#define BEACH
${l}${ue}${m}${E}${ke}
${se}#ifdef VISION
${be}#endif
${ae}void main(){
${Ee}if(dz())discard;
float L=C.z,s=0.,g=0.,kb=0.,h=0.,pw=max(length(dFdx(P)),length(dFdy(P)));vec3 c=C.xyw,n=normalize(N),m=n,w=n,y=vec3(1),sw=y,V=normalize(E-P);
//FOREST
${ge}
${_}
${Se}
${x}
c=c*e(l)+e(sp*R.x);
${f}${v},ht=0.;float xr=0.;vec3 fc=F.rgb;
${pe}o=vec4(${t},1);
${ye}}`,G={x:700,z:125,top:400,rim:75},K=[0,20,38,52,62,70,75,81,90,102,117,134,154,176,200,226,255,286,320,356,394,434,476,520,566,614,664,716,770],gn=2.25,q={x:G.x-170,z:G.z-300,top:220,foot:300},_n=(e,t,n)=>{let i=(i,a)=>1-Math.abs(2*r(e*i+n/500,t*i+n/700,a)-1);return Math.min((.65*i(11,31)+.35*i(27,32))**1.5*1.25,1)},vn=(e,t)=>r(Math.cos(e)*1.6+5,Math.sin(e)*1.6+5,t),yn=e=>Math.exp(-((Math.atan2(Math.sin(e-gn),Math.cos(e-gn))/.38)**2)),bn=Math.atan2(q.z-G.z,q.x-G.x),xn=e=>{let t=560+240*vn(e,41)+160*Math.max(Math.cos(e-bn),0)**2,n=Math.cos(e);return n<0?Math.min(t,(G.x-192)/-n):t},Sn=(e,t)=>{let{top:n,rim:i}=G,[a,o]=[Math.cos(t),Math.sin(t)],s=yn(t),c=n+70*(vn(t,42)-.5)-95*s,l=xn(t),u=1.5+.9*vn(t,43),d=n-85,f;if(e<=i)f=d+(Math.max(c,d+4)-d)*j((e-30)/(i-30));else{let t=Math.max((l-e)/(l-i),0),n=95*s*(1-j((e-i)/260));f=((c+n)*t**u-n*t)*(1+.16*(_n(a,o,e)-.5)*j((e-i)/40)*(1-.6*j((e-420)/200)))+14*(r((G.x+a*e)/90,(G.z+o*e)/90,33)-.5)*j(1-t)*j(6*t)}let[p,m]=[G.x+a*e,G.z+o*e],h=Math.hypot(p-q.x,m-q.z)/q.foot,g=q.top*Math.max(1-h,0)**1.6*(.9+.2*r(p/60,m/60,44))-25*Math.exp(-((h/.12)**2)),_=Math.max(Math.min(30,f,g),.001),v=Math.max(_-Math.abs(f-g),0)/_;return Math.max(f,g)+v*v*_/4},Cn=(e,t,n,i)=>{let a=n/G.top,o=r(e/40,t/40,34),s=a+.12*(o-.5),c=[.025,.07,.03],l=[.09,.1,.05],u=[.075,.065,.06],d=[.06,.035,.03],f=we(c,l,j((s-.28)/.14));f=we(f,u,j((s-.42-.12*i)/.1)),f=we(f,d,j((s-.9)/.08));let p=.45+.9*i+.2*(o-.5);return f.map(e=>e*p)},wn=()=>{let e=K.length,t=new Float64Array(e*96*4);for(let n=0;n<e;n++)for(let r=0;r<96;r++){let a=r/96*i,[o,s]=[G.rim,K[e-1]],c=K[n]<=o?K[n]:o+(xn(a)-o)*(K[n]-o)/(s-o),l=(n*96+r)*4;t[l]=G.x+Math.cos(a)*c,t[l+1]=Sn(c,a),t[l+2]=G.z+Math.sin(a)*c,t[l+3]=_n(Math.cos(a),Math.sin(a),c)}let n=(e,t)=>(e*96+(t+96)%96)*4,r=(r,i)=>{let[a,o]=[n(r,i-1),n(r,i+1)],[s,c]=[n(Math.max(r-1,0),i),n(Math.min(r+1,e-1),i)],l=[t[o]-t[a],t[o+1]-t[a+1],t[o+2]-t[a+2]],u=[t[c]-t[s],t[c+1]-t[s+1],t[c+2]-t[s+2]],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]];d[1]<0&&(d=d.map(e=>-e));let f=Math.hypot(d[0],d[1],d[2])||1;return r?d.map(e=>e/f):[0,1,0]},a=(e,i,a)=>{let o=n(i,a),[s,c,l]=[t[o],t[o+1],t[o+2]],u=Cn(s,l,c,t[o+3]);e.push(s,c,l,...r(i,a),u[0],u[1],-1,u[2])},o=[];for(let t=0;t<e-1;t++)for(let e=0;e<96;e++)a(o,t,e),a(o,t+1,e),a(o,t+1,e+1),a(o,t,e),a(o,t+1,e+1),a(o,t,e+1);return o},Tn=e=>{let[t,i,a,o]=[28,n.sea-840,125,560],s=e=>{let n=e/t;return 70*(4*n*(1-n))**.7*(.45+.75*r(n*5,3,9))},c=(e,r)=>[i-60*r,r?s(e):n.water-1,a+(e/t-.5)*o,.6,.8,0,Be[0],Be[1],-1,Be[2]];for(let n=0;n<t;n++)e.push(...c(n,0),...c(n+1,0),...c(n+1,1),...c(n,0),...c(n+1,1),...c(n,1))},En=S(A([[0,-1],[1,0],[0,1]],4),[1,1,1]),Dn=(e,t)=>{let[r,i]=[n.shore+4,T.sections[2][1]];for(let n=0;n<Je;n++){let a=e=>M(n,e,31),[o,c]=[r+(i-r)*a(1),3+(ot-3)*a(2)*a(2)];if(c<T.r+1.5&&T.sections.some(([e,t])=>o>e&&o<t))continue;let[l,u,d]=[125+(a(3)<.5?c:-c),.12+.3*a(4)*a(4),.03+.04*a(5)];s(e,En,[o,t(o,l)+.2*u,l],y(7*a(5),0),[0,0,0],[u*(.6+a(6)),.7*u,u],[d,d,d])}},On=(e,t,[n,r,i,a],[o,s,c,l])=>{let u=o>=i||c<=n||s>=a||l<=r?[[n,r,i,a]]:[[n,r,o,a],[c,r,i,a],[Math.max(o,n),r,Math.min(c,i),s],[Math.max(o,n),l,Math.min(c,i),a]];for(let[n,r,i,a]of u)if(i>n&&a>r){let o=(e,n)=>[e,t[1],n,...t.slice(3)],[s,c,l,u]=[o(n,r),o(i,r),o(i,a),o(n,a)];e.push(...s,...l,...c,...s,...u,...l)}},kn=new WeakMap,An=e=>{let t=kn.get(e);if(t)return t;let i=e.relief&&me(e.relief),[a,o,s,c,l]=i?[i.x0,i.z0,i.cell,i.nx,i.nz]:[n.sea,0,10,(n.east-n.sea)/10+1,26],[u,d]=e.cove?.sand??[Ve,qe],f=et.length,p=(e,t)=>[...et.map(t=>e-t).reverse(),...Array.from({length:t},(t,n)=>e+n*s),...et.map(n=>e+(t-1)*s+n)],[m,h]=[p(a,c),p(o,l)],[_,v]=[m.length,h.length],y=new Float64Array(_*v);for(let e=0;e<v;e++)for(let t=0;t<_;t++){let[r,o]=[b(t-f,0,c-1),b(e-f,0,l-1)],u=i?i.h[r+o*c]:n.water+(a+r*s-n.shore)*.1;y[t+e*_]=Math.max(u-st*Math.max(a-m[t],0),dt)}let x=(e,t)=>y[b(e,0,_-1)+b(t,0,v-1)*_],S=[],C=[];for(let t=0;t<v;t++)for(let a=0;a<_;a++){let[o,s,c]=[m[a],h[t],x(a,t)],[l,f]=[Math.max(a-1,0),Math.min(a+1,_-1)],[p,g]=[Math.max(t-1,0),Math.min(t+1,v-1)],y=i?ee([(x(l,t)-x(f,t))/(m[f]-m[l]),1,(x(a,p)-x(a,g))/(h[g]-h[p])]):[0,1,0],w=.92+.16*r(o/11,s/11,5),T=b((o-(e.cove?.litter??n.trees+2))/14,0,1),E=u.map((e,t)=>(e+(d[t]-e)*T)*w),D=e.cove?.turf,te=D&&i?D.at(o,s):0;S.push([o,i?c:n.water-.02,s,...y,E[0],E[1],F+ft*te,E[2]]),C.push([o,n.water+I,s,0,1,0,n.water+I-c,0,-5,0])}let w=[[],[]],T=i?.hole??[0,0,0,0],E=e.station?.hatch;for(let e=0;e<v-1;e++)for(let t=0;t<_-1;t++){let[r,i,a,o]=[t+e*_,t+1+e*_,t+1+(e+1)*_,t+(e+1)*_];m[t]>=T[0]&&m[t+1]<=T[2]&&h[e]>=T[1]&&h[e+1]<=T[3]?E&&On(w[0],S[r],[m[t],h[e],m[t+1],h[e+1]],E):w[0].push(...S[r],...S[a],...S[i],...S[r],...S[o],...S[a]),Math.min(y[r],y[i],y[a],y[o])<n.water+.05&&w[1].push(...C[r],...C[a],...C[i],...C[r],...C[o],...C[a])}if(Tn(w[0]),i&&!e.cove){let e={relief:i};Dn(w[0],(t,n)=>g(e,t,n))}return kn.set(e,w),w},jn=e=>An(e)[0],Mn=e=>An(e)[1],J=e=>{let t=String(+e.toPrecision(7));return/[.e]/.test(t)?t:`${t}.`},Nn=Array.from({length:7},(e,t)=>{let[n,r]=[.6*Math.exp(.66*t),(t-2)*.8];return{k:n,dx:Math.cos(r),dz:Math.sin(r),speed:Math.sqrt(n)*1.3,phase:r*5}}),Pn=({k:e,dx:t,dz:n,speed:r,phase:i},a)=>`gd+=vec2(${J(t)},${J(n)})*cos(dot(vec2(${J(e*t)},${J(e*n)}),w)-T*${J(r)}${i<0?``:`+`}${J(i)})*(1.-smoothstep(.15,.6,${J(e)}*pf))*${a};`,Fn=(e,t,n)=>`vec2 w=${e}+1.5*vn(${e}*.09+T*.04),gd=vec2(0);
${Nn.slice(0,5).map(e=>Pn(e,`.055`)).join(``)}
${t===null?``:`if(${t}<18.){float m=.04-.04*smoothstep(6.,18.,${t});${Nn.slice(5).map(e=>Pn(e,`m`)).join(``)}}
`}gd*=.35+.65*smoothstep(0.,.6,${n});`,In=`${I}+${I}*sin(T*.55+q.y*.13+4.*vn(q*.05))`,Ln=`if(d.y>0.){vec2 q=d.xz/(d.y+.1)*2.+T*.003;float f=vn(q)+.5*vn(q*2.3+5.)+.25*vn(q*5.1);
f=smoothstep(1.05,1.4,f)*smoothstep(0.,.05,d.y)*(1.-smoothstep(.12,.4,d.y));
s=mix(s,vec3(1.22,1.2,1.17)*(.8+.3*max(dot(d,O),0.)),f*.9);}`,Rn=e=>`{vec2 q=P.xz;float d=C.x-(${In});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${e},fo;vec3 V=(E-P)/ds;
${Fn(`q`,`ds`,`d`)}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${te}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${o}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
float sv=mix(texture(D,vec4(sq.xy,0,sq.z-.0004)),1.,smoothstep(.8,1.,max(max(abs(sq.x-.5),abs(sq.y-.5)),abs(sq.z-.5))*2.));
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`,[zn,Bn]=ze.FADE,Vn=`if(y<.42){wl=${I}-(${In});dp=wl-y;
if(dp>0.&&dp<${J(Bn)}&&pw<.1){float pf=pw,rh=min(dp,${J(ze.HOLD)})*(1.-smoothstep(${J(zn)},${J(Bn)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${Fn(`sq`,null,`dp`)}
q-=gd*${J(ze.BEND)}*rh;}}`,Y=[(T.sections[1][0]+T.sections[1][1])/2,T.sections[2][1]-2],Hn=`{vec2 q=P.xz;float y=P.y-WATERLINE,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
${Vn}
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
lc=.22*(pow(max(1.-abs(gn(mat2(.8,.6,-.6,.8)*p*1.1+T*.14)),0.),k)+pow(max(1.-abs(gn(mat2(.4,-.92,.92,.4)*p*1.7-T*.17)),0.),k))*(1.-smoothstep(.04,.1,pw))*smoothstep(0.,.3,dp)*(1.-smoothstep(1.5,6.,dp));}
bw*=(.35+.65*smoothstep(wl+.12,wl,y))*(1.-smoothstep(0.,.1,dp));}
#ifndef NOCHAR
float cz=abs(q.y-125.);if(cz<40.){
float ht=max(max(1.-abs(q.x-${Y[0]}.)/26.,1.-abs(q.x-${Y[1]}.)/14.),0.),
wd=cz/(1.+1.2*smoothstep(${Y[1]-14}.,${Y[1]+6}.,q.x))+6.*vn(vec2(q.x*.06,q.y*.15))+30.
-30.*smoothstep(8.,20.,q.x)*(1.-smoothstep(${Y[1]+8}.,${Y[1]+26}.,q.x))-3.*ht;
if(wd<29.)c*=mix(vec3(1),vec3(.13,.09,.07),(1.-smoothstep(18.,29.,wd))*(.7+.3*vn(q*.7)));
if(wd<19.){vec2 u=q*2.5+2.*vn(q*.3),ic=floor(u),fc=fract(u);float d1=9.,d2=9.,id=0.;
for(int j=0;j<9;j++){vec2 g=vec2(j%3,j/3)-1.,o=ic+g,pt=g+vec2(h3(vec3(o,1)),h3(vec3(o,2)))-fc;float d=dot(pt,pt);
if(d<d1){d2=d1;d1=d;id=h3(vec3(o,3));}else if(d<d2)d2=d;}
float fk=1.-smoothstep(.3,1.,pw*8.),e=sqrt(d2)-sqrt(d1),fe=fk*min(19.-wd,1.),ck=mix(1.,smoothstep(0.,.1,e),fe),cb=mix(1.,smoothstep(0.,.25,e),fe),a=step(wd+1.5*id,18.),gl=a*smoothstep(.8,.86,vn(q*.3));
h=cb*mix(h,.02+f2*.012*vn(q*5.),a)*(1.-gl);c*=.4+.6*ck;
c=mix(c,vec3(1,.94,.88)*(.03+.05*id+.2*ck*vn(q*2.5)*vn(q*9.))*ck*(1.-.7*gl)+vec3(2.,.4,.05)*(1.-ck)*fk*ht*step(.75,id)*smoothstep(9.,4.,cz),a);
bw=mix(bw,gl,a);}}
#endif
}`,Un=`c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${vt};`,Wn=e=>`{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${d}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${e})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${ne}c=mix(c,F.rgb,${e});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`,Gn=`#ifdef TURF
if(bs&&L>${J(F+ft*.02)}){vec2 tq=P.xz;float tg=clamp((L-(${J(F)}))/${J(ft)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`,Kn=`1.-exp(-F.a*ds*(1.+${a}*exp(${u}*(U-E.y))))`,qn=`#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${n.water}.
#define LITTER_X ${n.trees+4}.
#endif
float vn(vec2 p);
float gn(vec2 p);
#endif
`,Jn=`#ifdef BEACH
${Ln}
#endif
`,Yn=`#ifdef BEACH
// Gradient noise, about -0.7 to 0.7: unlike vn its slope is not zero at the lattice's nodes, so a
// bump made of it lights no regular grid of glints under a sharp highlight (the wet sand's). The
// quintic fade keeps the slope smooth across the cells' edges, which a bump would show as squares.
vec2 gg(vec2 i){float a=6.2832*vh(i);return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gg(i),f),dot(gg(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(gg(i+vec2(0,1)),f-vec2(0,1)),dot(gg(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
#endif
`,Xn=`#ifdef BEACH
if(L<-6.5)${ve(Kn)}
if(L<-5.5)${Wn(Kn)}
if(L<-4.5)${Rn(Kn)}
#endif
`,Zn=`#ifdef BEACH
//ROCK
#endif
`,Qn=`#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${F}))<.005;if(bs)${Hn}
${Gn}if(abs(L-(${Te}))<.001)${De}
//FOREST
if(abs(L-${O.GRATE}.)<.5)h*=4.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${n.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${de}))<.005)${re}
#endif
`,$n=`#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${O.STEEL}.)<.5||abs(L-${O.METAL}.)<.5)R=vec2(${D});
if(abs(L-${O.GRATE}.)<.5)R=vec2(${C});
if(dm>0.)R=vec2(${c});
#endif
`,er=`#ifdef BEACH
${Un}
${fe}
c+=(step(abs(L-${O.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${O.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${O.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
#endif
`,tr=e=>`vec3(${e.map(e=>J(e)).join(`,`)})`,nr=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${tr(e)}
#define SEA_DEEP ${tr(t)}
#define SEA_TAKE ${tr(n)}
`+(r?`#define TURF
#define TURF_RGB ${tr(r.rgb)}
`:``),rr=e=>e.open?.water===void 0?``:`#define WATERLINE ${J(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,ir={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+rr(e)+(e.cove?nr(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:qn,sky:Jn,noise:Yn,own:Xn,rock:Zn,surface:Qn,spec:$n,reflect:er}},X=64,ar=(e,t,n,[r,i,a],o,s,c)=>{let l={seams:N(128),marks:N(128),rust:N(128)};for(let t of e)P(l.seams,t,0,t,128,it,c+t);for(let e of t)P(l.seams,0,e,128,e,it,c+50+e);for(let e of n)for(let t of[-1,1]){let n=e+t*r*X;Ne(l.seams,n,0,n,128,i*X,a*X,c+3*e+t)}for(let e=0;e<o.scratches;e++){let t=8+48*M(e,0,c+20)+64*(e&1),n=128*M(e,1,c+20),r=Math.PI/2+.8*(M(e,2,c+20)-.5),i=12+18*M(e,3,c+20);P(l.marks,t,n,t+Math.cos(r)*i,n+Math.sin(r)*i,lt,c+30+e,L.scratch)}for(let t=0;t<o.chips;t++){let n=e[t%e.length]+(M(t,0,c+60)<.5?-1:1)*(2+1.5*M(t,1,c+60));Pe(l.marks,n,128*M(t,2,c+60),1.6+1.4*M(t,3,c+60),c+61+t,L.chip)}for(let n=0;n<o.rust;n++){let r=t.length==0,i=r?e[n%e.length]+2*Math.cos(s):6+116*M(n,0,c+70),a=r?8+112*M(n,1,c+70):t[n%t.length]+2,o=tt*X*(.6+.4*M(n,2,c+70));je(l.rust,i,a,r?s:Math.PI/2,o,ht*X,ct,c+71+n)}return l},or=e=>{let t={seams:N(128),marks:N(128),rust:N(128)};for(let n=0;n<8;n++){let r=n*16;P(t.seams,0,r+.7,128,r+.7,We,e+n);let i=(-128*M(n,0,8)%128+128)%128;for(let a of[i,i+64])P(t.seams,a+.5,r+1,a+.5,r+16,We,e+20+n+a,.8);for(let i=0;i<Qe;i++){let a=r+4+9*M(n,i,e+40),o=128*M(n,i+4,e+40),s=X*(.4+.7*M(n,i+8,e+40));P(t.marks,o,a,o+s,a+1.5*(M(n,i+12,e+40)-.5),bt,e+41+9*n+i,L.grain)}}for(let n=0;n<Ye;n++){let r=Math.floor(4*M(n,0,e+80))*2+(n&1),i=10+108*M(n,1,e+80),a=r*16+8+.5;Me(t.marks,i,a,2,L.knot),ut.forEach((r,o)=>{let s=2*Math.PI*M(n,2+o,e+80);Ie(t.marks,i,a,r*X,s,s+5,lt,e+85+3*n+o,L.knot)})}return t},sr=(e,t,{seams:n,marks:r,rust:i},a)=>{Le(e,t,i,L.rust,$e,Ge,He);for(let e=0;e<16384;e++)n.w[e]=Math.max(n.w[e]*a,r.w[e]);Le(e,t,n,1,Fe,gt,pt)},cr=()=>{let e=le().slice();sr(e,O.METAL,ar([0,64],[0,64],[0,64],Ze,Ke,0,901),L.plate);let t=[0,32,64,96].map(e=>e+.5);return sr(e,O.STEEL,ar(t,[],[t[0],t[2]],Re,Xe,rt,951),L.steel),sr(e,O.WOOD,or(981),1),e},lr=[.36,.37,.38],ur=.18,dr={rgb:[.62,.45,.04],tip:.3},fr={half:.11,sides:8,e:.45},pr={wide:1,front:-1,back:.45,mid:.5,skid:.18,stripes:5,node:.15,plate:.035,turn:.25},mr={long:1.3,gap:.06,chamfer:.05,wander:.16,profile:[[.28,-.25],[.28,.08],[.26,.13],[.21,.3],[.155,.93],[.135,.98],[.09,1]],cap:{half:.12,high:.035,lift:.01,sides:8,e:.4,inset:.12},steel:[.16,.17,.17]},hr={long:1,half:.27,sides:12,e:.3,bulge:.04,cloth:[.46,.42,.31],wander:.14,earth:[.24,.19,.12],steel:[.33,.34,.33],post:.03},gr={seawall:.4,casemate:.36,barrier:.46,tower:.4,wet:.9,panel:2.5,wallPanel:3},_r={n:16,e:.35},vr=[[-.62,-.6],[-.62,.5],[-.65,1.05],[-.73,1.55],[-.88,2],[-1.06,2.36],[-1.22,2.6],[-1.2,2.75],[-1.04,2.82],[.48,2.82],[.6,2.72],[.6,-.6]],yr=.8,br=[.52,.48,.38],xr={rgb:[.24,.27,.16],long:1.6,high:1,cols:8,rows:4},Sr=[.42,.43,.45],Cr=[.03,.03,.035],Z={keep:.6,wide:[2.4,3.2],tall:[.7,1.05],wobble:.22,sides:6,sink:.12,top:[.19,.4,.08],mid:[.13,.31,.06]},Q={blades:13,root:.14,rise:[1.38,.22],arch:.55,long:[.7,.45],wide:.04,steps:3,dry:.22,rgb:[.3,.38,.16],tip:[.55,.58,.3],straw:[.66,.6,.38],fan:4,fanWide:.16},wr={x:-5.45,top:-1.6,width:4.4,height:6.05,reach:.55,layer:.03,behind:.05,lamp:mt},Tr=(e,t,n,r,i,a,o)=>{let s=e=>M(i,e,191);if(s(0)>=Z.keep)return;let c=a*(Z.wide[0]+(Z.wide[1]-Z.wide[0])*s(1))/2,l=a*(Z.tall[0]+(Z.tall[1]-Z.tall[0])*s(2)),u=Z.sides,d=2*Math.PI*s(3),f=.85+.3*s(4),p=(e,a)=>{let s=d+2*Math.PI*(e%u)/u,p=1+Z.wobble*(M(i,e%u+8,193)-.5)*2,[m,h]=a===0?[c*p,-Z.sink]:a===1?[.8*c*p,.6*l]:[0,l],[g,_]=[Math.cos(s),Math.sin(s)],[v,y,b]=a===2?[0,1,0]:[g*(a?.75:.5),a?.66:.87,_*(a?.75:.5)],x=a===0?o:(a===1?Z.mid:Z.top).map(e=>e*f);return[t+m*g,n+h,r+m*_,v,y,b,x[0],x[1],he,x[2]]},m=(t,n,r)=>e.push(...t,...n,...r),h=p(0,2);for(let e=0;e<u;e++){let[t,n,r,i]=[p(e,0),p(e+1,0),p(e,1),p(e+1,1)];m(t,n,i),m(t,i,r),m(r,i,h)}},$=(e,t,n,r,i,a,o,s)=>{let c=1/Math.hypot(i,1.4,a);e.push(t,n,r,i*c,1.4*c,a*c,o[0]*s,o[1]*s,he,o[2]*s)},Er=(e,t,n,r,i,a)=>{let o=e=>M(a,e,175);for(let t=0;t<Q.blades;t++){let o=e=>M(a,t*8+e,177),s=2*Math.PI*(t+.8*o(0))/Q.blades,[c,l]=[Math.cos(s),Math.sin(s)],u=Q.root*Math.sqrt(o(1)),[d,f,p]=[n+u*c,r,i+u*l],m=Q.rise[0]+Q.rise[1]*(o(2)-.5)-.25*(u/Q.root),h=Q.long[0]+Q.long[1]*o(3),g=o(4)<Q.dry,_=.82+.3*o(5),v=s+Math.PI/2+.6*(o(6)-.5),[y,b]=[Math.cos(v),Math.sin(v)],x=e=>g?Q.straw:Q.rgb.map((t,n)=>t+(Q.tip[n]-t)*e*e);for(let t=0;t<Q.steps;t++){let[n,r]=[t/Q.steps,(t+1)/Q.steps],i=m-Q.arch*r*r,a=h/Q.steps,[o,s,u]=[d+c*Math.cos(i)*a,f+Math.sin(i)*a,p+l*Math.cos(i)*a],[g,v]=[Q.wide*(1-n)**.8,Q.wide*(1-r)**.8],[S,C]=[c*Math.sin(i),l*Math.sin(i)],[w,T]=[x(n),x(r)],[E,D]=[_*(.6+.4*n),_*(.6+.4*r)];$(e,d-y*g,f,p-b*g,S,C,w,E),$(e,d+y*g,f,p+b*g,S,C,w,E),$(e,o+y*v,s,u+b*v,S,C,T,D),t<Q.steps-1&&($(e,d-y*g,f,p-b*g,S,C,w,E),$(e,o+y*v,s,u+b*v,S,C,T,D),$(e,o-y*v,s,u-b*v,S,C,T,D)),[d,f,p]=[o,s,u]}}for(let e=0;e<Q.fan;e++){let a=Math.PI*(e+.6*o(e))/Q.fan,[s,c]=[Math.cos(a),Math.sin(a)],l=.25*(o(10+e)-.5),u=(Q.long[0]+.5*Q.long[1])*(.75+.3*o(20+e)),d=Q.fanWide,f=.85+.25*o(30+e);$(t,n-s*d,r,i-c*d,0,0,Q.rgb,.65*f),$(t,n+s*d,r,i+c*d,0,0,Q.rgb,.65*f),$(t,n+s*l*u-c*.15*u,r+u,i+c*l*u+s*.15*u,0,0,Q.tip,f)}};export{z as $,cn as A,Yt as B,jn as C,fn as D,pn as E,W as F,Ht as G,Vt as H,an as I,It as J,Pt as K,en as L,ln as M,sn as N,mn as O,on as P,H as Q,$t as R,Mn as S,hn as T,Ft as U,Ut as V,Bt as W,Lt as X,Rt as Y,kt as Z,yr as _,wr as a,St as at,ir as b,xr as c,vr as d,Ot as et,lr as f,Sr as g,br as h,fr as i,Tt as it,un as j,dn as k,hr as l,_r as m,Tr as n,At as nt,gr as o,ur as p,zt as q,mr as r,Mt as rt,Cr as s,Er as t,jt as tt,dr as u,pr as v,wn as w,Tn as x,cr as y,Qt as z};