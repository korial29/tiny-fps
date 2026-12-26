import{$m as e,Al as t,Dl as n,El as r,FS as i,Fh as a,Fl as o,Hx as s,Il as c,Kv as l,Ll as u,Ml as d,Nf as f,Nl as p,Pl as m,Qm as h,Rl as g,Sl as _,Tl as v,Um as y,Ux as b,Vh as x,Vx as S,Xx as C,_b as w,_l as T,aS as E,al as D,ax as ee,bl as te,cd as ne,cl as re,cm as ie,dl as ae,el as oe,fl as se,hl as ce,iS as O,kl as le,ll as ue,lm as de,ml as fe,nl as pe,od as me,ol as he,om as ge,pm as _e,qv as ve,rl as ye,rx as be,sd as xe,sl as Se,tl as Ce,tm as we,ul as Te,um as k,vb as Ee,vl as De,vx as Oe,wb as ke,xl as Ae,yb as je,yl as Me}from"./index-DtvI-V_P.js";import{a as Ne}from"./emit-BML2Ep4Q.js";import{a as A,d as Pe,i as Fe,l as Ie,n as Le,p as Re,s as j,t as ze,u as Be}from"./stroke-CMBnk-cf.js";import{$ as Ve,B as He,E as Ue,F as We,G as Ge,H as Ke,I as qe,J as Je,K as Ye,L as Xe,M as Ze,N as Qe,O as $e,Q as et,R as tt,S as nt,U as rt,V as it,W as at,Y as ot,Z as st,a as ct,c as lt,et as ut,g as dt,h as ft,i as pt,j as M,k as mt,m as ht,nt as gt,o as _t,p as vt,q as yt,r as N,s as bt,tt as xt,u as St,v as Ct,x as wt}from"./data-DTDSlywx.js";import{t as Tt}from"./stone-CUQQ4akf.js";var Et=`{vec3 gn=normalize(N);float gp=max(length(dFdx(P)),length(dFdy(P)));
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
if(C.x<${Ke/2}.){float rk=clamp((${Ke}.-C.x)*.01,0.,1.),up=step(.7,gn.y);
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
t.rgb=gc;t.a=.5+.25*(g2-.5)+.08*gu-.3*ck+.05*lc;}`,[Dt,Ot]=[[.75,.04,.03],[.9,.6,.05]],P=(e,t,n,r,i,a)=>{for(let o of[t,n,r])e.push(o[0],o[1],o[2],i[0],i[1],i[2],a[0],a[1],-1,a[2])},kt=(e,t,n,r,i,a)=>{let o=e=>s(i,e,91),c=2+Math.floor(3*o(0)),l=.8+.4*o(1),u=Dt.map((e,t)=>e*l*(t?1+.5*o(2):1));if(a&&o(5)<.5){let[e,i,o]=[.11+.02*c,n+1.6,[0,1,0]],s=u.map(e=>.7*e);P(a,[t-e,i,r],[t+e,i,r],[t,i+.2,r],o,s),P(a,[t,i,r-e],[t,i,r+e],[t,i+.2,r],o,s)}for(let i=0;i<c;i++){let a=y*(i/c+.3*o(3+i)),s=[t+.5*o(10+i)*Math.cos(a),n+1.55+.35*o(20+i),r+.5*o(10+i)*Math.sin(a)],l=.16+.1*o(30+i),[d,f]=[.4*(o(40+i)-.5),.4*(o(50+i)-.5)],p=(e,t)=>s[1]+d*e+f*t,m=Math.hypot(d,1,f),h=[-d/m,1/m,-f/m];for(let t=0;t<5;t++){let[n,r]=[y*t/5+a,y*(t+.5)/5+a],i=[s[0]+l*Math.cos(r),0,s[2]+l*Math.sin(r)];i[1]=p(i[0]-s[0],i[2]-s[2])+.02;let o=e=>{let t=[s[0]+.55*l*Math.cos(e),0,s[2]+.55*l*Math.sin(e)];return t[1]=p(t[0]-s[0],t[2]-s[2]),t};P(e,s,o(n),i,h,u),P(e,s,i,o(n+y/5),h,u)}let g=.3*l;P(e,[s[0]+g,s[1]+.015,s[2]],[s[0]-g/2,s[1]+.015,s[2]+g*.87],[s[0]-g/2,s[1]+.015,s[2]-g*.87],h,Ot)}},[F,At,I]=[O.trees+5,70,14],[L,jt]=[F-I-80,y/4*I],Mt=2*(L+jt)+250+2*(At-I),[R,Nt]=[[.2,.13,.06],[.05,.045,.04]],Pt=e=>{for(let t=0;t<e.length;t+=10){let n=Ee(e[t],e[t+2],1.3);if(n>0){let[r,i,a]=[Math.min(2*n,1),1-Math.max(2*n-1.2,0),4*e[t+7]];for(let n=0;n<3;n++){let o=t+(n<2?6+n:9);e[o]=(e[o]+(R[n]*a-e[o])*r)*i}}}},Ft=e=>{if(e>Mt/2){let[t,n,r,i]=Ft(Mt-e);return[t,250-n,r,-i]}let[t,n]=[(e-L)/I,I-At];return e<L?[80+e,-At,0,-1]:e<L+jt?[F-I+I*Math.sin(t),n-I*Math.cos(t),Math.sin(t),-Math.cos(t)]:[F,n+e-L-jt,1,0]},It=(e,t)=>{let[n,r,i,a]=Ft(e),o=t+w*i*ke(r);return[n+i*o,r+a*o,je(n)]},Lt=[[1,0,0],[0,0,1],[0,1,0]],Rt=[0,.4,.8,1.2,1.7,2.3,3,3.7,4.5,5.5,6.5,7.7,9,10.2,11.5,12.8,14.2,15.6,17,18.5,20,21.6,23.2,25,27,29,31.5,34,37,40,44,49,57,65,76,88,104,120],zt=-C-.2,Bt=1.6,Vt=.5,Ht=[.55,.85,.25],Ut=[.2,.08],Wt=.12,Gt=[.3,.7,1.3,2.2,3.5],Kt=[.3,.5],qt=[.4,.33,.24],Jt=[.3,.2,.08],z=[[.16,.34,.07],[.1,.26,.06],[.22,.29,.08]],Yt=(e,t)=>n(ge(e,t),_),Xt=[5,7,9].map(e=>Yt(k([[.9,0],[1.1,1]],e),[1,1,1])),Zt=[k([[0,-1],[1,0],[0,1]],4),k([[0,-1],[.85,-.45],[.9,.35],[0,1]],5)].map(e=>ge(e,[1,1,1])),B=(e,t,n,r,i,a,o,[s,c,l])=>{let[u,d]=[Math.cos(n),Math.sin(n)],[f,p,m]=t;for(let t=0;t<o;t++){let n=(t+.5)/o,h=Math.max(r-2.1*n,-1.45),[g,_]=[Math.cos(h)*i/o,Math.sin(h)*i/o],[y,b,x]=[f+u*g,p+_,m+d*g],S=a*(.3+2.8*n*(1-n));for(let t of[-S,S]){let n=(f+y)/2+.4*u*g-d*t,r=(p+b)/2+.4*_-.45*S,i=(m+x)/2+.4*d*g+u*t,a=_*(i-m)-d*g*(r-p),o=d*g*(n-f)-u*g*(i-m),h=u*g*(r-p)-_*(n-f),C=(o<0?-1:1)/(Math.hypot(a,o,h)||1);[a,o,h]=[a*C,o*C+.6,h*C];let w=1/Math.hypot(a,o,h);e.push(f,p,m,a*w,o*w,h*w,s*.6,c*.6,v,l*.6),e.push(y,b,x,a*w,o*w,h*w,s*.6,c*.6,v,l*.6),e.push(n,r,i,a*w,o*w,h*w,s,c,v,l)}[f,p,m]=[y,b,x]}},Qt=(e,t,n,r,i,a,o,c,l,u=o,d=1)=>{let f=e=>s(a,e,77),p=(8+5*f(1)+(2-o))*d,m=[3,6,8][u],h=u?Array.from({length:m+1},(e,t)=>t/m):[0,.12,.7,1],g=e=>[t+c*e*e,n+p*e,r+l*e*e],_=(t,n)=>{for(let r=t;r<e.length;r+=10){let t=n(e.slice(r,r+3));for(let n of[6,7,9])e[r+n]*=t}},v=e=>.5+.5*x(Math.hypot(e[0]-b[0],e[1]-b[1],e[2]-b[2])/2.4),b=g(1),S=e.length;for(let t=0;t<m;t++){let n=h[t],r=i*(.62+.38*(1-n)*(1-n)),a=t%2?.8:1;de(e,Xt[u],g(n),g(h[t+1]),[1,0,0],1,r,qt.map(e=>e*a))}_(S,e=>{let t=(e[1]-n)/p;return(.5+.5*x(t/.1))*(1-.45*x((t-.7)/.3))});let C=e.length,w=[8,10,12][u];for(let t=0;t<w;t++)B(e,b,y*(t+.6*f(10+t))/w,[1.15,.55,-.05][t%3]+.3*f(30+t),(3.8+f(50+t)+(2-o)*.3)*(.3+.7*d),.75*(.8+(2-o)*.15)*(.6+.4*d),[4,6,10][u],z[t%3]);for(let t=0;u>1&&t<1+Math.floor(2*f(80));t++)B(e,b,y*f(81+t),-.9,3+f(83+t),.6,5,R.map(e=>e*2.2));for(let t=0;u>1&&t<5;t++){let n=y*(t/3+f(70));ie(e,Zt[0],[b[0]+.24*Math.cos(n),b[1]-.3,b[2]+.24*Math.sin(n)],Lt,[0,0,0],.17,Jt)}_(C,v)},$t=(e,t,n,r,i,a,o)=>{let c=e=>s(i,e,79),l=n+.1+.3*a,u=a?.9:.45;for(let n=0;n<o;n++){let i=y*(n+c(n))/o,s=(a?1.3:1.38)+.3*c(10+n),d=a?2.3*(1.1+.5*c(20+n)):2.5+1.1*c(20+n),[f,p,m,h]=[0,0,0,0];for(let e=0;e<6;e++){let t=Math.max(s-2.1*(e+.5)/6,-1.45);f+=Math.cos(t)*d/6,p+=Math.sin(t)*d/6,e===2&&([m,h]=[f,p])}let[g,_]=[Math.cos(i),Math.sin(i)],[b,x,S]=z[(n+a)%2],C=(t,n,r,i,a)=>{let o=1/Math.hypot(1-i,i);e.push(t,n,r,g*(1-i)*o,i*o,_*(1-i)*o,b*a,x*a,v,S*a)},w=(e,n)=>C(t+g*m-_*u*e,l+h,r+_*m+g*u*e,n,.85);C(t,l,r,.8,.4),w(1,.8),w(-1,.8),w(1,.6),w(-1,.6),C(t+g*f,l+p,r+_*f,.6,1)}},en=(e,t,n,r,i,a,o=a?7:12,c=a?8:7,l)=>{let u=e=>s(i,e,79),d=e.length;l&&$t(l,t,n,r,i,a,a?3:Math.ceil(o/2)+1);for(let i=0;i<o;i++)B(e,[t,n+.1+.3*a,r],y*(i+u(i))/o,(a?1.3:1.38)+.3*u(10+i),a?2.3*(1.1+.5*u(20+i)):2.5+1.1*u(20+i),a?.45:.36,c,z[(i+a)%2]);for(let i=d;i<e.length;i+=10){let o=.45+.55*x(Math.hypot(e[i]-t,e[i+1]-n,e[i+2]-r)/(1.9+.2*a));for(let t of[6,7,9])e[i+t]*=o}},tn=(e,t,n,i,a,[o,c],l=1)=>{let u=(e,n)=>((e-t)*o+(n-i)*c)/(Math.hypot(e-t,n-i)||1),d=e=>s(a,e,83),[f,p,m]=[(.95+.3*d(0))*l,(.55+.25*d(1))*l,1.6*d(2)],h=[];for(let e=0;e<8;e++){let r=m+Math.PI/2*(e%4)+.5*(d(10+e)-.5),a=(e<4?f:.6*f)*(.8+.4*d(20+e));h.push([t+a*Math.cos(r),e<4?n-.15:n+p*(.8+.4*d(30+e)),i+a*Math.sin(r)])}let[g,_,y]=z[1],b=(n,a,o,s)=>{let[c,l,u]=[h[n],h[a],h[o]],[d,f,p]=[l[0]-c[0],l[1]-c[1],l[2]-c[2]],[m,v,b]=[u[0]-c[0],u[1]-c[1],u[2]-c[2]],[x,S,C]=[f*b-p*v,p*m-d*b,d*v-f*m],w=(x*(c[0]+l[0]+u[0]-3*t)+C*(c[2]+l[2]+u[2]-3*i)+S<0?-1:1)/(Math.hypot(x,S,C)||1);[x,S,C]=[x*w,S*w+.5,C*w];let T=1/Math.hypot(x,S,C);for(let t of[n,a,o]){let n=s*(t<4?.7:1);e.push(h[t][0],h[t][1],h[t][2],x*T,S*T,C*T,g*n,_*n,r,y*n)}};b(4,5,6,.7),b(4,6,7,.64);for(let e=0;e<4;e++){let t=(e+1)%4,n=.45+.13*d(40+e);u((h[e][0]+h[t][0])/2,(h[e][2]+h[t][2])/2)<-.35||(b(e,t,4+t,n),b(e,4+t,4+e,n*.94))}for(let n=0;n<12;n++){let r=4+(n+1)%4,a=n<8?h[n]:h[n-4].map((e,t)=>(e+h[r][t])/2);if(u(a[0],a[2])<-.1)continue;let o=Math.atan2(a[2]-i,a[0]-t)+.8*(d(50+n)-.5),[s,c]=[[.45,.75,1.1][n>>2]+.3*(d(62+n)-.5),.85+.45*d(74+n)],[l,f,p]=[Math.cos(o),Math.sin(o),.3+.1*d(86+n)],m=[a[0]+l*c*Math.cos(s),a[1]+c*Math.sin(s),a[2]+f*c*Math.cos(s)],b=1/Math.hypot(.5,1),x=.8+.3*d(98+n);for(let[t,n]of[[[a[0]+f*p,a[1],a[2]-l*p],.55],[[a[0]-f*p,a[1],a[2]+l*p],.55],[m,1]]){let r=n*x;e.push(t[0],t[1],t[2],l*.5*b,b,f*.5*b,g*r,_*r,v,y*r)}}},nn=.28,V=(e,t,n)=>(e*2+ +t)*4+n,rn=Array.from({length:24},(e,t)=>{let n=t%4;return V(2-Math.floor(t/4)%3,t>=12,n)}),an=e=>7e3+13*e,on=(e,t)=>8+5*s(e,1,77)+(2-t),sn=()=>{let[e,t,n,r]=[[],[],[],[]];return{add:(i,a,o,c,l,u,d,f,p=1)=>{let m=Math.abs(Math.floor(l))%4,h=on(an(m),u),g=on(l,u)*p,_=Ee(i+d,o+f,1.3);e.push(i,a,o,y*s(l,90,77),g/h,d,f,.3+.7*p,c/nn,_,y*s(l,91,77),h,1,0,0,0),t.push(i+.5*d,a+.5*g,o+.5*f,.5*g+5*(.3+.7*p)),n.push(V(u,!1,m)),r.push(V(u,!0,m))},done:()=>{let i=[],a=[];for(let e=0;e<3;e++)for(let t of[!1,!0])for(let n=0;n<4;n++){let r=i.length/10;Qt(i,0,0,0,nn,an(n),e,0,0,t?0:Math.max(e,1)),a[V(e,t,n)*2]=r,a[V(e,t,n)*2+1]=i.length/10-r}return{mesh:i,ranges:a,inst:e,sphere:t,near:n,far:r,order:rn}}}},H=(e,t,[n,r,i,a,o,c=0],l)=>{let{reach:u}=ee(o,i,a),d=t(n,r)+c,f=d+Oe(a),p=e.length;Tt(e,l,e=>{let t=u(e);return[n+e[0]*t,f+e[1]*t,r+e[2]*t]},d,d+a,o,.72+.14*s(o,5,41),c?void 0:t);for(let t=p;t<e.length;t+=10){let n=O.water+.4+1.2*S(.4*e[t],.4*e[t+2],9);e[t+9]*=.4+.6*x((e[t+1]-n)/1.5)}cn(e,p)},cn=(e,t)=>{for(let n=t;n<e.length;n+=30){let[t,r,i]=[n,n+10,n+20],[a,o,s]=[e[r]-e[t],e[r+1]-e[t+1],e[r+2]-e[t+2]],[c,l,u]=[e[i]-e[t],e[i+1]-e[t+1],e[i+2]-e[t+2]],[d,f,p]=[o*u-s*l,s*c-a*u,a*l-o*c],m=Math.hypot(d,f,p)||1;for(let n of[t,r,i]){let[t,r,i]=[.75*e[n+3]+.25*d/m,.75*e[n+4]+.25*f/m,.75*e[n+5]+.25*p/m],a=Math.hypot(t,r,i)||1;[e[n+3],e[n+4],e[n+5]]=[t/a,r/a,i/a]}}},ln=(e,t,n)=>{let r=[],i=(e,n)=>s(e,n,90+t),a=e=>100+e+50*t;be.forEach(e=>H(r,n,e,4));for(let t=0;t<7;t++)H(r,e,[34+8*t+5*i(t,1),266+26*i(t,2),2.5+2.5*i(t,3),1.8+2.4*i(t,4),a(t)],3);for(let t=0;t<6;t++){let[n,o]=[94+7*t+4*i(t,5),264+t%3*9+6*i(t,6)],[s,c]=[7+3*i(t,7),7+5*i(t,8)+2*t];H(r,e,[n,o,s,c,a(10+t)],4);let l=[n+1.5*i(t,9)-.75,o+1.5*i(t,10)-.75,.6*s,.55*c];H(r,e,[...l,a(20+t),.8*c],3),i(t,11)<.5&&H(r,e,[l[0]+.5,l[1]-.4,.35*s,.4*c,a(30+t),1.3*c],2)}for(let t=0;t<5;t++)H(r,e,[12-9*t+4*i(t,12),264+9*t+6*i(t,13),2.5+2*i(t,14),4+5*i(t,15),a(40+t)],3);for(let n=0;n<8;n++){let a=n/7;H(r,e,[O.sea-12-62*a+6*i(n,13),286-14*a*a+8*i(n,14),7-4.5*a,6-4*a,140+n+50*t],2)}return r},U=(e,t,n,r,a,[o,s])=>{let c=Math.min(r,...n.map((e,n)=>(e-t[n])/3)),l=(e,r)=>[0,1,2].map(i=>{let a=e>>i&1,o=a?n[i]:t[i];return i===r?o:o+(a?-c:c)}),u=(e,t)=>_e([0,1,2].map(n=>t>>n&1?e>>n&1?1:-1:0)),d=(n,r)=>{r[1]<-.5||Ne(n,()=>r,c=>{let l=n[c],u=Ct+(1-Ct)*x((l[1]-t[1]-.5)/1.5);e.push(...l,...r,Ke-100*o,s,i.ROCK,a*u)})};for(let e=0;e<3;e++){let[t,n]=[1<<(e+1)%3,1<<(e+2)%3];for(let r of[0,1<<e])d([r,r|t,r|t|n,r|n].map(t=>l(t,e)),u(r,1<<e));let[r,i]=[(e+1)%3,(e+2)%3];for(let a of[0,t,n,t|n])d([l(a,r),l(a,i),l(a|1<<e,i),l(a|1<<e,r)],u(a,t|n))}for(let e=0;e<8;e++){let t=[l(e,0),l(e,1),l(e,2)];d([t[0],t[1],t[2],t[2]],u(e,7))}},un=e=>{let[t,n,r]=e??[.64,.59,.48],i=(t+n+r)/3;return{warm:Math.min(Math.max((t-r)/.3,0),.99),dark:.75+.4*Math.min(i/.6,1)}},dn=e=>{let t=[],{warm:n,dark:r}=un(e?.sand?.[0]),i=e=>e.map(e=>e.toFixed(4)).join(),a=new Set((e?.terraces??[]).map(i));return(e?.ruins??[]).forEach((e,o)=>{let[c,l,u,d,f,p]=e;if(!a.has(i(e))){let e=r*(ot[0]+(ot[1]-ot[0])*s(o,3,47));U(t,[c,l,u],[d,f,p],lt,e,[n,s(o,4,47)]);return}let m=r*xt.shade*(.95+.1*s(o,3,48)),{rim:h,out:g,bevel:_,moss:v}=xt;U(t,[c,l,u],[d,f-h,p],lt,m,[n,0]),U(t,[c-g,f-h,u-g],[d+g,f,p+g],_,m*1.12,[n,v*(.8+.4*s(o,4,48))])}),t},fn=`bool tk=abs(c.z-(${_}))<.0008;float hv=Pc.w,H=hv*Pb.x;vec3 q=p;
if(tk){q.xz*=Pc.x;q.y*=Pb.x;}else{q.y-=hv;q*=Pb.w;q.y+=H;}
float cs=cos(Pa.w),sn=sin(Pa.w);q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z);
float t=tk?clamp(q.y/H,0.,1.):1.,ph=Pc.z;
q.xz+=(Pb.yz+vec2(sin(T*.8+ph),sin(T*.63+ph*1.3))*.012*H)*t*t;
if(!tk){float e=length(p-vec3(0,hv,0));q.y+=.05*e*sin(T*2.3+ph+e);}
P=Pa.xyz+q;N=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);Rp=P;Wa=0.;C=c;
float b=Pc.y;if(b>0.){float k=min(2.*b,1.),f=1.-max(2.*b-1.2,0.),g=4.*c.y;C.xyw=(c.xyw+(vec3(${R.join(`,`)})*g-c.xyw)*k)*f;}
Lb=vec3(-1);Lp=p+vec3(0,2.*ph,0);`,pn=`if(Lb.x>=0.&&abs(C.z-(${v}))<.0003&&dot(P-E,P-E)<144.){float t=Lb.z,s=Lb.x+Lb.y,x=s>1e-4?(Lb.y-Lb.x)/s*(1.-t):0.,y=t-.38;if(x*x*4.+y*y*2.6>1.)discard;}`,mn=`
#ifdef FADE
if(abs(L-(${_}))<.0008){float kr=1.-smoothstep(.3,1.,pw*14.);if(kr>0.){float kn=1.-smoothstep(.3,1.,pw*38.),kf=1.-smoothstep(.3,1.,pw*55.),a=kn>0.?vn(vec2((Lp.x+Lp.z)*18.,Lp.y*.6)):.5,b=kf>0.?.5+.5*sin((Lp.x*.8-Lp.z)*110.+a*6.):.5,r=.5+.5*sin(Lp.y*28.+3.*kn*(a-.5)),fb=.6*a+.4*b;c*=mix(1.,.7+.6*fb,kn)*(1.-.3*kr*smoothstep(.5,.95,r));h+=kn*.015*fb-kr*.02*r;}}
#endif
`,hn=`
#ifdef FADE
if(Lb.x>=0.&&abs(L-(${v}))<.0003){float kv=(1.-smoothstep(.3,.9,pw*25.))*(1.-smoothstep(8.,12.,length(P-E)));if(kv>0.){float t=Lb.z,x=abs(Lb.y-Lb.x),v=abs(fract(t*9.-x*7.)*2.-1.),y=t-.38,r=x*x*4.+y*y*2.6;c*=mix(1.,(.8+.16*v+.12*smoothstep(.85,1.,v))*(1.-.3*r*r),kv);c=mix(c,c*1.35+vec3(.02,.02,.008),kv*(1.-smoothstep(.006,.026,x)));}}
#endif
`,gn=`#version 300 es
#define FADE
#define BEACH
${D}${f}${oe}${Se}${pe}
${T}#ifdef VISION
${te}#endif
${u}void main(){
${g}if(dz())discard;
float L=C.z,s=0.,g=0.,kb=0.,h=0.,pw=max(length(dFdx(P)),length(dFdy(P)));vec3 c=C.xyw,n=normalize(N),m=n,w=n,y=vec3(1),sw=y,V=normalize(E-P);
//FOREST
${Me}
${ce}
${De}
${he}
c=c*e(l)+e(sp*R.x);
${ue}${Ce},ht=0.;float xr=0.;vec3 fc=F.rgb;
${Ae}o=vec4(${ye},1);
${Te}}`,W={x:700,z:125,top:400,rim:75},G=[0,20,38,52,62,70,75,81,90,102,117,134,154,176,200,226,255,286,320,356,394,434,476,520,566,614,664,716,770],_n=2.25,K={x:W.x-170,z:W.z-300,top:220,foot:300},vn=(e,t,n)=>{let r=(r,i)=>1-Math.abs(2*S(e*r+n/500,t*r+n/700,i)-1);return Math.min((.65*r(11,31)+.35*r(27,32))**1.5*1.25,1)},yn=(e,t)=>S(Math.cos(e)*1.6+5,Math.sin(e)*1.6+5,t),bn=e=>Math.exp(-((Math.atan2(Math.sin(e-_n),Math.cos(e-_n))/.38)**2)),xn=Math.atan2(K.z-W.z,K.x-W.x),Sn=e=>{let t=560+240*yn(e,41)+160*Math.max(Math.cos(e-xn),0)**2,n=Math.cos(e);return n<0?Math.min(t,(W.x-192)/-n):t},Cn=(e,t)=>{let{top:n,rim:r}=W,[i,a]=[Math.cos(t),Math.sin(t)],o=bn(t),s=n+70*(yn(t,42)-.5)-95*o,c=Sn(t),l=1.5+.9*yn(t,43),u=n-85,d;if(e<=r)d=u+(Math.max(s,u+4)-u)*x((e-30)/(r-30));else{let t=Math.max((c-e)/(c-r),0),n=95*o*(1-x((e-r)/260));d=((s+n)*t**l-n*t)*(1+.16*(vn(i,a,e)-.5)*x((e-r)/40)*(1-.6*x((e-420)/200)))+14*(S((W.x+i*e)/90,(W.z+a*e)/90,33)-.5)*x(1-t)*x(6*t)}let[f,p]=[W.x+i*e,W.z+a*e],m=Math.hypot(f-K.x,p-K.z)/K.foot,h=K.top*Math.max(1-m,0)**1.6*(.9+.2*S(f/60,p/60,44))-25*Math.exp(-((m/.12)**2)),g=Math.max(Math.min(30,d,h),.001),_=Math.max(g-Math.abs(d-h),0)/g;return Math.max(d,h)+_*_*g/4},wn=(e,t,n,r)=>{let i=n/W.top,o=S(e/40,t/40,34),s=i+.12*(o-.5),c=[.025,.07,.03],l=[.09,.1,.05],u=[.075,.065,.06],d=[.06,.035,.03],f=a(c,l,x((s-.28)/.14));f=a(f,u,x((s-.42-.12*r)/.1)),f=a(f,d,x((s-.9)/.08));let p=.45+.9*r+.2*(o-.5);return f.map(e=>e*p)},Tn=()=>{let e=G.length,t=new Float64Array(e*96*4);for(let n=0;n<e;n++)for(let r=0;r<96;r++){let i=r/96*y,[a,o]=[W.rim,G[e-1]],s=G[n]<=a?G[n]:a+(Sn(i)-a)*(G[n]-a)/(o-a),c=(n*96+r)*4;t[c]=W.x+Math.cos(i)*s,t[c+1]=Cn(s,i),t[c+2]=W.z+Math.sin(i)*s,t[c+3]=vn(Math.cos(i),Math.sin(i),s)}let n=(e,t)=>(e*96+(t+96)%96)*4,r=(r,i)=>{let[a,o]=[n(r,i-1),n(r,i+1)],[s,c]=[n(Math.max(r-1,0),i),n(Math.min(r+1,e-1),i)],l=[t[o]-t[a],t[o+1]-t[a+1],t[o+2]-t[a+2]],u=[t[c]-t[s],t[c+1]-t[s+1],t[c+2]-t[s+2]],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]];d[1]<0&&(d=d.map(e=>-e));let f=Math.hypot(d[0],d[1],d[2])||1;return r?d.map(e=>e/f):[0,1,0]},i=(e,i,a)=>{let o=n(i,a),[s,c,l]=[t[o],t[o+1],t[o+2]],u=wn(s,l,c,t[o+3]);e.push(s,c,l,...r(i,a),u[0],u[1],-1,u[2])},a=[];for(let t=0;t<e-1;t++)for(let e=0;e<96;e++)i(a,t,e),i(a,t+1,e),i(a,t+1,e+1),i(a,t,e),i(a,t+1,e+1),i(a,t,e+1);return a},En=e=>{let[t,n,r,i]=[28,O.sea-840,125,560],a=e=>{let n=e/t;return 70*(4*n*(1-n))**.7*(.45+.75*S(n*5,3,9))},o=(e,o)=>[n-60*o,o?a(e):O.water-1,r+(e/t-.5)*i,.6,.8,0,Ue[0],Ue[1],-1,Ue[2]];for(let n=0;n<t;n++)e.push(...o(n,0),...o(n+1,0),...o(n+1,1),...o(n,0),...o(n+1,1),...o(n,1))},Dn=ge(k([[0,-1],[1,0],[0,1]],4),[1,1,1]),On=(e,t)=>{let[n,r]=[O.shore+4,E.sections[2][1]];for(let i=0;i<Qe;i++){let a=e=>s(i,e,31),[o,c]=[n+(r-n)*a(1),3+(ut-3)*a(2)*a(2)];if(c<E.r+1.5&&E.sections.some(([e,t])=>o>e&&o<t))continue;let[l,u,d]=[125+(a(3)<.5?c:-c),.12+.3*a(4)*a(4),.03+.04*a(5)];ie(e,Dn,[o,t(o,l)+.2*u,l],we(7*a(5),0),[0,0,0],[u*(.6+a(6)),.7*u,u],[d,d,d])}},kn=(e,t,[n,r,i,a],[o,s,c,l])=>{let u=o>=i||c<=n||s>=a||l<=r?[[n,r,i,a]]:[[n,r,o,a],[c,r,i,a],[Math.max(o,n),r,Math.min(c,i),s],[Math.max(o,n),l,Math.min(c,i),a]];for(let[n,r,i,a]of u)if(i>n&&a>r){let o=(e,n)=>[e,t[1],n,...t.slice(3)],[s,c,l,u]=[o(n,r),o(i,r),o(i,a),o(n,a)];e.push(...s,...l,...c,...s,...u,...l)}},An=new WeakMap,jn=e=>{let t=An.get(e);if(t)return t;let n=e.relief&&ve(e.relief),[r,i,a,o,s]=n?[n.x0,n.z0,n.cell,n.nx,n.nz]:[O.sea,0,10,(O.east-O.sea)/10+1,26],[c,u]=e.cove?.sand??[We,Ze],d=it.length,f=(e,t)=>[...it.map(t=>e-t).reverse(),...Array.from({length:t},(t,n)=>e+n*a),...it.map(n=>e+(t-1)*a+n)],[p,m]=[f(r,o),f(i,s)],[h,g]=[p.length,m.length],_=new Float64Array(h*g);for(let e=0;e<g;e++)for(let t=0;t<h;t++){let[i,c]=[b(t-d,0,o-1),b(e-d,0,s-1)],l=n?n.h[i+c*o]:O.water+(r+i*a-O.shore)*.1;_[t+e*h]=Math.max(l-dt*Math.max(r-p[t],0),ht)}let v=(e,t)=>_[b(e,0,h-1)+b(t,0,g-1)*h],y=[],x=[];for(let t=0;t<g;t++)for(let r=0;r<h;r++){let[i,a,o]=[p[r],m[t],v(r,t)],[s,l]=[Math.max(r-1,0),Math.min(r+1,h-1)],[d,f]=[Math.max(t-1,0),Math.min(t+1,g-1)],_=n?_e([(v(s,t)-v(l,t))/(p[l]-p[s]),1,(v(r,d)-v(r,f))/(m[f]-m[d])]):[0,1,0],C=.92+.16*S(i/11,a/11,5),w=b((i-(e.cove?.litter??O.trees+2))/14,0,1),T=c.map((e,t)=>(e+(u[t]-e)*w)*C),E=e.cove?.turf,D=E&&n?E.at(i,a):0;y.push([i,n?o:O.water-.02,a,..._,T[0],T[1],Je+gt*D,T[2]]),x.push([i,O.water+M,a,0,1,0,O.water+M-o,0,-5,0])}let C=[[],[]],w=n?.hole??[0,0,0,0],T=e.station?.hatch;for(let e=0;e<g-1;e++)for(let t=0;t<h-1;t++){let[n,r,i,a]=[t+e*h,t+1+e*h,t+1+(e+1)*h,t+(e+1)*h];p[t]>=w[0]&&p[t+1]<=w[2]&&m[e]>=w[1]&&m[e+1]<=w[3]?T&&kn(C[0],y[n],[p[t],m[e],p[t+1],m[e+1]],T):C[0].push(...y[n],...y[i],...y[r],...y[n],...y[a],...y[i]),Math.min(_[n],_[r],_[i],_[a])<O.water+.05&&C[1].push(...x[n],...x[i],...x[r],...x[n],...x[a],...x[i])}if(En(C[0]),n&&!e.cove){let e={relief:n};On(C[0],(t,n)=>l(e,t,n))}return An.set(e,C),C},Mn=e=>jn(e)[0],Nn=e=>jn(e)[1],q=e=>{let t=String(+e.toPrecision(7));return/[.e]/.test(t)?t:`${t}.`},Pn=Array.from({length:7},(e,t)=>{let[n,r]=[.6*Math.exp(.66*t),(t-2)*.8];return{k:n,dx:Math.cos(r),dz:Math.sin(r),speed:Math.sqrt(n)*1.3,phase:r*5}}),Fn=({k:e,dx:t,dz:n,speed:r,phase:i},a)=>`gd+=vec2(${q(t)},${q(n)})*cos(dot(vec2(${q(e*t)},${q(e*n)}),w)-T*${q(r)}${i<0?``:`+`}${q(i)})*(1.-smoothstep(.15,.6,${q(e)}*pf))*${a};`,In=(e,t,n)=>`vec2 w=${e}+1.5*vn(${e}*.09+T*.04),gd=vec2(0);
${Pn.slice(0,5).map(e=>Fn(e,`.055`)).join(``)}
${t===null?``:`if(${t}<18.){float m=.04-.04*smoothstep(6.,18.,${t});${Pn.slice(5).map(e=>Fn(e,`m`)).join(``)}}
`}gd*=.35+.65*smoothstep(0.,.6,${n});`,Ln=`${M}+${M}*sin(T*.55+q.y*.13+4.*vn(q*.05))`,Rn=`if(d.y>0.){vec2 q=d.xz/(d.y+.1)*2.+T*.003;float f=vn(q)+.5*vn(q*2.3+5.)+.25*vn(q*5.1);
f=smoothstep(1.05,1.4,f)*smoothstep(0.,.05,d.y)*(1.-smoothstep(.12,.4,d.y));
s=mix(s,vec3(1.22,1.2,1.17)*(.8+.3*max(dot(d,O),0.)),f*.9);}`,zn=e=>`{vec2 q=P.xz;float d=C.x-(${Ln});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${e},fo;vec3 V=(E-P)/ds;
${In(`q`,`ds`,`d`)}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${se}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${re}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
float sv=mix(texture(D,vec4(sq.xy,0,sq.z-.0004)),1.,smoothstep(.8,1.,max(max(abs(sq.x-.5),abs(sq.y-.5)),abs(sq.z-.5))*2.));
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`,[Bn,Vn]=He.FADE,Hn=`if(y<.42){wl=${M}-(${Ln});dp=wl-y;
if(dp>0.&&dp<${q(Vn)}&&pw<.1){float pf=pw,rh=min(dp,${q(He.HOLD)})*(1.-smoothstep(${q(Bn)},${q(Vn)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${In(`sq`,null,`dp`)}
q-=gd*${q(He.BEND)}*rh;}}`,J=[(E.sections[1][0]+E.sections[1][1])/2,E.sections[2][1]-2],Un=`{vec2 q=P.xz;float y=P.y-WATERLINE,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
${Hn}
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
bw=mix(bw,gl,a);}}
#endif
}`,Wn=`c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${St};`,Gn=e=>`{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${ae}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${e})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${fe}c=mix(c,F.rgb,${e});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`,Kn=`#ifdef TURF
if(bs&&L>${q(Je+gt*.02)}){vec2 tq=P.xz;float tg=clamp((L-(${q(Je)}))/${q(gt)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`,qn=`1.-exp(-F.a*ds*(1.+${h}*exp(${e}*(U-E.y))))`,Jn=`#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${O.water}.
#define LITTER_X ${O.trees+4}.
#endif
float vn(vec2 p);
float gn(vec2 p);
#endif
`,Yn=`#ifdef BEACH
${Rn}
#endif
`,Xn=`#ifdef BEACH
// Gradient noise, about -0.7 to 0.7: unlike vn its slope is not zero at the lattice's nodes, so a
// bump made of it lights no regular grid of glints under a sharp highlight (the wet sand's). The
// quintic fade keeps the slope smooth across the cells' edges, which a bump would show as squares.
vec2 gg(vec2 i){float a=6.2832*vh(i);return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gg(i),f),dot(gg(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(gg(i+vec2(0,1)),f-vec2(0,1)),dot(gg(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
#endif
`,Zn=`#ifdef BEACH
if(L<-6.5)${t(qn)}
if(L<-5.5)${Gn(qn)}
if(L<-4.5)${zn(qn)}
#endif
`,Qn=`#ifdef BEACH
//ROCK
#endif
`,$n=`#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${Je}))<.005;if(bs)${Un}
${Kn}if(abs(L-(${o}))<.001)${c}
//FOREST
if(abs(L-${i.GRATE}.)<.5)h*=4.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${O.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${p}))<.005)${m}
#endif
`,er=`#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${i.STEEL}.)<.5||abs(L-${i.METAL}.)<.5)R=vec2(${xe});
if(abs(L-${i.GRATE}.)<.5)R=vec2(${me});
if(dm>0.)R=vec2(${ne});
#endif
`,tr=`#ifdef BEACH
${Wn}
${d}
c+=(step(abs(L-${i.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${i.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${i.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
#endif
`,Y=e=>`vec3(${e.map(e=>q(e)).join(`,`)})`,nr=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${Y(e)}
#define SEA_DEEP ${Y(t)}
#define SEA_TAKE ${Y(n)}
`+(r?`#define TURF
#define TURF_RGB ${Y(r.rgb)}
`:``),rr=e=>e.open?.water===void 0?``:`#define WATERLINE ${q(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,ir={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+rr(e)+(e.cove?nr(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:Jn,sky:Yn,noise:Xn,own:Zn,rock:Qn,surface:$n,spec:er,reflect:tr}},X=64,ar=(e,t,n,[r,i,a],o,c,l)=>{let u={seams:A(128),marks:A(128),rust:A(128)};for(let t of e)j(u.seams,t,0,t,128,ct,l+t);for(let e of t)j(u.seams,0,e,128,e,ct,l+50+e);for(let e of n)for(let t of[-1,1]){let n=e+t*r*X;Ie(u.seams,n,0,n,128,i*X,a*X,l+3*e+t)}for(let e=0;e<o.scratches;e++){let t=8+48*s(e,0,l+20)+64*(e&1),n=128*s(e,1,l+20),r=Math.PI/2+.8*(s(e,2,l+20)-.5),i=12+18*s(e,3,l+20);j(u.marks,t,n,t+Math.cos(r)*i,n+Math.sin(r)*i,pt,l+30+e,N.scratch)}for(let t=0;t<o.chips;t++){let n=e[t%e.length]+(s(t,0,l+60)<.5?-1:1)*(2+1.5*s(t,1,l+60));Le(u.marks,n,128*s(t,2,l+60),1.6+1.4*s(t,3,l+60),l+61+t,N.chip)}for(let n=0;n<o.rust;n++){let r=t.length==0,i=r?e[n%e.length]+2*Math.cos(c):6+116*s(n,0,l+70),a=r?8+112*s(n,1,l+70):t[n%t.length]+2,o=at*X*(.6+.4*s(n,2,l+70));Pe(u.rust,i,a,r?c:Math.PI/2,o,yt*X,ft,l+71+n)}return u},or=e=>{let t={seams:A(128),marks:A(128),rust:A(128)};for(let n=0;n<8;n++){let r=n*16;j(t.seams,0,r+.7,128,r+.7,qe,e+n);let i=(-128*s(n,0,8)%128+128)%128;for(let a of[i,i+64])j(t.seams,a+.5,r+1,a+.5,r+16,qe,e+20+n+a,.8);for(let i=0;i<nt;i++){let a=r+4+9*s(n,i,e+40),o=128*s(n,i+4,e+40),c=X*(.4+.7*s(n,i+8,e+40));j(t.marks,o,a,o+c,a+1.5*(s(n,i+12,e+40)-.5),wt,e+41+9*n+i,N.grain)}}for(let n=0;n<$e;n++){let r=Math.floor(4*s(n,0,e+80))*2+(n&1),i=10+108*s(n,1,e+80),a=r*16+8+.5;Fe(t.marks,i,a,2,N.knot),mt.forEach((r,o)=>{let c=2*Math.PI*s(n,2+o,e+80);ze(t.marks,i,a,r*X,c,c+5,pt,e+85+3*n+o,N.knot)})}return t},sr=(e,t,{seams:n,marks:r,rust:i},a)=>{Be(e,t,i,N.rust,rt,Ye,Ge);for(let e=0;e<16384;e++)n.w[e]=Math.max(n.w[e]*a,r.w[e]);Be(e,t,n,1,Re,bt,_t)},cr=()=>{let e=le().slice();sr(e,i.METAL,ar([0,64],[0,64],[0,64],tt,Xe,0,901),N.plate);let t=[0,32,64,96].map(e=>e+.5);return sr(e,i.STEEL,ar(t,[],[t[0],t[2]],Ve,et,st,951),N.steel),sr(e,i.WOOD,or(981),1),e},lr=[.36,.37,.38],ur=.18,dr={rgb:[.62,.45,.04],tip:.3},fr={half:.11,sides:8,e:.45},pr={wide:1,front:-1,back:.45,mid:.5,skid:.18,stripes:5,node:.15,plate:.035,turn:.25},mr={long:1.3,gap:.06,chamfer:.05,wander:.16,profile:[[.28,-.25],[.28,.08],[.26,.13],[.21,.3],[.155,.93],[.135,.98],[.09,1]],cap:{half:.12,high:.035,lift:.01,sides:8,e:.4,inset:.12},steel:[.16,.17,.17]},hr={long:1,half:.27,sides:12,e:.3,bulge:.04,cloth:[.46,.42,.31],wander:.14,earth:[.24,.19,.12],steel:[.33,.34,.33],post:.03},gr={seawall:.4,casemate:.36,barrier:.46,tower:.4,wet:.9,panel:2.5,wallPanel:3},_r={n:16,e:.35},vr=[[-.62,-.6],[-.62,.5],[-.65,1.05],[-.73,1.55],[-.88,2],[-1.06,2.36],[-1.22,2.6],[-1.2,2.75],[-1.04,2.82],[.48,2.82],[.6,2.72],[.6,-.6]],yr=.8,br=[.52,.48,.38],xr={rgb:[.24,.27,.16],long:1.6,high:1,cols:8,rows:4},Sr=[.42,.43,.45],Cr=[.03,.03,.035],Z={keep:.6,wide:[2.4,3.2],tall:[.7,1.05],wobble:.22,sides:6,sink:.12,top:[.19,.4,.08],mid:[.13,.31,.06]},Q={blades:13,root:.14,rise:[1.38,.22],arch:.55,long:[.7,.45],wide:.04,steps:3,dry:.22,rgb:[.3,.38,.16],tip:[.55,.58,.3],straw:[.66,.6,.38],fan:4,fanWide:.16},wr={x:-5.45,top:-1.6,width:4.4,height:6.05,reach:.55,layer:.03,behind:.05,lamp:vt},Tr=(e,t,n,i,a,o,c)=>{let l=e=>s(a,e,191);if(l(0)>=Z.keep)return;let u=o*(Z.wide[0]+(Z.wide[1]-Z.wide[0])*l(1))/2,d=o*(Z.tall[0]+(Z.tall[1]-Z.tall[0])*l(2)),f=Z.sides,p=2*Math.PI*l(3),m=.85+.3*l(4),h=(e,o)=>{let l=p+2*Math.PI*(e%f)/f,h=1+Z.wobble*(s(a,e%f+8,193)-.5)*2,[g,_]=o===0?[u*h,-Z.sink]:o===1?[.8*u*h,.6*d]:[0,d],[v,y]=[Math.cos(l),Math.sin(l)],[b,x,S]=o===2?[0,1,0]:[v*(o?.75:.5),o?.66:.87,y*(o?.75:.5)],C=o===0?c:(o===1?Z.mid:Z.top).map(e=>e*m);return[t+g*v,n+_,i+g*y,b,x,S,C[0],C[1],r,C[2]]},g=(t,n,r)=>e.push(...t,...n,...r),_=h(0,2);for(let e=0;e<f;e++){let[t,n,r,i]=[h(e,0),h(e+1,0),h(e,1),h(e+1,1)];g(t,n,i),g(t,i,r),g(r,i,_)}},$=(e,t,n,i,a,o,s,c)=>{let l=1/Math.hypot(a,1.4,o);e.push(t,n,i,a*l,1.4*l,o*l,s[0]*c,s[1]*c,r,s[2]*c)},Er=(e,t,n,r,i,a)=>{let o=e=>s(a,e,175);for(let t=0;t<Q.blades;t++){let o=e=>s(a,t*8+e,177),c=2*Math.PI*(t+.8*o(0))/Q.blades,[l,u]=[Math.cos(c),Math.sin(c)],d=Q.root*Math.sqrt(o(1)),[f,p,m]=[n+d*l,r,i+d*u],h=Q.rise[0]+Q.rise[1]*(o(2)-.5)-.25*(d/Q.root),g=Q.long[0]+Q.long[1]*o(3),_=o(4)<Q.dry,v=.82+.3*o(5),y=c+Math.PI/2+.6*(o(6)-.5),[b,x]=[Math.cos(y),Math.sin(y)],S=e=>_?Q.straw:Q.rgb.map((t,n)=>t+(Q.tip[n]-t)*e*e);for(let t=0;t<Q.steps;t++){let[n,r]=[t/Q.steps,(t+1)/Q.steps],i=h-Q.arch*r*r,a=g/Q.steps,[o,s,c]=[f+l*Math.cos(i)*a,p+Math.sin(i)*a,m+u*Math.cos(i)*a],[d,_]=[Q.wide*(1-n)**.8,Q.wide*(1-r)**.8],[y,C]=[l*Math.sin(i),u*Math.sin(i)],[w,T]=[S(n),S(r)],[E,D]=[v*(.6+.4*n),v*(.6+.4*r)];$(e,f-b*d,p,m-x*d,y,C,w,E),$(e,f+b*d,p,m+x*d,y,C,w,E),$(e,o+b*_,s,c+x*_,y,C,T,D),t<Q.steps-1&&($(e,f-b*d,p,m-x*d,y,C,w,E),$(e,o+b*_,s,c+x*_,y,C,T,D),$(e,o-b*_,s,c-x*_,y,C,T,D)),[f,p,m]=[o,s,c]}}for(let e=0;e<Q.fan;e++){let a=Math.PI*(e+.6*o(e))/Q.fan,[s,c]=[Math.cos(a),Math.sin(a)],l=.25*(o(10+e)-.5),u=(Q.long[0]+.5*Q.long[1])*(.75+.3*o(20+e)),d=Q.fanWide,f=.85+.25*o(30+e);$(t,n-s*d,r,i-c*d,0,0,Q.rgb,.65*f),$(t,n+s*d,r,i+c*d,0,0,Q.rgb,.65*f),$(t,n+s*l*u-c*.15*u,r+u,i+c*l*u+s*.15*u,0,0,Q.tip,f)}};export{F as $,U as A,B,Mn as C,pn as D,mn as E,H as F,Kt as G,Gt as H,sn as I,Bt as J,Rt as K,nn as L,un as M,ln as N,hn as O,cn as P,R as Q,tn as R,Nn as S,gn as T,zt as U,qt as V,Wt as W,Vt as X,Ht as Y,Nt as Z,yr as _,wr as a,Et as at,ir as b,xr as c,vr as d,Mt as et,lr as f,Sr as g,br as h,fr as i,kt as it,dn as j,fn as k,hr as l,_r as m,Tr as n,Pt as nt,gr as o,ur as p,Ut as q,mr as r,It as rt,Cr as s,Er as t,Ft as tt,dr as u,pr as v,Tn as w,En as x,cr as y,en as z};