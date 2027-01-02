import{Bm as e,Dm as t,Fm as n,Ib as r,Ig as i,Im as a,Lg as o,Lm as s,Mm as c,Nf as l,Nm as u,Pm as d,Rm as f,Sm as p,Um as m,Wx as h,bm as g,ib as _,jm as v,mu as y,zm as b}from"./index-Bk7l6NiI.js";import{A as x,B as S,C,D as w,E as ee,F as te,G as T,H as ne,I as re,J as E,K as ie,L as ae,M as oe,N as D,O,R as se,S as ce,T as le,U as ue,V as de,W as k,X as et,Y as tt,Z as nt,_ as rt,a as A,b as it,c as j,d as at,f as ot,g as M,h as N,i as P,j as F,k as st,l as I,m as ct,n as lt,o as ut,p as L,q as dt,r as en,s as R,t as tn,u as z,v as nn,w as B,x as rn,y as an,z as on}from"./data-D6Grd7YD.js";import{i as sn,n as cn,r as ln,t as V}from"./gbuffer-DcG_ppt0.js";import{u as un}from"./data-DTDSlywx.js";import{a as H,i as dn,n as er,r as U,t as tr}from"./size-CIQe5ksJ.js";var W={outlineStep:se,outlineRel:re,creaseMin:an,creaseBody:M,creaseSpan:2,creaseInk:nn},nr=`ivec2 nw(int i){return i<4?nb(i):i<8?2*nb(i-4):ivec2(i<10?1:-1,i==8||i==10?1:-1);}`,rr=e=>`ivec2 nw(int i){return i<4?nb(i):i<8?${e}*nb(i-4):i<12?${2*e}*nb(i-8):${e}*ivec2(i<14?1:-1,i==12||i==14?1:-1);}`,ir=`for(int i=0;i<12;i++)`,ar=`for(int i=0;i<16;i++)`,G=e=>e.toFixed(3),or=Array.from({length:12},(e,t)=>{let n=t*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(.16+.84*(t+.5)/12);return`vec2(${G(Math.cos(n)*r)},${G(Math.sin(n)*r)})`}).join(`,`),sr=e=>`if(!lf&&d>${G(1)}&&d<${G(70)}){vec2 Zs=vec2(textureSize(G,0));vec3 P=normalize(ry(gl_FragCoord.xy,Zs))*d;
float rp=clamp(${G(j)}*Zs.y/(2.*length(Av[2])*d),${G(R[0]*e)},${G(R[1]*e)}),oc=0.;
for(int i=0;i<12;i++){ivec2 sq=q+ivec2(round(AK[i]*rp));vec4 b=g(sq);if(b.z<${G(1)}||floor(b.w)==${V.REST}.)continue;
vec3 v=normalize(ry(vec2(sq)+.5,Zs))*b.z-P;float l=length(v);oc+=max(dot(v,n)/max(l,1e-3)-${G(en)},0.)*clamp(1.-l*${G(1/j)},0.,1.)*smoothstep(${G(A[0])},${G(A[1])},l);}
float ao=clamp(oc*${G(.5)},0.,1.)*(1.-smoothstep(${G(30)},${G(70)},d));ao=smoothstep(${G(I)},${G(1-I)},ao);
if(ao>0.)c*=mix(vec3(1),vec3(${P.map(G).join(`,`)}),ao*(gb(q)<.5?1.:${G(ut)}));}
`,K=(e=W,t=1,n=!1)=>`#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec3 Pc[16],Ax[2],Av[3];uniform float Pw[16];out vec4 o;
const vec2 AK[12]=vec2[12](${or});
vec3 ry(vec2 p,vec2 z){vec2 u=p/z*2.-1.;return Av[0]+u.x*Av[1]+u.y*Av[2];}
${ln}vec4 gr(ivec2 q){return texelFetch(G,clamp(q,ivec2(0),textureSize(G,0)-1),0);}
vec4 g(ivec2 q){vec4 v=gr(q);v.zw=abs(v.zw);return v.w<${h}?vec4(0,0,1e4,0):v;}
float gb(ivec2 q){vec4 v=gr(q);return (v.z<0.?1.:0.)+(v.w<0.?2.:0.);}
ivec2 nb(int i){return ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);}
${t>1?rr(t):nr}
vec3 tm(vec3 t){t/=max(max(t.r,t.g),max(t.b,.001));return clamp(mix(vec3(dot(t,vec3(.3,.59,.11))),t,${nt.toFixed(2)}),0.,1.);}
void main(){
ivec2 q=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(S,q,0).rgb;vec4 a=g(q);
float d=a.z,k=floor(a.w),tk=-1.,td=1e4;
${t>1?ar:ir}{vec4 b=g(q+nw(i));float kb=floor(b.w);if(kb>=${V.FOE}.&&kb!=k&&(i<${t>1?8:4}||b.z>Pw[int(kb)-${V.FOE}])&&d-b.z>${e.outlineStep}+${e.outlineRel}*b.z&&b.z<td){td=b.z;tk=kb;}}
if(tk>=0.){o=vec4(tm(Pc[int(tk)-${V.FOE}]),0);return;}
bool lf=k==${V.LEAF}.;float f=k>=${V.FOE}.?1.:1.-(lf?smoothstep(12.,35.,d):smoothstep(50.,140.,d));
if(a.w<${h}||k==${V.REST}.||f<=0.){o=vec4(c,0);return;}
float gap=${e.outlineStep}+${e.outlineRel}*d,edge=0.,cr=0.,fa=fract(a.w);vec3 n=od(a.xy);
if(!lf){float bq=gb(q),sm=0.,ot=0.,su=0.;for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap)continue;float bb=gb(o);sm+=float(bb==bq);ot+=1.;su+=bb;}
if(ot>2.5&&sm<.5){float t=floor(su/ot+.5),cn=0.;vec3 cs=vec3(0);for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap||gb(o)!=t)continue;cs+=texelFetch(S,clamp(o,ivec2(0),textureSize(S,0)-1),0).rgb;cn+=1.;}if(cn>0.)c=cs/cn;}}
for(int i=0;i<4;i++){ivec2 s=nb(i);vec4 b=g(q+s),r=g(q-s);float kb=floor(b.w);
if(kb==${V.REST}.||lf&&kb==k)continue;
float z=2./d-1./r.z,p=floor(r.w)==k&&z>0.?1./z:floor(r.w)==${V.REST}.?b.z:d,ex=kb==k?b.z-p:b.z-d;
edge=max(edge,ex);
vec4 b2=g(q+(k==${V.MAP}.?${e.creaseSpan*t}:${t})*s);float fb=fract(b2.w);vec3 m=od(b2.xy);
if(!lf&&kb==k&&abs(ex)<gap&&floor(b2.w)==k&&abs(b2.z-b.z)<gap&&dot(m-n,Ax[0]*float(s.x)+Ax[1]*float(s.y))>0.&&fa>${rt}&&fb>${it})cr+=(1.-dot(n,m))*(abs(fa-fb)<${rn}?step(0.,dot(n-m,vec3(${N.join(`,`)}))):step(fb,fa));}
${sr(t)}float w=${n?`k==${V.MAP}.?0.:`:``}edge>gap?1.:cr>(k==${V.MAP}.?${e.creaseMin}:${e.creaseBody})?${e.creaseInk}:0.;
o=vec4(c,w*f*mix(1.,${(oe/D).toFixed(3)},smoothstep(4.,80.,d)));}`;K();var cr=(e,t,n=!1)=>{let r=n=>g(e,i,n,[`S`,`G`,`Pc`,`Pw`,`Ax`,`Av`],t,t=>{e.uniform1i(t.G,1)}),a=[r(K(W,1,n))],o=e=>a[e-1]??=r(K(W,e,n));return Object.assign((t,n,r,i,a,s,c,l=1)=>{let u=o(l)();e.uniform3fv(u.Pc,i),e.uniform1fv(u.Pw,a),e.uniform3fv(u.Ax,s),e.uniform3fv(u.Av,c),e.bindFramebuffer(e.FRAMEBUFFER,r.f),e.viewport(0,0,r.w,r.h),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,n),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.t),e.drawArrays(e.TRIANGLES,0,3),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0)},{warm:e=>o(e).warm()})},lr=(e=()=>1)=>{let t=l(),n=new Float32Array(64),i=new Float32Array(48),a=new Float32Array(16),s=new Float32Array(6),c=new Float32Array(9),u=new Float32Array(3);return{mark:(l,d,f,p,m,h,g,_,v,y=1,b=1,x)=>{let S=e=>(e.x-m[0])**2+(e.z-m[2])**2,C=d.filter(e=>!e.down&&f.get(e.id)!==p).sort((e,t)=>S(e)-S(t)).slice(0,16);C.forEach((e,s)=>{n.set([e.x,e.y,e.z,r(e)+.3],s*4),i.set(t(_?.has(e.id)?ct:f.get(e.id)??`#888`),s*3);let c=x?.(e.id)??0;a[s]=c>.5?0:45;for(let e=0;c&&e<3;e++)i[s*3+e]+=(o[e]-i[s*3+e])*c}),l(`uniform4fv`,`Fe`,n),l(`uniform1i`,`Fn`,C.length),s.set(h),s.set(g,3);let w=Math.hypot(h[0],h[2])||1;if(u[0]=h[2]/w,u[2]=-h[0]/w,l(`uniform3fv`,`Fh`,u),l(`uniform1f`,`Fi`,e()),v)for(let e=0;e<3;e++)c[e]=v[e],c[3+e]=h[e]*y*b,c[6+e]=g[e]*y},teams:i,wides:a,axes:s,view:c}},ur=[.3,.59,.11],q=e=>e.toFixed(4),dr=e=>e.assault?0:dt[e.scenery??`city`]??0,ei=[`Fh`,`Fi`],ti=e=>`uniform vec3 Fh;
#ifdef FINE
uniform float Fi;
#endif
${p}float pxp(float x){return floor(x*3.+pxd())/3.;}
float pxb(float s){return min(s*${q(tt)}*smoothstep(0.,${q(et)},s),1.);}
vec3 pxu(vec3 v,float k){return 1.+(v/max(dot(v,vec3(${ur})),1e-3)-1.)*k;}
float pxa(float h){return 1.+${q(tn)}*h*(h<0.?1.:${q(lt)});}
vec3 pxh(float t){return mix(pxu(H[0],${q(+st)}),pxu(X,${q(+x)}),t);}
float pxf(float k){return floor(k*6.+.5)/6.;}
${e?`vec3 pxs(float h){${m}return c;}
float pxq(vec3 d){float a=dot(Fh,Fh)>.25?dot(d,Fh):length(d.xz),h=a>1e-3?d.y*inversesqrt(d.y*d.y+a*a):sign(d.y),u=(min(floor(sqrt(min(abs(h),1.))*${e}.),${e-1}.)+.5)/${e}.;return sign(h)*u*u;}
`:``}`,ni=`#ifdef FLESH
{vec3 fd=normalize(V+vec3(0,${q(ee)},0)+${q(le)}*vec3(-Fh.z,0,Fh.x));lq+=y*X*${q(C)}*(1.-pt)*clamp(dot(n,fd)*${q(B[0])}-${q(B[1])},0.,1.);}
#endif
`,ri=`#ifdef FLESH
float ks=max(kb,sc);if(ks>0.){float ku=smoothstep(-${q(T)},${q(T)},n.y+2.*pn+${q(ie)}),kl=smoothstep(0.,${q(ue)},pn);
lq=mix(lq,(l-su)*mix(${q(ne)},1.,ku)+y*X*(mix(${q(k[1])}*ku,${q(k[2])},kl)+wr)/(1.+wr),ks);if(ks>.5)pt=(ku+kl)/3.;}
#endif
`,ii=`float pxt=0.;{float pn=max(dot(n,O),0.)*sv,pt=pxb(pn);vec3 su=y*X*mix(vec3(sd),sw,kb)*sv,la=(l-su)*pxa(n.y),lq=la*(${q(z)}+${q(1-z)}*pt)+su*min(pt/max(pn,1e-4),4.);
${ni}${ri}pxt=floor(pt*3.+.51);c*=mix((e(lq)*pxh(pt)+.02)/(e(l)+.02),vec3(1),clamp(g,0.,1.));}
`,ai=`if(Z<1.5){float pk=${t},pq=pk;
#ifdef FLESH
for(int i=0;i<16;i++){if(i>=Fn)break;vec4 e=Fe[i];vec2 q=P.xz-e.xz;if(dot(q,q)<${(O*O).toFixed(2)}&&P.y>e.y-.2&&P.y<e.y+e.w)pq=pk*${q(w)};}
#endif
o.rgb+=(fc-c)*(pxf(pq)-pk);}
`,oi=`if(fa>.002)gk+=pxs(pxq(kd))-pxs(kd.y);
`,si=`#ifdef FINE
gx*=Fi;gy*=Fi;
#endif
`,ci=`#ifdef FINE
if(ks>.5)fs*=Fi;
#endif
`,li=`#if defined(MOON)&&defined(FINE)
kp*=Fi;
#endif
`,ui=`if(o1.w>${h})o1.zw*=vec2(mod(pxt,2.)>.5?-1.:1.,pxt>1.5?-1.:1.);
`,di=`if(C.z<-2.5){if(pxs(o.a,${q(5)})<.5)discard;o.rgb=pxg(o.rgb);}
`,ea=`if(C.z<${q(E.under)}){float sk=C.y>.95?1.:mix(1.,${q(E.body)}+${q(E.folds)}*C.y,smoothstep(${q(E.rim[0])},${q(E.rim[1])},abs(dot(n,V))));if(pxd()>sk)discard;o.rgb=pxg(o.rgb);}else `,ta=`f=pxp(f);
`,na=`a=pxs(a,${q(5)});c=pxg(c);
`,ra=`d=pow(max(ceil(sqrt(d)*4.+${q(ce)}*(vn(q*.45)+.5*vn(q*1.3)-.75)),1.)/4.,2.);
`,ia=`#if defined(BEACH)&&defined(LAND)
{vec3 ck=lc*sv*${un};c*=(1.+floor(lc/${q(L)})*${q(L)}/max(lc,1e-4)*ck)/(1.+ck);}
#endif
`,aa=`fr=.02+floor((fr-.02)*8.+.5)/8.;fz=pxf(fz);
`,oa=(t,r)=>{if(!t.includes(`out vec4 o;`)||!t.includes(`//PIXEL_LIGHT
`)||!t.includes(`//PIXEL_OUT
`))throw Error(`pixel: a scene shader without its seams`);let i=t.includes(`//PIXEL_SKY
`)?dr(r):0;return t.replace(`out vec4 o;`,`out vec4 o;
${ti(i)}`).replace(c,ia+ii+c).replace(u,ai+(r.altar?ea:``)+di+u+ui).replace(f,i?oi+f:f).replace(n,li+n).replace(e,si+e).replace(a,ci+a).replace(s,aa+s).replace(v,ra+v).replace(d,ta+d).replace(b,na+b)},sa=`#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 Z;uniform float K;uniform int M;uniform float W;in vec2 U;out vec4 o;
vec3 tx(vec2 q){return texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).rgb;}
bool nr(vec3 a,vec3 b){return dot(abs(a-b),vec3(1))<.12;}
void main(){vec2 p=U*Z,c=floor(p),f=p-c-.5;vec3 r;
if(M==1||M==3){vec2 q=p-.5,i=floor(q),g=clamp((q-i-.5)*K+.5,0.,1.);r=texture(S,(i+g+.5)/Z).rgb;}else r=tx(c);
if(M>=2){vec2 s=vec2(f.x<0.?-1.:1.,f.y<0.?-1.:1.);vec3 C=tx(c),H=tx(c+vec2(s.x,0)),V=tx(c+vec2(0,s.y)),Hb=tx(c-vec2(s.x,0)),Vb=tx(c-vec2(0,s.y));
if(nr(H,V)&&!nr(C,H)&&!nr(H,Vb)&&!nr(V,Hb)){float a=clamp((abs(f.x)+abs(f.y)-.5)*.7071*K+.5,0.,1.);r=mix(r,(H+V)*.5,a);}}
r=mix(vec3(dot(r,vec3(.3,.59,.11))),r,${de.toFixed(2)});
${((e,t,n=F)=>`if(W>0.){vec2 b=floor(p);float F=0.;
for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 q=b+vec2(i,j);float a=texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).a;if(a<.004)continue;
float wc=a*W,y=max(wc,1.)*.5/K;vec2 e=p-q-.5;F+=min(wc,1.)*exp((y*y-dot(e,e))*${(1/(n*n)).toFixed(4)});}
float l=log(max(F*${(1/(n*Math.sqrt(Math.PI))).toFixed(4)},1e-6)),v=clamp(l/max(fwidth(l),1e-4)+.5,0.,1.);
r=mix(r,clamp(mix(vec3(dot(r,vec3(.3,.59,.11))),r,${t}),0.,1.)*${e},v);}`)(`vec3(${on.map(e=>(e*te).toFixed(3))})`,ae)}
o=vec4(r,1);}`,ca=(e,t)=>{let n=g(e,i,sa,[`S`,`Z`,`K`,`M`,`W`],t);return Object.assign((t,[r,i,a,o],s,c)=>{let l=n();e.uniform2f(l.Z,t.w,t.h),e.uniform1f(l.K,(a-r)/t.w),e.uniform1f(l.W,c?D*devicePixelRatio:0),e.uniform1i(l.M,s),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(r,i,a-r,o-i),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.t);let u=s===1||s===3;e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,u?e.LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,u?e.LINEAR:e.NEAREST),e.drawArrays(e.TRIANGLES,0,3),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.bindTexture(e.TEXTURE_2D,null)},{warm:n.warm})},J=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],la=(e,t,n)=>{let r=Math.round(t/n)*n,i=n/Math.max(Math.cos(r),S);return[Math.round(e/i)*i,r]},ua=(e,t,n,r,i,a)=>{let o=_(e,t)[2],[s,c,l]=_(n,r,i),u=J(o,l)*a;return[J(o,s)/u,J(o,c)/u]},da=()=>{let e=[0,0];return{off:e,lens:(t,n,r,i,a)=>{let o=a-2,s=2*i/o,[c,l]=la(t,n,s);return[e[0],e[1]]=ua(t,n,c,l,r,s),[c,l,i*a/o]}}},Y=(e,t,n,r,i)=>{let[a,o]=[n/(e-2),r/(t-2)],s=Math.round(-(1+i[0])*a),c=Math.round(-(1+i[1])*o);return[s,c,s+Math.round(e*a),c+Math.round(t*o)]},X={trace:1,bloom:[at,4,ot],puffs:[3,5]},Z=e=>e>1?{...X,trace:+e,fine:e}:X,eo=(e,t,n,r)=>{if(!e.getExtension(`EXT_color_buffer_float`)||t.samples)return;let i=i=>{let a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.texStorage2D(e.TEXTURE_2D,1,i,n,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),t.owned.push(()=>e.deleteTexture(a)),a},a=i(e.RGBA16F);e.bindFramebuffer(e.FRAMEBUFFER,t.msaa),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,a,0),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1]),t.layers=2;let o=i(e.RGBA8),s=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,o,0),t.owned.push(()=>e.deleteFramebuffer(s)),e.bindTexture(e.TEXTURE_2D,null),{gb:a,to:{t:o,f:s,w:n,h:r}}},to=(e,t,n,r,i,a)=>{let o=()=>t.resets,s=cr(e,o,a),c=ca(e,o);if(e.getExtension(`EXT_color_buffer_float`)){let{clientWidth:t,clientHeight:n}=e.canvas;s.warm(U(H(t,n)?.[0]??0,t))}return c.warm(),(a,o,l,u)=>{t.plain(a,o,l,u);let d=t.low?t.soft??t.out:void 0,f=d&&t.layers>1?n.get(t.msaa):void 0;d&&f&&s(d,f.gb,f.to,r.teams,r.wides,r.axes,r.view,t.art?.fine);let p=f?.to??d;if(p){let[n,r,a,o]=t.at??Y(p.w,p.h,e.drawingBufferWidth,e.drawingBufferHeight,i.off);{let e=y()===0&&devicePixelRatio>1&&a-n===p.w;c(p,[n,r,a,o],e?0:2,!!f)}e.bindFramebuffer(e.FRAMEBUFFER,null)}}},Q=(e,t,n=2)=>{let r=tr(e,t,n);return{size:r,low:()=>r,art:Z(U(r[0],e))}},$=new WeakMap,no=(e,t,n,r)=>{let i=$.get(t);i||$.set(t,i=[lr(()=>t.art?.fine??1),da()]);let[a,o]=i;if(r!==!!t.low){t.swap().owned.forEach(e=>e()),t.asides.forEach(e=>e.owned.forEach(e=>e())),t.asides.clear();let i=0,s=!!e.getExtension(`EXT_color_buffer_float`);t.low=r?(e,r)=>{let a=i;return(i=U(H(e,r)?.[0]??0,e))!==a&&(t.art={...Z(i),lens:o.lens},n.flag(8,i>1&&s)),er(e,r)}:void 0,t.art=r?{...X,lens:o.lens}:void 0,t.full=r?H:void 0;let c=new WeakMap;t.more=r?(n,r)=>{let i=eo(e,t,n,r);i&&c.set(t.msaa,i)}:void 0,t.picture=r?(e,t,n)=>Q(e,t,H(e,t)?e/n:dn()):void 0,t.post(r?to(e,t,c,a,o,n.bare):void 0),n.pix??=[(e,t)=>sn(oa(e,t)),[...cn,...ei]];let{clientWidth:l,clientHeight:u}=e.canvas,d=r&&U(H(l,u)?.[0]??0,l)>1;n.flag(r&&!d?2:10,r&&s),n.fresh()}return r?a.mark:void 0};export{Q as picture,no as pixel};