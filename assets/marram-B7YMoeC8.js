import{$u as e,Bu as t,ET as n,Gf as r,Gu as i,Hb as a,Im as o,Ju as s,KC as c,Kf as l,Kg as u,Ku as d,LC as f,Qu as p,RC as m,Ru as h,Sd as g,Uu as _,V_ as v,Vb as y,Vu as b,Wf as x,Wu as S,Xu as C,Yu as w,_d as T,a_ as E,ad as ee,bd as te,dd as ne,dg as re,ew as D,fS as ie,fg as ae,gd as oe,gg as se,i_ as ce,id as le,ig as ue,ld as O,lg as de,mS as fe,md as pe,nd as me,od as he,pS as ge,pd as _e,pg as k,q_ as A,qu as ve,rd as ye,td as be,tw as j,ud as xe,vd as Se,xd as Ce,yS as we,yd as Te,zC as M,zu as Ee}from"./index-BQcVn1dS.js";import{a as De}from"./emit-Ldv0WcrI.js";import{$ as Oe,B as ke,E as Ae,F as je,G as Me,H as Ne,I as Pe,J as N,K as Fe,L as Ie,M as Le,N as Re,O as ze,Q as Be,R as Ve,S as He,U as Ue,V as We,W as Ge,Y as Ke,Z as qe,a as Je,c as Ye,et as Xe,g as Ze,h as Qe,i as $e,j as P,k as et,m as tt,nt,o as rt,p as it,q as at,r as F,s as ot,tt as st,u as ct,v as lt,x as ut}from"./data-DTDSlywx.js";import{a as I,d as dt,i as ft,l as pt,n as mt,p as ht,s as L,t as gt,u as _t}from"./stroke-SYqc7E9P.js";var vt=`{vec3 gn=normalize(N);float gp=max(length(dFdx(P)),length(dFdy(P)));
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
t.rgb=gc;t.a=.5+.25*(g2-.5)+.08*gu-.3*ck+.05*lc;}`,[yt,bt]=[[.75,.04,.03],[.9,.6,.05]],R=(e,t,n,r,i,a)=>{for(let o of[t,n,r])e.push(o[0],o[1],o[2],i[0],i[1],i[2],a[0],a[1],-1,a[2])},xt=(e,t,n,r,i,a)=>{let o=e=>m(i,e,91),s=2+Math.floor(3*o(0)),c=.8+.4*o(1),l=yt.map((e,t)=>e*c*(t?1+.5*o(2):1));if(a&&o(5)<.5){let[e,i,o]=[.11+.02*s,n+1.6,[0,1,0]],c=l.map(e=>.7*e);R(a,[t-e,i,r],[t+e,i,r],[t,i+.2,r],o,c),R(a,[t,i,r-e],[t,i,r+e],[t,i+.2,r],o,c)}for(let i=0;i<s;i++){let a=u*(i/s+.3*o(3+i)),c=[t+.5*o(10+i)*Math.cos(a),n+1.55+.35*o(20+i),r+.5*o(10+i)*Math.sin(a)],d=.16+.1*o(30+i),[f,p]=[.4*(o(40+i)-.5),.4*(o(50+i)-.5)],m=(e,t)=>c[1]+f*e+p*t,h=Math.hypot(f,1,p),g=[-f/h,1/h,-p/h];for(let t=0;t<5;t++){let[n,r]=[u*t/5+a,u*(t+.5)/5+a],i=[c[0]+d*Math.cos(r),0,c[2]+d*Math.sin(r)];i[1]=m(i[0]-c[0],i[2]-c[2])+.02;let o=e=>{let t=[c[0]+.55*d*Math.cos(e),0,c[2]+.55*d*Math.sin(e)];return t[1]=m(t[0]-c[0],t[2]-c[2]),t};R(e,c,o(n),i,g,l),R(e,c,i,o(n+u/5),g,l)}let _=.3*d;R(e,[c[0]+_,c[1]+.015,c[2]],[c[0]-_/2,c[1]+.015,c[2]+_*.87],[c[0]-_/2,c[1]+.015,c[2]-_*.87],g,bt)}},[z,St,B]=[D.trees+5,70,14],[V,Ct]=[z-B-80,u/4*B],wt=2*(V+Ct)+250+2*(St-B),[H,Tt]=[[.2,.13,.06],[.05,.045,.04]],Et=e=>{for(let t=0;t<e.length;t+=10){let n=ge(e[t],e[t+2],1.3);if(n>0){let[r,i,a]=[Math.min(2*n,1),1-Math.max(2*n-1.2,0),4*e[t+7]];for(let n=0;n<3;n++){let o=t+(n<2?6+n:9);e[o]=(e[o]+(H[n]*a-e[o])*r)*i}}}},Dt=e=>{if(e>wt/2){let[t,n,r,i]=Dt(wt-e);return[t,250-n,r,-i]}let[t,n]=[(e-V)/B,B-St];return e<V?[80+e,-St,0,-1]:e<V+Ct?[z-B+B*Math.sin(t),n-B*Math.cos(t),Math.sin(t),-Math.cos(t)]:[z,n+e-V-Ct,1,0]},Ot=(e,t)=>{let[n,r,i,a]=Dt(e),o=t+ie*i*we(r);return[n+i*o,r+a*o,fe(n)]},kt=[[1,0,0],[0,0,1],[0,1,0]],At=[0,.4,.8,1.2,1.7,2.3,3,3.7,4.5,5.5,6.5,7.7,9,10.2,11.5,12.8,14.2,15.6,17,18.5,20,21.6,23.2,25,27,29,31.5,34,37,40,44,49,57,65,76,88,104,120],jt=-c-.2,Mt=1.6,Nt=.5,Pt=[.55,.85,.25],Ft=[.2,.08],It=.12,Lt=[.3,.7,1.3,2.2,3.5],Rt=[.3,.5],zt=[.4,.33,.24],Bt=[.3,.2,.08],U=[[.16,.34,.07],[.1,.26,.06],[.22,.29,.08]],Vt=(e,t)=>ne(de(e,t),he),Ht=[5,7,9].map(e=>Vt(k([[.9,0],[1.1,1]],e),[1,1,1])),Ut=[k([[0,-1],[1,0],[0,1]],4),k([[0,-1],[.85,-.45],[.9,.35],[0,1]],5)].map(e=>de(e,[1,1,1])),Wt=(e,t,n,r,i,a,o,[s,c,l])=>{let[u,d]=[Math.cos(n),Math.sin(n)],[f,p,m]=t;for(let t=0;t<o;t++){let n=(t+.5)/o,h=Math.max(r-2.1*n,-1.45),[g,_]=[Math.cos(h)*i/o,Math.sin(h)*i/o],[v,y,b]=[f+u*g,p+_,m+d*g],x=a*(.3+2.8*n*(1-n));for(let t of[-x,x]){let n=(f+v)/2+.4*u*g-d*t,r=(p+y)/2+.4*_-.45*x,i=(m+b)/2+.4*d*g+u*t,a=_*(i-m)-d*g*(r-p),o=d*g*(n-f)-u*g*(i-m),h=u*g*(r-p)-_*(n-f),S=(o<0?-1:1)/(Math.hypot(a,o,h)||1);[a,o,h]=[a*S,o*S+.6,h*S];let C=1/Math.hypot(a,o,h);e.push(f,p,m,a*C,o*C,h*C,s*.6,c*.6,O,l*.6),e.push(v,y,b,a*C,o*C,h*C,s*.6,c*.6,O,l*.6),e.push(n,r,i,a*C,o*C,h*C,s,c,O,l)}[f,p,m]=[v,y,b]}},Gt=(e,t,n,r,i,a,o,s,c,l=o,d=1)=>{let f=e=>m(a,e,77),p=(8+5*f(1)+(2-o))*d,h=[3,6,8][l],g=l?Array.from({length:h+1},(e,t)=>t/h):[0,.12,.7,1],_=e=>[t+s*e*e,n+p*e,r+c*e*e],v=(t,n)=>{for(let r=t;r<e.length;r+=10){let t=n(e.slice(r,r+3));for(let n of[6,7,9])e[r+n]*=t}},y=e=>.5+.5*A(Math.hypot(e[0]-b[0],e[1]-b[1],e[2]-b[2])/2.4),b=_(1),x=e.length;for(let t=0;t<h;t++){let n=g[t],r=i*(.62+.38*(1-n)*(1-n)),a=t%2?.8:1;ae(e,Ht[l],_(n),_(g[t+1]),[1,0,0],1,r,zt.map(e=>e*a))}v(x,e=>{let t=(e[1]-n)/p;return(.5+.5*A(t/.1))*(1-.45*A((t-.7)/.3))});let S=e.length,C=[8,10,12][l];for(let t=0;t<C;t++)Wt(e,b,u*(t+.6*f(10+t))/C,[1.15,.55,-.05][t%3]+.3*f(30+t),(3.8+f(50+t)+(2-o)*.3)*(.3+.7*d),.75*(.8+(2-o)*.15)*(.6+.4*d),[4,6,10][l],U[t%3]);for(let t=0;l>1&&t<1+Math.floor(2*f(80));t++)Wt(e,b,u*f(81+t),-.9,3+f(83+t),.6,5,H.map(e=>e*2.2));for(let t=0;l>1&&t<5;t++){let n=u*(t/3+f(70));re(e,Ut[0],[b[0]+.24*Math.cos(n),b[1]-.3,b[2]+.24*Math.sin(n)],kt,[0,0,0],.17,Bt)}v(S,y)},Kt=(e,t,n,r,i,a,o)=>{let s=e=>m(i,e,79),c=n+.1+.3*a,l=a?.9:.45;for(let n=0;n<o;n++){let i=u*(n+s(n))/o,d=(a?1.3:1.38)+.3*s(10+n),f=a?2.3*(1.1+.5*s(20+n)):2.5+1.1*s(20+n),[p,m,h,g]=[0,0,0,0];for(let e=0;e<6;e++){let t=Math.max(d-2.1*(e+.5)/6,-1.45);p+=Math.cos(t)*f/6,m+=Math.sin(t)*f/6,e===2&&([h,g]=[p,m])}let[_,v]=[Math.cos(i),Math.sin(i)],[y,b,x]=U[(n+a)%2],S=(t,n,r,i,a)=>{let o=1/Math.hypot(1-i,i);e.push(t,n,r,_*(1-i)*o,i*o,v*(1-i)*o,y*a,b*a,O,x*a)},C=(e,n)=>S(t+_*h-v*l*e,c+g,r+v*h+_*l*e,n,.85);S(t,c,r,.8,.4),C(1,.8),C(-1,.8),C(1,.6),C(-1,.6),S(t+_*p,c+m,r+v*p,.6,1)}},qt=(e,t,n,r,i,a,o=a?7:12,s=a?8:7,c)=>{let l=e=>m(i,e,79),d=e.length;c&&Kt(c,t,n,r,i,a,a?3:Math.ceil(o/2)+1);for(let i=0;i<o;i++)Wt(e,[t,n+.1+.3*a,r],u*(i+l(i))/o,(a?1.3:1.38)+.3*l(10+i),a?2.3*(1.1+.5*l(20+i)):2.5+1.1*l(20+i),a?.45:.36,s,U[(i+a)%2]);for(let i=d;i<e.length;i+=10){let o=.45+.55*A(Math.hypot(e[i]-t,e[i+1]-n,e[i+2]-r)/(1.9+.2*a));for(let t of[6,7,9])e[i+t]*=o}},Jt=(e,t,n,r,i,[a,o],s=1)=>{let c=(e,n)=>((e-t)*a+(n-r)*o)/(Math.hypot(e-t,n-r)||1),l=e=>m(i,e,83),[u,d,f]=[(.95+.3*l(0))*s,(.55+.25*l(1))*s,1.6*l(2)],p=[];for(let e=0;e<8;e++){let i=f+Math.PI/2*(e%4)+.5*(l(10+e)-.5),a=(e<4?u:.6*u)*(.8+.4*l(20+e));p.push([t+a*Math.cos(i),e<4?n-.15:n+d*(.8+.4*l(30+e)),r+a*Math.sin(i)])}let[h,g,_]=U[1],v=(n,i,a,o)=>{let[s,c,l]=[p[n],p[i],p[a]],[u,d,f]=[c[0]-s[0],c[1]-s[1],c[2]-s[2]],[m,v,y]=[l[0]-s[0],l[1]-s[1],l[2]-s[2]],[b,x,S]=[d*y-f*v,f*m-u*y,u*v-d*m],C=(b*(s[0]+c[0]+l[0]-3*t)+S*(s[2]+c[2]+l[2]-3*r)+x<0?-1:1)/(Math.hypot(b,x,S)||1);[b,x,S]=[b*C,x*C+.5,S*C];let w=1/Math.hypot(b,x,S);for(let t of[n,i,a]){let n=o*(t<4?.7:1);e.push(p[t][0],p[t][1],p[t][2],b*w,x*w,S*w,h*n,g*n,xe,_*n)}};v(4,5,6,.7),v(4,6,7,.64);for(let e=0;e<4;e++){let t=(e+1)%4,n=.45+.13*l(40+e);c((p[e][0]+p[t][0])/2,(p[e][2]+p[t][2])/2)<-.35||(v(e,t,4+t,n),v(e,4+t,4+e,n*.94))}for(let n=0;n<12;n++){let i=4+(n+1)%4,a=n<8?p[n]:p[n-4].map((e,t)=>(e+p[i][t])/2);if(c(a[0],a[2])<-.1)continue;let o=Math.atan2(a[2]-r,a[0]-t)+.8*(l(50+n)-.5),[s,u]=[[.45,.75,1.1][n>>2]+.3*(l(62+n)-.5),.85+.45*l(74+n)],[d,f,m]=[Math.cos(o),Math.sin(o),.3+.1*l(86+n)],v=[a[0]+d*u*Math.cos(s),a[1]+u*Math.sin(s),a[2]+f*u*Math.cos(s)],y=1/Math.hypot(.5,1),b=.8+.3*l(98+n);for(let[t,n]of[[[a[0]+f*m,a[1],a[2]-d*m],.55],[[a[0]-f*m,a[1],a[2]+d*m],.55],[v,1]]){let r=n*b;e.push(t[0],t[1],t[2],d*.5*y,y,f*.5*y,h*r,g*r,O,_*r)}}},Yt=.28,W=(e,t,n)=>(e*2+ +t)*4+n,Xt=Array.from({length:24},(e,t)=>{let n=t%4;return W(2-Math.floor(t/4)%3,t>=12,n)}),Zt=e=>7e3+13*e,Qt=(e,t)=>8+5*m(e,1,77)+(2-t),$t=()=>{let[e,t,n,r]=[[],[],[],[]];return{add:(i,a,o,s,c,l,d,f,p=1)=>{let h=Math.abs(Math.floor(c))%4,g=Qt(Zt(h),l),_=Qt(c,l)*p,v=ge(i+d,o+f,1.3);e.push(i,a,o,u*m(c,90,77),_/g,d,f,.3+.7*p,s/Yt,v,u*m(c,91,77),g,1,0,0,0),t.push(i+.5*d,a+.5*_,o+.5*f,.5*_+5*(.3+.7*p)),n.push(W(l,!1,h)),r.push(W(l,!0,h))},done:()=>{let i=[],a=[];for(let e=0;e<3;e++)for(let t of[!1,!0])for(let n=0;n<4;n++){let r=i.length/10;Gt(i,0,0,0,Yt,Zt(n),e,0,0,t?0:Math.max(e,1)),a[W(e,t,n)*2]=r,a[W(e,t,n)*2+1]=i.length/10-r}return{mesh:i,ranges:a,inst:e,sphere:t,near:n,far:r,order:Xt}}}},en=(e,t,r,i,a,[o,s])=>{let c=Math.min(i,...r.map((e,n)=>(e-t[n])/3)),l=(e,n)=>[0,1,2].map(i=>{let a=e>>i&1,o=a?r[i]:t[i];return i===n?o:o+(a?-c:c)}),u=(e,t)=>se([0,1,2].map(n=>t>>n&1?e>>n&1?1:-1:0)),d=(r,i)=>{i[1]<-.5||De(r,()=>i,c=>{let l=r[c],u=lt+(1-lt)*A((l[1]-t[1]-.5)/1.5);e.push(...l,...i,Ne-100*o,s,n.ROCK,a*u)})};for(let e=0;e<3;e++){let[t,n]=[1<<(e+1)%3,1<<(e+2)%3];for(let r of[0,1<<e])d([r,r|t,r|t|n,r|n].map(t=>l(t,e)),u(r,1<<e));let[r,i]=[(e+1)%3,(e+2)%3];for(let a of[0,t,n,t|n])d([l(a,r),l(a,i),l(a|1<<e,i),l(a|1<<e,r)],u(a,t|n))}for(let e=0;e<8;e++){let t=[l(e,0),l(e,1),l(e,2)];d([t[0],t[1],t[2],t[2]],u(e,7))}},tn=e=>{let[t,n,r]=e??[.64,.59,.48],i=(t+n+r)/3;return{warm:Math.min(Math.max((t-r)/.3,0),.99),dark:.75+.4*Math.min(i/.6,1)}},nn=e=>{let t=[],{warm:n,dark:r}=tn(e?.sand?.[0]),i=e=>e.map(e=>e.toFixed(4)).join(),a=new Set((e?.terraces??[]).map(i));return(e?.ruins??[]).forEach((e,o)=>{let[s,c,l,u,d,f]=e;if(!a.has(i(e))){let e=r*(Ke[0]+(Ke[1]-Ke[0])*m(o,3,47));en(t,[s,c,l],[u,d,f],Ye,e,[n,m(o,4,47)]);return}let p=r*st.shade*(.95+.1*m(o,3,48)),{rim:h,out:g,bevel:_,moss:v}=st;en(t,[s,c,l],[u,d-h,f],Ye,p,[n,0]),en(t,[s-g,d-h,l-g],[u+g,d,f+g],_,p*1.12,[n,v*(.8+.4*m(o,4,48))])}),t},rn=`bool tk=abs(c.z-(${he}))<.0008;float hv=Pc.w,H=hv*Pb.x;vec3 q=p;
if(tk){q.xz*=Pc.x;q.y*=Pb.x;}else{q.y-=hv;q*=Pb.w;q.y+=H;}
float cs=cos(Pa.w),sn=sin(Pa.w);q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z);
float t=tk?clamp(q.y/H,0.,1.):1.,ph=Pc.z;
q.xz+=(Pb.yz+vec2(sin(T*.8+ph),sin(T*.63+ph*1.3))*.012*H)*t*t;
if(!tk){float e=length(p-vec3(0,hv,0));q.y+=.05*e*sin(T*2.3+ph+e);}
P=Pa.xyz+q;N=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);Rp=P;Wa=0.;C=c;
float b=Pc.y;if(b>0.){float k=min(2.*b,1.),f=1.-max(2.*b-1.2,0.),g=4.*c.y;C.xyw=(c.xyw+(vec3(${H.join(`,`)})*g-c.xyw)*k)*f;}
Lb=vec3(-1);Lp=p+vec3(0,2.*ph,0);`,an=`if(Lb.x>=0.&&abs(C.z-(${O}))<.0003&&dot(P-E,P-E)<144.){float t=Lb.z,s=Lb.x+Lb.y,x=s>1e-4?(Lb.y-Lb.x)/s*(1.-t):0.,y=t-.38;if(x*x*4.+y*y*2.6>1.)discard;}`,on=`
#ifdef FADE
if(abs(L-(${he}))<.0008){float kr=1.-smoothstep(.3,1.,pw*14.);if(kr>0.){float kn=1.-smoothstep(.3,1.,pw*38.),kf=1.-smoothstep(.3,1.,pw*55.),a=kn>0.?vn(vec2((Lp.x+Lp.z)*18.,Lp.y*.6)):.5,b=kf>0.?.5+.5*sin((Lp.x*.8-Lp.z)*110.+a*6.):.5,r=.5+.5*sin(Lp.y*28.+3.*kn*(a-.5)),fb=.6*a+.4*b;c*=mix(1.,.7+.6*fb,kn)*(1.-.3*kr*smoothstep(.5,.95,r));h+=kn*.015*fb-kr*.02*r;}}
#endif
`,sn=`
#ifdef FADE
if(Lb.x>=0.&&abs(L-(${O}))<.0003){float kv=(1.-smoothstep(.3,.9,pw*25.))*(1.-smoothstep(8.,12.,length(P-E)));if(kv>0.){float t=Lb.z,x=abs(Lb.y-Lb.x),v=abs(fract(t*9.-x*7.)*2.-1.),y=t-.38,r=x*x*4.+y*y*2.6;c*=mix(1.,(.8+.16*v+.12*smoothstep(.85,1.,v))*(1.-.3*r*r),kv);c=mix(c,c*1.35+vec3(.02,.02,.008),kv*(1.-smoothstep(.006,.026,x)));}}
#endif
`,cn=`#version 300 es
#define FADE
#define BEACH
${_}${o}${h}${i}${t}
${be}#ifdef VISION
${le}#endif
${Ce}void main(){
${g}if(dz())discard;
float L=C.z,s=0.,g=0.,kb=0.,h=0.,pw=max(length(dFdx(P)),length(dFdy(P)));vec3 c=C.xyw,n=normalize(N),m=n,w=n,y=vec3(1),sw=y,V=normalize(E-P);
//FOREST
${ye}
${e}
${me}
${S}
c=c*e(l)+e(sp*R.x);
${ve}${Ee},ht=0.;float xr=0.;vec3 fc=F.rgb;
${ee}o=vec4(${b},1);
${s}}`,G={x:700,z:125,top:400,rim:75},K=[0,20,38,52,62,70,75,81,90,102,117,134,154,176,200,226,255,286,320,356,394,434,476,520,566,614,664,716,770],ln=2.25,q={x:G.x-170,z:G.z-300,top:220,foot:300},un=(e,t,n)=>{let r=(r,i)=>1-Math.abs(2*f(e*r+n/500,t*r+n/700,i)-1);return Math.min((.65*r(11,31)+.35*r(27,32))**1.5*1.25,1)},dn=(e,t)=>f(Math.cos(e)*1.6+5,Math.sin(e)*1.6+5,t),fn=e=>Math.exp(-((Math.atan2(Math.sin(e-ln),Math.cos(e-ln))/.38)**2)),pn=Math.atan2(q.z-G.z,q.x-G.x),mn=e=>{let t=560+240*dn(e,41)+160*Math.max(Math.cos(e-pn),0)**2,n=Math.cos(e);return n<0?Math.min(t,(G.x-192)/-n):t},hn=(e,t)=>{let{top:n,rim:r}=G,[i,a]=[Math.cos(t),Math.sin(t)],o=fn(t),s=n+70*(dn(t,42)-.5)-95*o,c=mn(t),l=1.5+.9*dn(t,43),u=n-85,d;if(e<=r)d=u+(Math.max(s,u+4)-u)*A((e-30)/(r-30));else{let t=Math.max((c-e)/(c-r),0),n=95*o*(1-A((e-r)/260));d=((s+n)*t**l-n*t)*(1+.16*(un(i,a,e)-.5)*A((e-r)/40)*(1-.6*A((e-420)/200)))+14*(f((G.x+i*e)/90,(G.z+a*e)/90,33)-.5)*A(1-t)*A(6*t)}let[p,m]=[G.x+i*e,G.z+a*e],h=Math.hypot(p-q.x,m-q.z)/q.foot,g=q.top*Math.max(1-h,0)**1.6*(.9+.2*f(p/60,m/60,44))-25*Math.exp(-((h/.12)**2)),_=Math.max(Math.min(30,d,g),.001),v=Math.max(_-Math.abs(d-g),0)/_;return Math.max(d,g)+v*v*_/4},gn=(e,t,n,r)=>{let i=n/G.top,a=f(e/40,t/40,34),o=i+.12*(a-.5),s=[.025,.07,.03],c=[.09,.1,.05],l=[.075,.065,.06],u=[.06,.035,.03],d=v(s,c,A((o-.28)/.14));d=v(d,l,A((o-.42-.12*r)/.1)),d=v(d,u,A((o-.9)/.08));let p=.45+.9*r+.2*(a-.5);return d.map(e=>e*p)},_n=()=>{let e=K.length,t=new Float64Array(e*96*4);for(let n=0;n<e;n++)for(let r=0;r<96;r++){let i=r/96*u,[a,o]=[G.rim,K[e-1]],s=K[n]<=a?K[n]:a+(mn(i)-a)*(K[n]-a)/(o-a),c=(n*96+r)*4;t[c]=G.x+Math.cos(i)*s,t[c+1]=hn(s,i),t[c+2]=G.z+Math.sin(i)*s,t[c+3]=un(Math.cos(i),Math.sin(i),s)}let n=(e,t)=>(e*96+(t+96)%96)*4,r=(r,i)=>{let[a,o]=[n(r,i-1),n(r,i+1)],[s,c]=[n(Math.max(r-1,0),i),n(Math.min(r+1,e-1),i)],l=[t[o]-t[a],t[o+1]-t[a+1],t[o+2]-t[a+2]],u=[t[c]-t[s],t[c+1]-t[s+1],t[c+2]-t[s+2]],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]];d[1]<0&&(d=d.map(e=>-e));let f=Math.hypot(d[0],d[1],d[2])||1;return r?d.map(e=>e/f):[0,1,0]},i=(e,i,a)=>{let o=n(i,a),[s,c,l]=[t[o],t[o+1],t[o+2]],u=gn(s,l,c,t[o+3]);e.push(s,c,l,...r(i,a),u[0],u[1],-1,u[2])},a=[];for(let t=0;t<e-1;t++)for(let e=0;e<96;e++)i(a,t,e),i(a,t+1,e),i(a,t+1,e+1),i(a,t,e),i(a,t+1,e+1),i(a,t,e+1);return a},vn=e=>{let[t,n,r,i]=[28,D.sea-840,125,560],a=e=>{let n=e/t;return 70*(4*n*(1-n))**.7*(.45+.75*f(n*5,3,9))},o=(e,o)=>[n-60*o,o?a(e):D.water-1,r+(e/t-.5)*i,.6,.8,0,Ae[0],Ae[1],-1,Ae[2]];for(let n=0;n<t;n++)e.push(...o(n,0),...o(n+1,0),...o(n+1,1),...o(n,0),...o(n+1,1),...o(n,1))},yn=de(k([[0,-1],[1,0],[0,1]],4),[1,1,1]),bn=(e,t)=>{let[n,r]=[D.shore+4,j.sections[2][1]];for(let i=0;i<Re;i++){let a=e=>m(i,e,31),[o,s]=[n+(r-n)*a(1),3+(Xe-3)*a(2)*a(2)];if(s<j.r+1.5&&j.sections.some(([e,t])=>o>e&&o<t))continue;let[c,l,u]=[125+(a(3)<.5?s:-s),.12+.3*a(4)*a(4),.03+.04*a(5)];re(e,yn,[o,t(o,c)+.2*l,c],ue(7*a(5),0),[0,0,0],[l*(.6+a(6)),.7*l,l],[u,u,u])}},xn=(e,t,[n,r,i,a],[o,s,c,l])=>{let u=o>=i||c<=n||s>=a||l<=r?[[n,r,i,a]]:[[n,r,o,a],[c,r,i,a],[Math.max(o,n),r,Math.min(c,i),s],[Math.max(o,n),l,Math.min(c,i),a]];for(let[n,r,i,a]of u)if(i>n&&a>r){let o=(e,n)=>[e,t[1],n,...t.slice(3)],[s,c,l,u]=[o(n,r),o(i,r),o(i,a),o(n,a)];e.push(...s,...l,...c,...s,...u,...l)}},Sn=new WeakMap,Cn=e=>{let t=Sn.get(e);if(t)return t;let n=e.relief&&a(e.relief),[r,i,o,s,c]=n?[n.x0,n.z0,n.cell,n.nx,n.nz]:[D.sea,0,10,(D.east-D.sea)/10+1,26],[l,u]=e.cove?.sand??[je,Le],d=We.length,p=(e,t)=>[...We.map(t=>e-t).reverse(),...Array.from({length:t},(t,n)=>e+n*o),...We.map(n=>e+(t-1)*o+n)],[m,h]=[p(r,s),p(i,c)],[g,_]=[m.length,h.length],v=new Float64Array(g*_);for(let e=0;e<_;e++)for(let t=0;t<g;t++){let[i,a]=[M(t-d,0,s-1),M(e-d,0,c-1)],l=n?n.h[i+a*s]:D.water+(r+i*o-D.shore)*.1;v[t+e*g]=Math.max(l-Ze*Math.max(r-m[t],0),tt)}let b=(e,t)=>v[M(e,0,g-1)+M(t,0,_-1)*g],x=[],S=[];for(let t=0;t<_;t++)for(let r=0;r<g;r++){let[i,a,o]=[m[r],h[t],b(r,t)],[s,c]=[Math.max(r-1,0),Math.min(r+1,g-1)],[d,p]=[Math.max(t-1,0),Math.min(t+1,_-1)],v=n?se([(b(s,t)-b(c,t))/(m[c]-m[s]),1,(b(r,d)-b(r,p))/(h[p]-h[d])]):[0,1,0],y=.92+.16*f(i/11,a/11,5),C=M((i-(e.cove?.litter??D.trees+2))/14,0,1),w=l.map((e,t)=>(e+(u[t]-e)*C)*y),T=e.cove?.turf,E=T&&n?T.at(i,a):0;x.push([i,n?o:D.water-.02,a,...v,w[0],w[1],N+nt*E,w[2]]),S.push([i,D.water+P,a,0,1,0,D.water+P-o,0,-5,0])}let C=[[],[]],w=n?.hole??[0,0,0,0],T=e.station?.hatch;for(let e=0;e<_-1;e++)for(let t=0;t<g-1;t++){let[n,r,i,a]=[t+e*g,t+1+e*g,t+1+(e+1)*g,t+(e+1)*g];m[t]>=w[0]&&m[t+1]<=w[2]&&h[e]>=w[1]&&h[e+1]<=w[3]?T&&xn(C[0],x[n],[m[t],h[e],m[t+1],h[e+1]],T):C[0].push(...x[n],...x[i],...x[r],...x[n],...x[a],...x[i]),Math.min(v[n],v[r],v[i],v[a])<D.water+.05&&C[1].push(...S[n],...S[i],...S[r],...S[n],...S[a],...S[i])}if(vn(C[0]),n&&!e.cove){let e={relief:n};bn(C[0],(t,n)=>y(e,t,n))}return Sn.set(e,C),C},wn=e=>Cn(e)[0],Tn=e=>Cn(e)[1],J=e=>{let t=String(+e.toPrecision(7));return/[.e]/.test(t)?t:`${t}.`},En=Array.from({length:7},(e,t)=>{let[n,r]=[.6*Math.exp(.66*t),(t-2)*.8];return{k:n,dx:Math.cos(r),dz:Math.sin(r),speed:Math.sqrt(n)*1.3,phase:r*5}}),Dn=({k:e,dx:t,dz:n,speed:r,phase:i},a)=>`gd+=vec2(${J(t)},${J(n)})*cos(dot(vec2(${J(e*t)},${J(e*n)}),w)-T*${J(r)}${i<0?``:`+`}${J(i)})*(1.-smoothstep(.15,.6,${J(e)}*pf))*${a};`,On=(e,t,n)=>`vec2 w=${e}+1.5*vn(${e}*.09+T*.04),gd=vec2(0);
${En.slice(0,5).map(e=>Dn(e,`.055`)).join(``)}
${t===null?``:`if(${t}<18.){float m=.04-.04*smoothstep(6.,18.,${t});${En.slice(5).map(e=>Dn(e,`m`)).join(``)}}
`}gd*=.35+.65*smoothstep(0.,.6,${n});`,kn=`${P}+${P}*sin(T*.55+q.y*.13+4.*vn(q*.05))`,An=`if(d.y>0.){vec2 q=d.xz/(d.y+.1)*2.+T*.003;float f=vn(q)+.5*vn(q*2.3+5.)+.25*vn(q*5.1);
f=smoothstep(1.05,1.4,f)*smoothstep(0.,.05,d.y)*(1.-smoothstep(.12,.4,d.y));
s=mix(s,vec3(1.22,1.2,1.17)*(.8+.3*max(dot(d,O),0.)),f*.9);}`,jn=e=>`{vec2 q=P.xz;float d=C.x-(${kn});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${e},fo;vec3 V=(E-P)/ds;
${On(`q`,`ds`,`d`)}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${C}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07));
fo=smoothstep(.03+.06*fn,0.,d)+smoothstep(.3,.55,fn+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.4,d));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${d}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
float sv=mix(texture(D,vec4(sq.xy,0,sq.z-.0004)),1.,smoothstep(.8,1.,max(max(abs(sq.x-.5),abs(sq.y-.5)),abs(sq.z-.5))*2.));
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.25;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.18))*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+(min(K1(r,0.),1.)+sv*X*.7*pow(max(dot(n,nz(O+V)),0.),600.))*fr)*(1.-fo)+fo*.9*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`,[Mn,Nn]=ke.FADE,Pn=`if(y<.42){wl=${P}-(${kn});dp=wl-y;
if(dp>0.&&dp<${J(Nn)}&&pw<.1){float pf=pw,rh=min(dp,${J(ke.HOLD)})*(1.-smoothstep(${J(Mn)},${J(Nn)},dp))*(1.-smoothstep(.05,.1,pw));vec3 rv=normalize(E-P);
vec2 sq=q+rv.xz*dp/max(rv.y,.2);${On(`sq`,null,`dp`)}
q-=gd*${J(ke.BEND)}*rh;}}`,Y=[(j.sections[1][0]+j.sections[1][1])/2,j.sections[2][1]-2],Fn=`{vec2 q=P.xz;float y=P.y-WATERLINE,f1=1.-smoothstep(.3,1.,pw*9.),f2=1.-smoothstep(.3,1.,pw*2.5),wl=0.,dp=0.;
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
}`,In=`c+=bw*min(k,1.)*(.02+.3*fr);c*=1.+lc*sv*${ct};`,Ln=e=>`{vec3 V=E-P,n=normalize(N),q=P*.27-T*vec3(.2,.45,0);
float ds=max(length(V),1e-3),a=abs(dot(n,V/ds)),h=clamp(C.x,0.,1.),l=.5+.5*dot(n,O),f;
if(C.w>.5){q=P*vec3(1.6,.7,1.6)-vec3(0,T*2.6,0);f=a*a*smoothstep(h,h+.5,vn3(q+C.y)+.5*vn3(q*2.1)-.1);
${w}o=vec4(mix(vec3(2.4,.4,.04),vec3(3.4,2.2,.7),f*(1.-h))*f*(1.-(${e})),0);return;}
f=vn3(q+C.y)+.5*vn3(q*2.4+7.);
a*=a*smoothstep(.3-.3*exp(-h*9.),.95,f)*(1.-h)*smoothstep(.5,3.,ds);
vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.085,.08)+.2*h,l*l*(.5+.5*f))*(H[0]+X)
+vec3(1.6,.45,.05)*exp(-h*22.)*f;
${p}c=mix(c,F.rgb,${e});if(Vn>0)c=hv(c);o=vec4(c*a,a);return;}`,Rn=`#ifdef TURF
if(bs&&L>${J(N+nt*.02)}){vec2 tq=P.xz;float tg=clamp((L-(${J(N)}))/${J(nt)},0.,1.),
tn=(1.-smoothstep(.4,1.,pw*14.))*(vn(tq*5.3+9.)-.5),
te=tg+.4*(vn(tq*.42)-.5)+.26*(vn(tq*1.6+4.)-.5)+.2*(vn(tq*3.4+6.)-.5)+.22*tn,tm=smoothstep(.2,.8,te);
if(tm>0.){float pa=vn(tq*.23+2.),cl=vn(tq*1.9+7.),tb=pw*38.<1.?(1.-smoothstep(.4,1.,pw*38.))*gn(mat2(.9,.42,-.42,.9)*tq*vec2(5.,19.)):0.;
vec3 tc=TURF_RGB*(.8+.45*pa)*(.82+.32*cl)*vec3(1.+.3*smoothstep(.55,.85,pa),1.+.08*smoothstep(.55,.85,pa),.9)*(1.+.55*tb);
c=mix(c,tc,tm*(1.-.6*smoothstep(.75,.3,te+.3*tn)));h+=tm*(.035*gn(tq*2.7+1.)+.02*tb);}}
#endif
`,zn=`1.-exp(-F.a*ds*(1.+${ce}*exp(${E}*(U-E.y))))`,Bn=`#ifdef BEACH
#ifndef SEA_NEAR
#define SEA_NEAR vec3(.02,.42,.5)
#define SEA_DEEP vec3(.004,.09,.3)
#define SEA_TAKE vec3(.42,.07,.055)
#endif
#ifndef WATERLINE
#define WATERLINE ${D.water}.
#define LITTER_X ${D.trees+4}.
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
if(L<-6.5)${pe(zn)}
if(L<-5.5)${Ln(zn)}
if(L<-4.5)${jn(zn)}
#endif
`,Wn=`#ifdef BEACH
//ROCK
#endif
`,Gn=`#ifdef BEACH
float bw=0.,hk=0.,lc=0.;bool bs=abs(L-(${N}))<.005;if(bs)${Fn}
${Rn}if(abs(L-(${Te}))<.001)${te}
//FOREST
if(abs(L-${n.GRATE}.)<.5)h*=4.;
#ifdef PRINTS
if(bs){float pr=smoothstep(.1,.45,P.y-${D.water}.);h+=prh*pr;c*=1.-.38*prk*pr;}
#endif
if(abs(L-(${T}))<.005)${Se}
#endif
`,Kn=`#ifdef BEACH
if(bs)R=mix(vec2(.03,10.),vec2(.16,60.),bw);
if(hk>0.)R=vec2(.7*hk,260.);
if(abs(L-${n.STEEL}.)<.5||abs(L-${n.METAL}.)<.5)R=vec2(${r});
if(abs(L-${n.GRATE}.)<.5)R=vec2(${x});
if(dm>0.)R=vec2(${l});
#endif
`,qn=`#ifdef BEACH
${In}
${oe}
c+=(step(abs(L-${n.STEEL}.),.5)*(1.-.75*dm)+step(abs(L-${n.METAL}.),.5))*k*(.25+.6*fr)*(.15+.85*sv);
c+=step(abs(L-${n.GRATE}.),.5)*step(.3,t.a)*k*(.15+.5*fr)*(.15+.85*sv);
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
`+Xn(e)+(e.cove?Yn(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:Bn,sky:Vn,noise:Hn,own:Un,rock:Wn,surface:Gn,spec:Kn,reflect:qn}},X=64,Qn=(e,t,n,[r,i,a],o,s,c)=>{let l={seams:I(128),marks:I(128),rust:I(128)};for(let t of e)L(l.seams,t,0,t,128,Je,c+t);for(let e of t)L(l.seams,0,e,128,e,Je,c+50+e);for(let e of n)for(let t of[-1,1]){let n=e+t*r*X;pt(l.seams,n,0,n,128,i*X,a*X,c+3*e+t)}for(let e=0;e<o.scratches;e++){let t=8+48*m(e,0,c+20)+64*(e&1),n=128*m(e,1,c+20),r=Math.PI/2+.8*(m(e,2,c+20)-.5),i=12+18*m(e,3,c+20);L(l.marks,t,n,t+Math.cos(r)*i,n+Math.sin(r)*i,$e,c+30+e,F.scratch)}for(let t=0;t<o.chips;t++){let n=e[t%e.length]+(m(t,0,c+60)<.5?-1:1)*(2+1.5*m(t,1,c+60));mt(l.marks,n,128*m(t,2,c+60),1.6+1.4*m(t,3,c+60),c+61+t,F.chip)}for(let n=0;n<o.rust;n++){let r=t.length==0,i=r?e[n%e.length]+2*Math.cos(s):6+116*m(n,0,c+70),a=r?8+112*m(n,1,c+70):t[n%t.length]+2,o=Ge*X*(.6+.4*m(n,2,c+70));dt(l.rust,i,a,r?s:Math.PI/2,o,at*X,Qe,c+71+n)}return l},$n=e=>{let t={seams:I(128),marks:I(128),rust:I(128)};for(let n=0;n<8;n++){let r=n*16;L(t.seams,0,r+.7,128,r+.7,Pe,e+n);let i=(-128*m(n,0,8)%128+128)%128;for(let a of[i,i+64])L(t.seams,a+.5,r+1,a+.5,r+16,Pe,e+20+n+a,.8);for(let i=0;i<He;i++){let a=r+4+9*m(n,i,e+40),o=128*m(n,i+4,e+40),s=X*(.4+.7*m(n,i+8,e+40));L(t.marks,o,a,o+s,a+1.5*(m(n,i+12,e+40)-.5),ut,e+41+9*n+i,F.grain)}}for(let n=0;n<ze;n++){let r=Math.floor(4*m(n,0,e+80))*2+(n&1),i=10+108*m(n,1,e+80),a=r*16+8+.5;ft(t.marks,i,a,2,F.knot),et.forEach((r,o)=>{let s=2*Math.PI*m(n,2+o,e+80);gt(t.marks,i,a,r*X,s,s+5,$e,e+85+3*n+o,F.knot)})}return t},er=(e,t,{seams:n,marks:r,rust:i},a)=>{_t(e,t,i,F.rust,Ue,Fe,Me);for(let e=0;e<16384;e++)n.w[e]=Math.max(n.w[e]*a,r.w[e]);_t(e,t,n,1,ht,ot,rt)},tr=()=>{let e=_e().slice();er(e,n.METAL,Qn([0,64],[0,64],[0,64],Ve,Ie,0,901),F.plate);let t=[0,32,64,96].map(e=>e+.5);return er(e,n.STEEL,Qn(t,[],[t[0],t[2]],Oe,Be,qe,951),F.steel),er(e,n.WOOD,$n(981),1),e},nr=[.36,.37,.38],rr=.18,ir={rgb:[.62,.45,.04],tip:.3},ar={half:.11,sides:8,e:.45},or={wide:1,front:-1,back:.45,mid:.5,skid:.18,stripes:5,node:.15,plate:.035,turn:.25},sr={long:1.3,gap:.06,chamfer:.05,wander:.16,profile:[[.28,-.25],[.28,.08],[.26,.13],[.21,.3],[.155,.93],[.135,.98],[.09,1]],cap:{half:.12,high:.035,lift:.01,sides:8,e:.4,inset:.12},steel:[.16,.17,.17]},cr={long:1,half:.27,sides:12,e:.3,bulge:.04,cloth:[.46,.42,.31],wander:.14,earth:[.24,.19,.12],steel:[.33,.34,.33],post:.03},lr={seawall:.4,casemate:.36,barrier:.46,tower:.4,wet:.9,panel:2.5,wallPanel:3},ur={n:16,e:.35},dr=[[-.62,-.6],[-.62,.5],[-.65,1.05],[-.73,1.55],[-.88,2],[-1.06,2.36],[-1.22,2.6],[-1.2,2.75],[-1.04,2.82],[.48,2.82],[.6,2.72],[.6,-.6]],fr=.8,pr=[.52,.48,.38],mr={rgb:[.24,.27,.16],long:1.6,high:1,cols:8,rows:4},hr=[.42,.43,.45],gr=[.03,.03,.035],Z={keep:.6,wide:[2.4,3.2],tall:[.7,1.05],wobble:.22,sides:6,sink:.12,top:[.19,.4,.08],mid:[.13,.31,.06]},Q={blades:13,root:.14,rise:[1.38,.22],arch:.55,long:[.7,.45],wide:.04,steps:3,dry:.22,rgb:[.3,.38,.16],tip:[.55,.58,.3],straw:[.66,.6,.38],fan:4,fanWide:.16},_r={x:-5.45,top:-1.6,width:4.4,height:6.05,reach:.55,layer:.03,behind:.05,lamp:it},vr=(e,t,n,r,i,a,o)=>{let s=e=>m(i,e,191);if(s(0)>=Z.keep)return;let c=a*(Z.wide[0]+(Z.wide[1]-Z.wide[0])*s(1))/2,l=a*(Z.tall[0]+(Z.tall[1]-Z.tall[0])*s(2)),u=Z.sides,d=2*Math.PI*s(3),f=.85+.3*s(4),p=(e,a)=>{let s=d+2*Math.PI*(e%u)/u,p=1+Z.wobble*(m(i,e%u+8,193)-.5)*2,[h,g]=a===0?[c*p,-Z.sink]:a===1?[.8*c*p,.6*l]:[0,l],[_,v]=[Math.cos(s),Math.sin(s)],[y,b,x]=a===2?[0,1,0]:[_*(a?.75:.5),a?.66:.87,v*(a?.75:.5)],S=a===0?o:(a===1?Z.mid:Z.top).map(e=>e*f);return[t+h*_,n+g,r+h*v,y,b,x,S[0],S[1],xe,S[2]]},h=(t,n,r)=>e.push(...t,...n,...r),g=p(0,2);for(let e=0;e<u;e++){let[t,n,r,i]=[p(e,0),p(e+1,0),p(e,1),p(e+1,1)];h(t,n,i),h(t,i,r),h(r,i,g)}},$=(e,t,n,r,i,a,o,s)=>{let c=1/Math.hypot(i,1.4,a);e.push(t,n,r,i*c,1.4*c,a*c,o[0]*s,o[1]*s,xe,o[2]*s)},yr=(e,t,n,r,i,a)=>{let o=e=>m(a,e,175);for(let t=0;t<Q.blades;t++){let o=e=>m(a,t*8+e,177),s=2*Math.PI*(t+.8*o(0))/Q.blades,[c,l]=[Math.cos(s),Math.sin(s)],u=Q.root*Math.sqrt(o(1)),[d,f,p]=[n+u*c,r,i+u*l],h=Q.rise[0]+Q.rise[1]*(o(2)-.5)-.25*(u/Q.root),g=Q.long[0]+Q.long[1]*o(3),_=o(4)<Q.dry,v=.82+.3*o(5),y=s+Math.PI/2+.6*(o(6)-.5),[b,x]=[Math.cos(y),Math.sin(y)],S=e=>_?Q.straw:Q.rgb.map((t,n)=>t+(Q.tip[n]-t)*e*e);for(let t=0;t<Q.steps;t++){let[n,r]=[t/Q.steps,(t+1)/Q.steps],i=h-Q.arch*r*r,a=g/Q.steps,[o,s,u]=[d+c*Math.cos(i)*a,f+Math.sin(i)*a,p+l*Math.cos(i)*a],[m,_]=[Q.wide*(1-n)**.8,Q.wide*(1-r)**.8],[y,C]=[c*Math.sin(i),l*Math.sin(i)],[w,T]=[S(n),S(r)],[E,ee]=[v*(.6+.4*n),v*(.6+.4*r)];$(e,d-b*m,f,p-x*m,y,C,w,E),$(e,d+b*m,f,p+x*m,y,C,w,E),$(e,o+b*_,s,u+x*_,y,C,T,ee),t<Q.steps-1&&($(e,d-b*m,f,p-x*m,y,C,w,E),$(e,o+b*_,s,u+x*_,y,C,T,ee),$(e,o-b*_,s,u-x*_,y,C,T,ee)),[d,f,p]=[o,s,u]}}for(let e=0;e<Q.fan;e++){let a=Math.PI*(e+.6*o(e))/Q.fan,[s,c]=[Math.cos(a),Math.sin(a)],l=.25*(o(10+e)-.5),u=(Q.long[0]+.5*Q.long[1])*(.75+.3*o(20+e)),d=Q.fanWide,f=.85+.25*o(30+e);$(t,n-s*d,r,i-c*d,0,0,Q.rgb,.65*f),$(t,n+s*d,r,i+c*d,0,0,Q.rgb,.65*f),$(t,n+s*l*u-c*.15*u,r+u,i+c*l*u+s*.15*u,0,0,Q.tip,f)}};export{Et as $,en as A,jt as B,wn as C,an as D,on as E,Jt as F,Mt as G,Rt as H,qt as I,Tt as J,Pt as K,Wt as L,tn as M,$t as N,sn as O,Yt as P,Dt as Q,zt as R,Tn as S,cn as T,At as U,It as V,Ft as W,z as X,H as Y,wt as Z,fr as _,_r as a,Zn as b,mr as c,dr as d,Ot as et,nr as f,hr as g,pr as h,ar as i,nn as j,rn as k,cr as l,ur as m,vr as n,vt as nt,lr as o,rr as p,Nt as q,sr as r,gr as s,yr as t,xt as tt,ir as u,or as v,_n as w,vn as x,tr as y,Lt as z};