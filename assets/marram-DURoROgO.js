import{$u as e,BC as t,Bu as n,Cd as r,Gf as i,Gu as a,Hu as o,JC as s,Jg as c,Ju as l,Kf as u,Ku as d,Lm as f,OT as p,Sd as m,U_ as h,Ub as g,VC as _,Vu as v,Wb as y,Wu as b,Xu as x,Y_ as S,Yu as C,Zu as w,_d as T,ad as E,bd as D,dd as ee,dg as te,ed as ne,fd as re,gS as ie,hS as ae,hd as oe,hg as O,id as se,mS as ce,md as le,mg as ue,nd as de,nw as k,o_ as fe,od as pe,og as me,pg as he,qf as ge,qu as _e,rd as ve,rw as A,s_ as ye,sd as be,ud as j,vd as xe,vg as Se,xS as Ce,xd as we,yd as Te,zC as M,zu as Ee}from"./index-DZ2UpeBC.js";import{a as De}from"./emit-Bqonu90E.js";import{$ as Oe,B as ke,E as Ae,F as je,G as Me,H as Ne,I as Pe,J as Fe,K as Ie,L as Le,M as Re,N as ze,O as Be,Q as Ve,R as He,S as Ue,U as We,V as Ge,W as Ke,Y as qe,Z as Je,a as Ye,c as Xe,et as Ze,g as Qe,h as $e,i as et,j as N,k as tt,m as nt,nt as rt,o as it,p as at,q as ot,r as P,s as st,tt as ct,u as lt,v as ut,x as dt}from"./data-DTDSlywx.js";import{a as F,d as ft,i as pt,l as mt,n as ht,p as gt,s as I,t as _t,u as vt}from"./stroke-Bcp2YT4Z.js";var yt=`{vec3 gn=normalize(N);float gp=max(length(dFdx(P)),length(dFdy(P)));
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
if(C.x<${Ne/2}.){float rk=clamp((${Ne}.-C.x)*.01,0.,1.),up=step(.7,gn.y);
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
t.rgb=gc;t.a=.5+.25*(g2-.5)+.08*gu-.3*ck+.05*lc;}`,[bt,xt]=[[.75,.04,.03],[.9,.6,.05]],L=(e,t,n,r,i,a)=>{for(let o of[t,n,r])e.push(o[0],o[1],o[2],i[0],i[1],i[2],a[0],a[1],-1,a[2])},St=(e,n,r,i,a,o)=>{let s=e=>t(a,e,91),l=2+Math.floor(3*s(0)),u=.8+.4*s(1),d=bt.map((e,t)=>e*u*(t?1+.5*s(2):1));if(o&&s(5)<.5){let[e,t,a]=[.11+.02*l,r+1.6,[0,1,0]],s=d.map(e=>.7*e);L(o,[n-e,t,i],[n+e,t,i],[n,t+.2,i],a,s),L(o,[n,t,i-e],[n,t,i+e],[n,t+.2,i],a,s)}for(let t=0;t<l;t++){let a=c*(t/l+.3*s(3+t)),o=[n+.5*s(10+t)*Math.cos(a),r+1.55+.35*s(20+t),i+.5*s(10+t)*Math.sin(a)],u=.16+.1*s(30+t),[f,p]=[.4*(s(40+t)-.5),.4*(s(50+t)-.5)],m=(e,t)=>o[1]+f*e+p*t,h=Math.hypot(f,1,p),g=[-f/h,1/h,-p/h];for(let t=0;t<5;t++){let[n,r]=[c*t/5+a,c*(t+.5)/5+a],i=[o[0]+u*Math.cos(r),0,o[2]+u*Math.sin(r)];i[1]=m(i[0]-o[0],i[2]-o[2])+.02;let s=e=>{let t=[o[0]+.55*u*Math.cos(e),0,o[2]+.55*u*Math.sin(e)];return t[1]=m(t[0]-o[0],t[2]-o[2]),t};L(e,o,s(n),i,g,d),L(e,o,i,s(n+c/5),g,d)}let _=.3*u;L(e,[o[0]+_,o[1]+.015,o[2]],[o[0]-_/2,o[1]+.015,o[2]+_*.87],[o[0]-_/2,o[1]+.015,o[2]-_*.87],g,xt)}},[Ct,wt,R]=[k.trees+5,70,14],[z,Tt]=[Ct-R-80,c/4*R],Et=2*(z+Tt)+250+2*(wt-R),[B,Dt]=[[.2,.13,.06],[.05,.045,.04]],Ot=e=>{for(let t=0;t<e.length;t+=10){let n=ae(e[t],e[t+2],1.3);if(n>0){let[r,i,a]=[Math.min(2*n,1),1-Math.max(2*n-1.2,0),4*e[t+7]];for(let n=0;n<3;n++){let o=t+(n<2?6+n:9);e[o]=(e[o]+(B[n]*a-e[o])*r)*i}}}},kt=e=>{if(e>Et/2){let[t,n,r,i]=kt(Et-e);return[t,250-n,r,-i]}let[t,n]=[(e-z)/R,R-wt];return e<z?[80+e,-wt,0,-1]:e<z+Tt?[Ct-R+R*Math.sin(t),n-R*Math.cos(t),Math.sin(t),-Math.cos(t)]:[Ct,n+e-z-Tt,1,0]},At=(e,t)=>{let[n,r,i,a]=kt(e),o=t+ce*i*Ce(r);return[n+i*o,r+a*o,ie(n)]},jt=[[1,0,0],[0,0,1],[0,1,0]],Mt=[0,.4,.8,1.2,1.7,2.3,3,3.7,4.5,5.5,6.5,7.7,9,10.2,11.5,12.8,14.2,15.6,17,18.5,20,21.6,23.2,25,27,29,31.5,34,37,40,44,49,57,65,76,88,104,120],Nt=-s-.2,Pt=1.6,Ft=.5,It=[.55,.85,.25],Lt=[.2,.08],Rt=.12,zt=[.3,.7,1.3,2.2,3.5],Bt=[.3,.5],Vt=[.4,.33,.24],Ht=[.3,.2,.08],V=[[.16,.34,.07],[.1,.26,.06],[.22,.29,.08]],Ut=(e,t)=>re(te(e,t),be),Wt=[5,7,9].map(e=>Ut(O([[.9,0],[1.1,1]],e),[1,1,1])),Gt=[O([[0,-1],[1,0],[0,1]],4),O([[0,-1],[.85,-.45],[.9,.35],[0,1]],5)].map(e=>te(e,[1,1,1])),H=(e,t,n,r,i,a,o,[s,c,l])=>{let[u,d]=[Math.cos(n),Math.sin(n)],[f,p,m]=t;for(let t=0;t<o;t++){let n=(t+.5)/o,h=Math.max(r-2.1*n,-1.45),[g,_]=[Math.cos(h)*i/o,Math.sin(h)*i/o],[v,y,b]=[f+u*g,p+_,m+d*g],x=a*(.3+2.8*n*(1-n));for(let t of[-x,x]){let n=(f+v)/2+.4*u*g-d*t,r=(p+y)/2+.4*_-.45*x,i=(m+b)/2+.4*d*g+u*t,a=_*(i-m)-d*g*(r-p),o=d*g*(n-f)-u*g*(i-m),h=u*g*(r-p)-_*(n-f),S=(o<0?-1:1)/(Math.hypot(a,o,h)||1);[a,o,h]=[a*S,o*S+.6,h*S];let C=1/Math.hypot(a,o,h);e.push(f,p,m,a*C,o*C,h*C,s*.6,c*.6,j,l*.6),e.push(v,y,b,a*C,o*C,h*C,s*.6,c*.6,j,l*.6),e.push(n,r,i,a*C,o*C,h*C,s,c,j,l)}[f,p,m]=[v,y,b]}},Kt=(e,n,r,i,a,o,s,l,u,d=s,f=1)=>{let p=e=>t(o,e,77),m=(8+5*p(1)+(2-s))*f,h=[3,6,8][d],g=d?Array.from({length:h+1},(e,t)=>t/h):[0,.12,.7,1],_=e=>[n+l*e*e,r+m*e,i+u*e*e],v=(t,n)=>{for(let r=t;r<e.length;r+=10){let t=n(e.slice(r,r+3));for(let n of[6,7,9])e[r+n]*=t}},y=e=>.5+.5*S(Math.hypot(e[0]-b[0],e[1]-b[1],e[2]-b[2])/2.4),b=_(1),x=e.length;for(let t=0;t<h;t++){let n=g[t],r=a*(.62+.38*(1-n)*(1-n)),i=t%2?.8:1;ue(e,Wt[d],_(n),_(g[t+1]),[1,0,0],1,r,Vt.map(e=>e*i))}v(x,e=>{let t=(e[1]-r)/m;return(.5+.5*S(t/.1))*(1-.45*S((t-.7)/.3))});let C=e.length,w=[8,10,12][d];for(let t=0;t<w;t++)H(e,b,c*(t+.6*p(10+t))/w,[1.15,.55,-.05][t%3]+.3*p(30+t),(3.8+p(50+t)+(2-s)*.3)*(.3+.7*f),.75*(.8+(2-s)*.15)*(.6+.4*f),[4,6,10][d],V[t%3]);for(let t=0;d>1&&t<1+Math.floor(2*p(80));t++)H(e,b,c*p(81+t),-.9,3+p(83+t),.6,5,B.map(e=>e*2.2));for(let t=0;d>1&&t<5;t++){let n=c*(t/3+p(70));he(e,Gt[0],[b[0]+.24*Math.cos(n),b[1]-.3,b[2]+.24*Math.sin(n)],jt,[0,0,0],.17,Ht)}v(C,y)},qt=(e,n,r,i,a,o,s)=>{let l=e=>t(a,e,79),u=r+.1+.3*o,d=o?.9:.45;for(let t=0;t<s;t++){let r=c*(t+l(t))/s,a=(o?1.3:1.38)+.3*l(10+t),f=o?2.3*(1.1+.5*l(20+t)):2.5+1.1*l(20+t),[p,m,h,g]=[0,0,0,0];for(let e=0;e<6;e++){let t=Math.max(a-2.1*(e+.5)/6,-1.45);p+=Math.cos(t)*f/6,m+=Math.sin(t)*f/6,e===2&&([h,g]=[p,m])}let[_,v]=[Math.cos(r),Math.sin(r)],[y,b,x]=V[(t+o)%2],S=(t,n,r,i,a)=>{let o=1/Math.hypot(1-i,i);e.push(t,n,r,_*(1-i)*o,i*o,v*(1-i)*o,y*a,b*a,j,x*a)},C=(e,t)=>S(n+_*h-v*d*e,u+g,i+v*h+_*d*e,t,.85);S(n,u,i,.8,.4),C(1,.8),C(-1,.8),C(1,.6),C(-1,.6),S(n+_*p,u+m,i+v*p,.6,1)}},Jt=(e,n,r,i,a,o,s=o?7:12,l=o?8:7,u)=>{let d=e=>t(a,e,79),f=e.length;u&&qt(u,n,r,i,a,o,o?3:Math.ceil(s/2)+1);for(let t=0;t<s;t++)H(e,[n,r+.1+.3*o,i],c*(t+d(t))/s,(o?1.3:1.38)+.3*d(10+t),o?2.3*(1.1+.5*d(20+t)):2.5+1.1*d(20+t),o?.45:.36,l,V[(t+o)%2]);for(let t=f;t<e.length;t+=10){let a=.45+.55*S(Math.hypot(e[t]-n,e[t+1]-r,e[t+2]-i)/(1.9+.2*o));for(let n of[6,7,9])e[t+n]*=a}},Yt=(e,n,r,i,a,[o,s],c=1)=>{let l=(e,t)=>((e-n)*o+(t-i)*s)/(Math.hypot(e-n,t-i)||1),u=e=>t(a,e,83),[d,f,p]=[(.95+.3*u(0))*c,(.55+.25*u(1))*c,1.6*u(2)],m=[];for(let e=0;e<8;e++){let t=p+Math.PI/2*(e%4)+.5*(u(10+e)-.5),a=(e<4?d:.6*d)*(.8+.4*u(20+e));m.push([n+a*Math.cos(t),e<4?r-.15:r+f*(.8+.4*u(30+e)),i+a*Math.sin(t)])}let[h,g,_]=V[1],v=(t,r,a,o)=>{let[s,c,l]=[m[t],m[r],m[a]],[u,d,f]=[c[0]-s[0],c[1]-s[1],c[2]-s[2]],[p,v,y]=[l[0]-s[0],l[1]-s[1],l[2]-s[2]],[b,x,S]=[d*y-f*v,f*p-u*y,u*v-d*p],C=(b*(s[0]+c[0]+l[0]-3*n)+S*(s[2]+c[2]+l[2]-3*i)+x<0?-1:1)/(Math.hypot(b,x,S)||1);[b,x,S]=[b*C,x*C+.5,S*C];let w=1/Math.hypot(b,x,S);for(let n of[t,r,a]){let t=o*(n<4?.7:1);e.push(m[n][0],m[n][1],m[n][2],b*w,x*w,S*w,h*t,g*t,ee,_*t)}};v(4,5,6,.7),v(4,6,7,.64);for(let e=0;e<4;e++){let t=(e+1)%4,n=.45+.13*u(40+e);l((m[e][0]+m[t][0])/2,(m[e][2]+m[t][2])/2)<-.35||(v(e,t,4+t,n),v(e,4+t,4+e,n*.94))}for(let t=0;t<12;t++){let r=4+(t+1)%4,a=t<8?m[t]:m[t-4].map((e,t)=>(e+m[r][t])/2);if(l(a[0],a[2])<-.1)continue;let o=Math.atan2(a[2]-i,a[0]-n)+.8*(u(50+t)-.5),[s,c]=[[.45,.75,1.1][t>>2]+.3*(u(62+t)-.5),.85+.45*u(74+t)],[d,f,p]=[Math.cos(o),Math.sin(o),.3+.1*u(86+t)],v=[a[0]+d*c*Math.cos(s),a[1]+c*Math.sin(s),a[2]+f*c*Math.cos(s)],y=1/Math.hypot(.5,1),b=.8+.3*u(98+t);for(let[t,n]of[[[a[0]+f*p,a[1],a[2]-d*p],.55],[[a[0]-f*p,a[1],a[2]+d*p],.55],[v,1]]){let r=n*b;e.push(t[0],t[1],t[2],d*.5*y,y,f*.5*y,h*r,g*r,j,_*r)}}},Xt=.28,U=(e,t,n)=>(e*2+ +t)*4+n,Zt=Array.from({length:24},(e,t)=>{let n=t%4;return U(2-Math.floor(t/4)%3,t>=12,n)}),Qt=e=>7e3+13*e,$t=(e,n)=>8+5*t(e,1,77)+(2-n),en=()=>{let[e,n,r,i]=[[],[],[],[]];return{add:(a,o,s,l,u,d,f,p,m=1)=>{let h=Math.abs(Math.floor(u))%4,g=$t(Qt(h),d),_=$t(u,d)*m,v=ae(a+f,s+p,1.3);e.push(a,o,s,c*t(u,90,77),_/g,f,p,.3+.7*m,l/Xt,v,c*t(u,91,77),g,1,0,0,0),n.push(a+.5*f,o+.5*_,s+.5*p,.5*_+5*(.3+.7*m)),r.push(U(d,!1,h)),i.push(U(d,!0,h))},done:()=>{let t=[],a=[];for(let e=0;e<3;e++)for(let n of[!1,!0])for(let r=0;r<4;r++){let i=t.length/10;Kt(t,0,0,0,Xt,Qt(r),e,0,0,n?0:Math.max(e,1)),a[U(e,n,r)*2]=i,a[U(e,n,r)*2+1]=t.length/10-i}return{mesh:t,ranges:a,inst:e,sphere:n,near:r,far:i,order:Zt}}}},W=(e,t,n,r,i,[a,o])=>{let s=Math.min(r,...n.map((e,n)=>(e-t[n])/3)),c=(e,r)=>[0,1,2].map(i=>{let a=e>>i&1,o=a?n[i]:t[i];return i===r?o:o+(a?-s:s)}),l=(e,t)=>Se([0,1,2].map(n=>t>>n&1?e>>n&1?1:-1:0)),u=(n,r)=>{r[1]<-.5||De(n,()=>r,s=>{let c=n[s],l=ut+(1-ut)*S((c[1]-t[1]-.5)/1.5);e.push(...c,...r,Ne-100*a,o,p.ROCK,i*l)})};for(let e=0;e<3;e++){let[t,n]=[1<<(e+1)%3,1<<(e+2)%3];for(let r of[0,1<<e])u([r,r|t,r|t|n,r|n].map(t=>c(t,e)),l(r,1<<e));let[r,i]=[(e+1)%3,(e+2)%3];for(let a of[0,t,n,t|n])u([c(a,r),c(a,i),c(a|1<<e,i),c(a|1<<e,r)],l(a,t|n))}for(let e=0;e<8;e++){let t=[c(e,0),c(e,1),c(e,2)];u([t[0],t[1],t[2],t[2]],l(e,7))}},tn=e=>{let[t,n,r]=e??[.64,.59,.48],i=(t+n+r)/3;return{warm:Math.min(Math.max((t-r)/.3,0),.99),dark:.75+.4*Math.min(i/.6,1)}},nn=e=>{let n=[],{warm:r,dark:i}=tn(e?.sand?.[0]),a=e=>e.map(e=>e.toFixed(4)).join(),o=new Set((e?.terraces??[]).map(a));return(e?.ruins??[]).forEach((e,s)=>{let[c,l,u,d,f,p]=e;if(!o.has(a(e))){let e=i*(qe[0]+(qe[1]-qe[0])*t(s,3,47));W(n,[c,l,u],[d,f,p],Xe,e,[r,t(s,4,47)]);return}let m=i*ct.shade*(.95+.1*t(s,3,48)),{rim:h,out:g,bevel:_,moss:v}=ct;W(n,[c,l,u],[d,f-h,p],Xe,m,[r,0]),W(n,[c-g,f-h,u-g],[d+g,f,p+g],_,m*1.12,[r,v*(.8+.4*t(s,4,48))])}),n},rn=`bool tk=abs(c.z-(${be}))<.0008;float hv=Pc.w,H=hv*Pb.x;vec3 q=p;
if(tk){q.xz*=Pc.x;q.y*=Pb.x;}else{q.y-=hv;q*=Pb.w;q.y+=H;}
float cs=cos(Pa.w),sn=sin(Pa.w);q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z);
float t=tk?clamp(q.y/H,0.,1.):1.,ph=Pc.z;
q.xz+=(Pb.yz+vec2(sin(T*.8+ph),sin(T*.63+ph*1.3))*.012*H)*t*t;
if(!tk){float e=length(p-vec3(0,hv,0));q.y+=.05*e*sin(T*2.3+ph+e);}
P=Pa.xyz+q;N=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);Rp=P;Wa=0.;C=c;
float b=Pc.y;if(b>0.){float k=min(2.*b,1.),f=1.-max(2.*b-1.2,0.),g=4.*c.y;C.xyw=(c.xyw+(vec3(${B.join(`,`)})*g-c.xyw)*k)*f;}
Lb=vec3(-1);Lp=p+vec3(0,2.*ph,0);`,an=`if(Lb.x>=0.&&abs(C.z-(${j}))<.0003&&dot(P-E,P-E)<144.){float t=Lb.z,s=Lb.x+Lb.y,x=s>1e-4?(Lb.y-Lb.x)/s*(1.-t):0.,y=t-.38;if(x*x*4.+y*y*2.6>1.)discard;}`,on=`
#ifdef FADE
if(abs(L-(${be}))<.0008){float kr=1.-smoothstep(.3,1.,pw*14.);if(kr>0.){float kn=1.-smoothstep(.3,1.,pw*38.),kf=1.-smoothstep(.3,1.,pw*55.),a=kn>0.?vn(vec2((Lp.x+Lp.z)*18.,Lp.y*.6)):.5,b=kf>0.?.5+.5*sin((Lp.x*.8-Lp.z)*110.+a*6.):.5,r=.5+.5*sin(Lp.y*28.+3.*kn*(a-.5)),fb=.6*a+.4*b;c*=mix(1.,.7+.6*fb,kn)*(1.-.3*kr*smoothstep(.5,.95,r));h+=kn*.015*fb-kr*.02*r;}}
#endif
`,sn=`
#ifdef FADE
if(Lb.x>=0.&&abs(L-(${j}))<.0003){float kv=(1.-smoothstep(.3,.9,pw*25.))*(1.-smoothstep(8.,12.,length(P-E)));if(kv>0.){float t=Lb.z,x=abs(Lb.y-Lb.x),v=abs(fract(t*9.-x*7.)*2.-1.),y=t-.38,r=x*x*4.+y*y*2.6;c*=mix(1.,(.8+.16*v+.12*smoothstep(.85,1.,v))*(1.-.3*r*r),kv);c=mix(c,c*1.35+vec3(.02,.02,.008),kv*(1.-smoothstep(.006,.026,x)));}}
#endif
`,cn=`#version 300 es
#define FADE
#define BEACH
${b}${f}${Ee}${d}${v}
${de}#ifdef VISION
${E}#endif
${m}void main(){
${r}if(dz())discard;
float L=C.z,s=0.,g=0.,kb=0.,h=0.,pw=max(length(dFdx(P)),length(dFdy(P)));vec3 c=C.xyw,n=normalize(N),m=n,w=n,y=vec3(1),sw=y,V=normalize(E-P);
//FOREST
${se}
${ne}
${ve}
${a}
c=c*e(l)+e(sp*R.x);
${l}${n},ht=0.;float xr=0.;vec3 fc=F.rgb;
${pe}o=vec4(${o},1);
${C}}`,G={x:700,z:125,top:400,rim:75},K=[0,20,38,52,62,70,75,81,90,102,117,134,154,176,200,226,255,286,320,356,394,434,476,520,566,614,664,716,770],ln=2.25,q={x:G.x-170,z:G.z-300,top:220,foot:300},un=(e,t,n)=>{let r=(r,i)=>1-Math.abs(2*M(e*r+n/500,t*r+n/700,i)-1);return Math.min((.65*r(11,31)+.35*r(27,32))**1.5*1.25,1)},dn=(e,t)=>M(Math.cos(e)*1.6+5,Math.sin(e)*1.6+5,t),fn=e=>Math.exp(-((Math.atan2(Math.sin(e-ln),Math.cos(e-ln))/.38)**2)),pn=Math.atan2(q.z-G.z,q.x-G.x),mn=e=>{let t=560+240*dn(e,41)+160*Math.max(Math.cos(e-pn),0)**2,n=Math.cos(e);return n<0?Math.min(t,(G.x-192)/-n):t},hn=(e,t)=>{let{top:n,rim:r}=G,[i,a]=[Math.cos(t),Math.sin(t)],o=fn(t),s=n+70*(dn(t,42)-.5)-95*o,c=mn(t),l=1.5+.9*dn(t,43),u=n-85,d;if(e<=r)d=u+(Math.max(s,u+4)-u)*S((e-30)/(r-30));else{let t=Math.max((c-e)/(c-r),0),n=95*o*(1-S((e-r)/260));d=((s+n)*t**l-n*t)*(1+.16*(un(i,a,e)-.5)*S((e-r)/40)*(1-.6*S((e-420)/200)))+14*(M((G.x+i*e)/90,(G.z+a*e)/90,33)-.5)*S(1-t)*S(6*t)}let[f,p]=[G.x+i*e,G.z+a*e],m=Math.hypot(f-q.x,p-q.z)/q.foot,h=q.top*Math.max(1-m,0)**1.6*(.9+.2*M(f/60,p/60,44))-25*Math.exp(-((m/.12)**2)),g=Math.max(Math.min(30,d,h),.001),_=Math.max(g-Math.abs(d-h),0)/g;return Math.max(d,h)+_*_*g/4},gn=(e,t,n,r)=>{let i=n/G.top,a=M(e/40,t/40,34),o=i+.12*(a-.5),s=[.025,.07,.03],c=[.09,.1,.05],l=[.075,.065,.06],u=[.06,.035,.03],d=h(s,c,S((o-.28)/.14));d=h(d,l,S((o-.42-.12*r)/.1)),d=h(d,u,S((o-.9)/.08));let f=.45+.9*r+.2*(a-.5);return d.map(e=>e*f)},_n=()=>{let e=K.length,t=new Float64Array(e*96*4);for(let n=0;n<e;n++)for(let r=0;r<96;r++){let i=r/96*c,[a,o]=[G.rim,K[e-1]],s=K[n]<=a?K[n]:a+(mn(i)-a)*(K[n]-a)/(o-a),l=(n*96+r)*4;t[l]=G.x+Math.cos(i)*s,t[l+1]=hn(s,i),t[l+2]=G.z+Math.sin(i)*s,t[l+3]=un(Math.cos(i),Math.sin(i),s)}let n=(e,t)=>(e*96+(t+96)%96)*4,r=(r,i)=>{let[a,o]=[n(r,i-1),n(r,i+1)],[s,c]=[n(Math.max(r-1,0),i),n(Math.min(r+1,e-1),i)],l=[t[o]-t[a],t[o+1]-t[a+1],t[o+2]-t[a+2]],u=[t[c]-t[s],t[c+1]-t[s+1],t[c+2]-t[s+2]],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]];d[1]<0&&(d=d.map(e=>-e));let f=Math.hypot(d[0],d[1],d[2])||1;return r?d.map(e=>e/f):[0,1,0]},i=(e,i,a)=>{let o=n(i,a),[s,c,l]=[t[o],t[o+1],t[o+2]],u=gn(s,l,c,t[o+3]);e.push(s,c,l,...r(i,a),u[0],u[1],-1,u[2])},a=[];for(let t=0;t<e-1;t++)for(let e=0;e<96;e++)i(a,t,e),i(a,t+1,e),i(a,t+1,e+1),i(a,t,e),i(a,t+1,e+1),i(a,t,e+1);return a},vn=e=>{let[t,n,r,i]=[28,k.sea-840,125,560],a=e=>{let n=e/t;return 70*(4*n*(1-n))**.7*(.45+.75*M(n*5,3,9))},o=(e,o)=>[n-60*o,o?a(e):k.water-1,r+(e/t-.5)*i,.6,.8,0,Ae[0],Ae[1],-1,Ae[2]];for(let n=0;n<t;n++)e.push(...o(n,0),...o(n+1,0),...o(n+1,1),...o(n,0),...o(n+1,1),...o(n,1))},yn=te(O([[0,-1],[1,0],[0,1]],4),[1,1,1]),bn=(e,n)=>{let[r,i]=[k.shore+4,A.sections[2][1]];for(let a=0;a<ze;a++){let o=e=>t(a,e,31),[s,c]=[r+(i-r)*o(1),3+(Ze-3)*o(2)*o(2)];if(c<A.r+1.5&&A.sections.some(([e,t])=>s>e&&s<t))continue;let[l,u,d]=[125+(o(3)<.5?c:-c),.12+.3*o(4)*o(4),.03+.04*o(5)];he(e,yn,[s,n(s,l)+.2*u,l],me(7*o(5),0),[0,0,0],[u*(.6+o(6)),.7*u,u],[d,d,d])}},xn=(e,t,[n,r,i,a],[o,s,c,l])=>{let u=o>=i||c<=n||s>=a||l<=r?[[n,r,i,a]]:[[n,r,o,a],[c,r,i,a],[Math.max(o,n),r,Math.min(c,i),s],[Math.max(o,n),l,Math.min(c,i),a]];for(let[n,r,i,a]of u)if(i>n&&a>r){let o=(e,n)=>[e,t[1],n,...t.slice(3)],[s,c,l,u]=[o(n,r),o(i,r),o(i,a),o(n,a)];e.push(...s,...l,...c,...s,...u,...l)}},Sn=new WeakMap,Cn=e=>{let t=Sn.get(e);if(t)return t;let n=e.relief&&y(e.relief),[r,i,a,o,s]=n?[n.x0,n.z0,n.cell,n.nx,n.nz]:[k.sea,0,10,(k.east-k.sea)/10+1,26],[c,l]=e.cove?.sand??[je,Re],u=Ge.length,d=(e,t)=>[...Ge.map(t=>e-t).reverse(),...Array.from({length:t},(t,n)=>e+n*a),...Ge.map(n=>e+(t-1)*a+n)],[f,p]=[d(r,o),d(i,s)],[m,h]=[f.length,p.length],v=new Float64Array(m*h);for(let e=0;e<h;e++)for(let t=0;t<m;t++){let[i,c]=[_(t-u,0,o-1),_(e-u,0,s-1)],l=n?n.h[i+c*o]:k.water+(r+i*a-k.shore)*.1;v[t+e*m]=Math.max(l-Qe*Math.max(r-f[t],0),nt)}let b=(e,t)=>v[_(e,0,m-1)+_(t,0,h-1)*m],x=[],S=[];for(let t=0;t<h;t++)for(let r=0;r<m;r++){let[i,a,o]=[f[r],p[t],b(r,t)],[s,u]=[Math.max(r-1,0),Math.min(r+1,m-1)],[d,g]=[Math.max(t-1,0),Math.min(t+1,h-1)],v=n?Se([(b(s,t)-b(u,t))/(f[u]-f[s]),1,(b(r,d)-b(r,g))/(p[g]-p[d])]):[0,1,0],y=.92+.16*M(i/11,a/11,5),C=_((i-(e.cove?.litter??k.trees+2))/14,0,1),w=c.map((e,t)=>(e+(l[t]-e)*C)*y),T=e.cove?.turf,E=T&&n?T.at(i,a):0;x.push([i,n?o:k.water-.02,a,...v,w[0],w[1],Fe+rt*E,w[2]]),S.push([i,k.water+N,a,0,1,0,k.water+N-o,0,-5,0])}let C=[[],[]],w=n?.hole??[0,0,0,0],T=e.station?.hatch;for(let e=0;e<h-1;e++)for(let t=0;t<m-1;t++){let[n,r,i,a]=[t+e*m,t+1+e*m,t+1+(e+1)*m,t+(e+1)*m];f[t]>=w[0]&&f[t+1]<=w[2]&&p[e]>=w[1]&&p[e+1]<=w[3]?T&&xn(C[0],x[n],[f[t],p[e],f[t+1],p[e+1]],T):C[0].push(...x[n],...x[i],...x[r],...x[n],...x[a],...x[i]),Math.min(v[n],v[r],v[i],v[a])<k.water+.05&&C[1].push(...S[n],...S[i],...S[r],...S[n],...S[a],...S[i])}if(vn(C[0]),n&&!e.cove){let e={relief:n};bn(C[0],(t,n)=>g(e,t,n))}return Sn.set(e,C),C},wn=e=>Cn(e)[0],Tn=e=>Cn(e)[1],J=e=>{let t=String(+e.toPrecision(7));return/[.e]/.test(t)?t:`${t}.`},En=Array.from({length:7},(e,t)=>{let[n,r]=[.6*Math.exp(.66*t),(t-2)*.8];return{k:n,dx:Math.cos(r),dz:Math.sin(r),speed:Math.sqrt(n)*1.3,phase:r*5}}),Dn=({k:e,dx:t,dz:n,speed:r,phase:i},a)=>`gd+=vec2(${J(t)},${J(n)})*cos(dot(vec2(${J(e*t)},${J(e*n)}),w)-T*${J(r)}${i<0?``:`+`}${J(i)})*(1.-smoothstep(.15,.6,${J(e)}*pf))*${a};`,On=(e,t,n)=>`vec2 w=${e}+1.5*vn(${e}*.09+T*.04),gd=vec2(0);
${En.slice(0,5).map(e=>Dn(e,`.055`)).join(``)}
${t===null?``:`if(${t}<18.){float m=.04-.04*smoothstep(6.,18.,${t});${En.slice(5).map(e=>Dn(e,`m`)).join(``)}}
`}gd*=.35+.65*smoothstep(0.,.6,${n});`,kn=`${N}+${N}*sin(T*.55+q.y*.13+4.*vn(q*.05))`,An=`if(d.y>0.){vec2 q=d.xz/(d.y+.1)*2.+T*.003;float f=vn(q)+.5*vn(q*2.3+5.)+.25*vn(q*5.1);
f=smoothstep(1.05,1.4,f)*smoothstep(0.,.05,d.y)*(1.-smoothstep(.12,.4,d.y));
s=mix(s,vec3(1.22,1.2,1.17)*(.8+.3*max(dot(d,O),0.)),f*.9);}`,jn=e=>`{vec2 q=P.xz;float d=C.x-(${kn});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${e},fo;vec3 V=(E-P)/ds;
${On(`q`,`ds`,`d`)}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${w}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${_e}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
float sv=mix(texture(D,vec4(sq.xy,0,sq.z-.0004)),1.,smoothstep(.8,1.,max(max(abs(sq.x-.5),abs(sq.y-.5)),abs(sq.z-.5))*2.));
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`,[Mn,Nn]=ke.FADE,Pn=`if(y<.42){wl=${N}-(${kn});dp=wl-y;
if(dp>0.&&dp<${J(Nn)}&&pw<.1){float pf=pw,rh=min(dp,${J(ke.HOLD)})*(1.-smoothstep(${J(Mn)},${J(Nn)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${On(`sq`,null,`dp`)}
q-=gd*${J(ke.BEND)}*rh;}}`,Y=[(A.sections[1][0]+A.sections[1][1])/2,A.sections[2][1]-2],Fn=`{vec2 q=P.xz;float y=P.y-WATERLINE,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
${Pn}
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
}`,In=`c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${lt};`,Ln=t=>`{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${x}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${t})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${e}c=mix(c,F.rgb,${t});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`,Rn=`#ifdef TURF
if(bs&&L>${J(Fe+rt*.02)}){vec2 tq=P.xz;float tg=clamp((L-(${J(Fe)}))/${J(rt)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`,zn=`1.-exp(-F.a*ds*(1.+${fe}*exp(${ye}*(U-E.y))))`,Bn=`#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${k.water}.
#define LITTER_X ${k.trees+4}.
#endif
float vn(vec2 p);
float gn(vec2 p);
#endif
`,Vn=`#ifdef BEACH
${An}
#endif
`,Hn=`#ifdef BEACH
// Gradient noise, about -0.7 to 0.7: unlike vn its slope is not zero at the lattice's nodes, so a
// bump made of it lights no regular grid of glints under a sharp highlight (the wet sand's). The
// quintic fade keeps the slope smooth across the cells' edges, which a bump would show as squares.
vec2 gg(vec2 i){float a=6.2832*vh(i);return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gg(i),f),dot(gg(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(gg(i+vec2(0,1)),f-vec2(0,1)),dot(gg(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
#endif
`,Un=`#ifdef BEACH
if(L<-6.5)${oe(zn)}
if(L<-5.5)${Ln(zn)}
if(L<-4.5)${jn(zn)}
#endif
`,Wn=`#ifdef BEACH
//ROCK
#endif
`,Gn=`#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${Fe}))<.005;if(bs)${Fn}
${Rn}if(abs(L-(${D}))<.001)${we}
//FOREST
if(abs(L-${p.GRATE}.)<.5)h*=4.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${k.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${xe}))<.005)${Te}
#endif
`,Kn=`#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${p.STEEL}.)<.5||abs(L-${p.METAL}.)<.5)R=vec2(${u});
if(abs(L-${p.GRATE}.)<.5)R=vec2(${i});
if(dm>0.)R=vec2(${ge});
#endif
`,qn=`#ifdef BEACH
${In}
${T}
c+=(step(abs(L-${p.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${p.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${p.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
#endif
`,Jn=e=>`vec3(${e.map(e=>J(e)).join(`,`)})`,Yn=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${Jn(e)}
#define SEA_DEEP ${Jn(t)}
#define SEA_TAKE ${Jn(n)}
`+(r?`#define TURF
#define TURF_RGB ${Jn(r.rgb)}
`:``),Xn=e=>e.open?.water===void 0?``:`#define WATERLINE ${J(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,Zn={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+Xn(e)+(e.cove?Yn(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:Bn,sky:Vn,noise:Hn,own:Un,rock:Wn,surface:Gn,spec:Kn,reflect:qn}},X=64,Qn=(e,n,r,[i,a,o],s,c,l)=>{let u={seams:F(128),marks:F(128),rust:F(128)};for(let t of e)I(u.seams,t,0,t,128,Ye,l+t);for(let e of n)I(u.seams,0,e,128,e,Ye,l+50+e);for(let e of r)for(let t of[-1,1]){let n=e+t*i*X;mt(u.seams,n,0,n,128,a*X,o*X,l+3*e+t)}for(let e=0;e<s.scratches;e++){let n=8+48*t(e,0,l+20)+64*(e&1),r=128*t(e,1,l+20),i=Math.PI/2+.8*(t(e,2,l+20)-.5),a=12+18*t(e,3,l+20);I(u.marks,n,r,n+Math.cos(i)*a,r+Math.sin(i)*a,et,l+30+e,P.scratch)}for(let n=0;n<s.chips;n++){let r=e[n%e.length]+(t(n,0,l+60)<.5?-1:1)*(2+1.5*t(n,1,l+60));ht(u.marks,r,128*t(n,2,l+60),1.6+1.4*t(n,3,l+60),l+61+n,P.chip)}for(let r=0;r<s.rust;r++){let i=n.length==0,a=i?e[r%e.length]+2*Math.cos(c):6+116*t(r,0,l+70),o=i?8+112*t(r,1,l+70):n[r%n.length]+2,s=Ke*X*(.6+.4*t(r,2,l+70));ft(u.rust,a,o,i?c:Math.PI/2,s,ot*X,$e,l+71+r)}return u},$n=e=>{let n={seams:F(128),marks:F(128),rust:F(128)};for(let r=0;r<8;r++){let i=r*16;I(n.seams,0,i+.7,128,i+.7,Pe,e+r);let a=(-128*t(r,0,8)%128+128)%128;for(let t of[a,a+64])I(n.seams,t+.5,i+1,t+.5,i+16,Pe,e+20+r+t,.8);for(let a=0;a<Ue;a++){let o=i+4+9*t(r,a,e+40),s=128*t(r,a+4,e+40),c=X*(.4+.7*t(r,a+8,e+40));I(n.marks,s,o,s+c,o+1.5*(t(r,a+12,e+40)-.5),dt,e+41+9*r+a,P.grain)}}for(let r=0;r<Be;r++){let i=Math.floor(4*t(r,0,e+80))*2+(r&1),a=10+108*t(r,1,e+80),o=i*16+8+.5;pt(n.marks,a,o,2,P.knot),tt.forEach((i,s)=>{let c=2*Math.PI*t(r,2+s,e+80);_t(n.marks,a,o,i*X,c,c+5,et,e+85+3*r+s,P.knot)})}return n},er=(e,t,{seams:n,marks:r,rust:i},a)=>{vt(e,t,i,P.rust,We,Ie,Me);for(let e=0;e<16384;e++)n.w[e]=Math.max(n.w[e]*a,r.w[e]);vt(e,t,n,1,gt,st,it)},tr=()=>{let e=le().slice();er(e,p.METAL,Qn([0,64],[0,64],[0,64],He,Le,0,901),P.plate);let t=[0,32,64,96].map(e=>e+.5);return er(e,p.STEEL,Qn(t,[],[t[0],t[2]],Oe,Ve,Je,951),P.steel),er(e,p.WOOD,$n(981),1),e},nr=[.36,.37,.38],rr=.18,ir={rgb:[.62,.45,.04],tip:.3},ar={half:.11,sides:8,e:.45},or={wide:1,front:-1,back:.45,mid:.5,skid:.18,stripes:5,node:.15,plate:.035,turn:.25},sr={long:1.3,gap:.06,chamfer:.05,wander:.16,profile:[[.28,-.25],[.28,.08],[.26,.13],[.21,.3],[.155,.93],[.135,.98],[.09,1]],cap:{half:.12,high:.035,lift:.01,sides:8,e:.4,inset:.12},steel:[.16,.17,.17]},cr={long:1,half:.27,sides:12,e:.3,bulge:.04,cloth:[.46,.42,.31],wander:.14,earth:[.24,.19,.12],steel:[.33,.34,.33],post:.03},lr={seawall:.4,casemate:.36,barrier:.46,tower:.4,wet:.9,panel:2.5,wallPanel:3},ur={n:16,e:.35},dr=[[-.62,-.6],[-.62,.5],[-.65,1.05],[-.73,1.55],[-.88,2],[-1.06,2.36],[-1.22,2.6],[-1.2,2.75],[-1.04,2.82],[.48,2.82],[.6,2.72],[.6,-.6]],fr=.8,pr=[.52,.48,.38],mr={rgb:[.24,.27,.16],long:1.6,high:1,cols:8,rows:4},hr=[.42,.43,.45],gr=[.03,.03,.035],Z={keep:.6,wide:[2.4,3.2],tall:[.7,1.05],wobble:.22,sides:6,sink:.12,top:[.19,.4,.08],mid:[.13,.31,.06]},Q={blades:13,root:.14,rise:[1.38,.22],arch:.55,long:[.7,.45],wide:.04,steps:3,dry:.22,rgb:[.3,.38,.16],tip:[.55,.58,.3],straw:[.66,.6,.38],fan:4,fanWide:.16},_r={x:-5.45,top:-1.6,width:4.4,height:6.05,reach:.55,layer:.03,behind:.05,lamp:at},vr=(e,n,r,i,a,o,s)=>{let c=e=>t(a,e,191);if(c(0)>=Z.keep)return;let l=o*(Z.wide[0]+(Z.wide[1]-Z.wide[0])*c(1))/2,u=o*(Z.tall[0]+(Z.tall[1]-Z.tall[0])*c(2)),d=Z.sides,f=2*Math.PI*c(3),p=.85+.3*c(4),m=(e,o)=>{let c=f+2*Math.PI*(e%d)/d,m=1+Z.wobble*(t(a,e%d+8,193)-.5)*2,[h,g]=o===0?[l*m,-Z.sink]:o===1?[.8*l*m,.6*u]:[0,u],[_,v]=[Math.cos(c),Math.sin(c)],[y,b,x]=o===2?[0,1,0]:[_*(o?.75:.5),o?.66:.87,v*(o?.75:.5)],S=o===0?s:(o===1?Z.mid:Z.top).map(e=>e*p);return[n+h*_,r+g,i+h*v,y,b,x,S[0],S[1],ee,S[2]]},h=(t,n,r)=>e.push(...t,...n,...r),g=m(0,2);for(let e=0;e<d;e++){let[t,n,r,i]=[m(e,0),m(e+1,0),m(e,1),m(e+1,1)];h(t,n,i),h(t,i,r),h(r,i,g)}},$=(e,t,n,r,i,a,o,s)=>{let c=1/Math.hypot(i,1.4,a);e.push(t,n,r,i*c,1.4*c,a*c,o[0]*s,o[1]*s,ee,o[2]*s)},yr=(e,n,r,i,a,o)=>{let s=e=>t(o,e,175);for(let n=0;n<Q.blades;n++){let s=e=>t(o,n*8+e,177),c=2*Math.PI*(n+.8*s(0))/Q.blades,[l,u]=[Math.cos(c),Math.sin(c)],d=Q.root*Math.sqrt(s(1)),[f,p,m]=[r+d*l,i,a+d*u],h=Q.rise[0]+Q.rise[1]*(s(2)-.5)-.25*(d/Q.root),g=Q.long[0]+Q.long[1]*s(3),_=s(4)<Q.dry,v=.82+.3*s(5),y=c+Math.PI/2+.6*(s(6)-.5),[b,x]=[Math.cos(y),Math.sin(y)],S=e=>_?Q.straw:Q.rgb.map((t,n)=>t+(Q.tip[n]-t)*e*e);for(let t=0;t<Q.steps;t++){let[n,r]=[t/Q.steps,(t+1)/Q.steps],i=h-Q.arch*r*r,a=g/Q.steps,[o,s,c]=[f+l*Math.cos(i)*a,p+Math.sin(i)*a,m+u*Math.cos(i)*a],[d,_]=[Q.wide*(1-n)**.8,Q.wide*(1-r)**.8],[y,C]=[l*Math.sin(i),u*Math.sin(i)],[w,T]=[S(n),S(r)],[E,D]=[v*(.6+.4*n),v*(.6+.4*r)];$(e,f-b*d,p,m-x*d,y,C,w,E),$(e,f+b*d,p,m+x*d,y,C,w,E),$(e,o+b*_,s,c+x*_,y,C,T,D),t<Q.steps-1&&($(e,f-b*d,p,m-x*d,y,C,w,E),$(e,o+b*_,s,c+x*_,y,C,T,D),$(e,o-b*_,s,c-x*_,y,C,T,D)),[f,p,m]=[o,s,c]}}for(let e=0;e<Q.fan;e++){let t=Math.PI*(e+.6*s(e))/Q.fan,[o,c]=[Math.cos(t),Math.sin(t)],l=.25*(s(10+e)-.5),u=(Q.long[0]+.5*Q.long[1])*(.75+.3*s(20+e)),d=Q.fanWide,f=.85+.25*s(30+e);$(n,r-o*d,i,a-c*d,0,0,Q.rgb,.65*f),$(n,r+o*d,i,a+c*d,0,0,Q.rgb,.65*f),$(n,r+o*l*u-c*.15*u,i+u,a+c*l*u+o*.15*u,0,0,Q.tip,f)}};export{Ot as $,W as A,Nt as B,wn as C,an as D,on as E,Yt as F,Pt as G,Bt as H,Jt as I,Dt as J,It as K,H as L,tn as M,en as N,sn as O,Xt as P,kt as Q,Vt as R,Tn as S,cn as T,Mt as U,Rt as V,Lt as W,Ct as X,B as Y,Et as Z,fr as _,_r as a,Zn as b,mr as c,dr as d,At as et,nr as f,hr as g,pr as h,ar as i,nn as j,rn as k,cr as l,ur as m,vr as n,yt as nt,lr as o,rr as p,Ft as q,sr as r,gr as s,yr as t,St as tt,ir as u,or as v,_n as w,vn as x,tr as y,zt as z};