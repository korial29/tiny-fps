import{Bc as e,Dp as t,Ec as n,Fc as r,Ic as i,Iu as a,Lc as o,Qp as s,Rc as c,Uc as l,Uo as u,Vc as d,jc as f,ss as p,wc as m,zc as h}from"./index-ivJMi49u.js";import{u as g}from"./data-DTDSlywx.js";var _=.05,v=.025,y=.3,b=1.6,ee=[1.2,.98,.72],te=.15,ne=.6,re=.23,ie=.35,ae=.1,oe=.05,se=[.31,1,.57],x=1.5,S=.3,C=.9,w=.8,T=1.5,ce=.8,le=.4,ue=`#ffc23a`,de=.7,fe=-.3,E=.15,D=.9,O=.12,k=.92,A=.3,j=.35,M={city:7,moon:7,beach:7,seraph:0,palace:7},N=.3,P=.7,F=.5,I=.5,L=.4,R=.85,z=.5,B=1.4,V=[2,20],pe=.15,H=[.2,.45],me=[.5,.46,.42],he=.8,U={REST:2,MAP:3,LEAF:4,BODY:5,FOE:6},W=1.5,G=`vec2 oc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
vec3 od(vec2 p){vec3 n=vec3(p,1.-abs(p.x)-abs(p.y));float t=max(-n.z,0.);n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t);return normalize(n);}
`,ge=`layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform vec4 Fe[16];uniform int Fn;
${G}`,_e=`if(Z>1.5)o1=vec4(0);else{vec3 pv=normalize(E-P),pn=normalize(N);if(dot(pn,pv)<0.)pn=-pn;float pk=${U.MAP}.;
#ifdef FADE
pk=${U.LEAF}.;
#endif
#ifdef FLESH
pk=${U.BODY}.;for(int i=0;i<16;i++){if(i>=Fn)break;vec4 e=Fe[i];vec2 q=P.xz-e.xz;if(dot(q,q)<${(w*w).toFixed(2)}&&P.y>e.y-.2&&P.y<e.y+e.w)pk=${U.FOE}.+float(i);}
#endif
if(C.z<-1.5)pk=${U.REST}.;
o1=vec4(oc(pn),length(P-E),pk+min(max(dot(pn,pv),0.),.99));}
`,ve=[`Fe`,`Fn`],ye=`void main(){o1=Y>.5||Z>1.5?vec4(0):vec4(0,0,length(P-E),${U.REST});`,be=e=>{if(!e.includes(`out vec4 o;`)||!e.includes(`//PIXEL_OUT
`))throw Error(`pixel: a scene shader without its seams`);return e.replace(`out vec4 o;`,ge).replaceAll(`void main(){`,ye).replace(o,_e)},xe={outlineStep:_,outlineRel:v,creaseMin:te,creaseBody:re,creaseSpan:2,creaseInk:ne},K=e=>e.toFixed(3),Se=Array.from({length:8},(e,t)=>{let n=(t+.5)*2*Math.PI/8,r=t%2?.5:1;return`vec2(${K(Math.cos(n)*r)},${K(Math.sin(n)*r)})`}).join(`,`),Ce=`if(!lf&&d>${K(1)}&&d<${K(70)}){vec2 Zs=vec2(textureSize(G,0));vec3 P=normalize(ry(gl_FragCoord.xy,Zs))*d;
float rp=clamp(${K(B)}*Zs.y/(2.*length(Av[2])*d),${K(V[0])},${K(V[1])}),oc=0.;
for(int i=0;i<8;i++){ivec2 sq=q+ivec2(round(AK[i]*rp));vec4 b=g(sq);if(b.z<${K(1)}||floor(b.w)==${U.REST}.)continue;
vec3 v=normalize(ry(vec2(sq)+.5,Zs))*b.z-P;float l=length(v);oc+=max(dot(v,n)/max(l,1e-3)-${K(pe)},0.)*clamp(1.-l*${K(1/B)},0.,1.)*smoothstep(${K(H[0])},${K(H[1])},l);}
float ao=clamp(oc*${K(.75)},0.,1.)*(1.-smoothstep(${K(30)},${K(70)},d));ao=floor(ao*2.+.5)/2.;
if(ao>0.)c*=mix(vec3(1),vec3(${me.map(K).join(`,`)}),ao*(gb(q)<.5?1.:${K(he)}));}
`,q=((e=xe)=>`#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec3 Pc[16],Ax[2],Av[3];out vec4 o;
const vec2 AK[8]=vec2[8](${Se});
vec3 ry(vec2 p,vec2 z){vec2 u=p/z*2.-1.;return Av[0]+u.x*Av[1]+u.y*Av[2];}
${G}vec4 gr(ivec2 q){return texelFetch(G,clamp(q,ivec2(0),textureSize(G,0)-1),0);}
vec4 g(ivec2 q){vec4 v=gr(q);v.zw=abs(v.zw);return v.w<${W}?vec4(0,0,1e4,0):v;}
float gb(ivec2 q){vec4 v=gr(q);return (v.z<0.?1.:0.)+(v.w<0.?2.:0.);}
ivec2 nb(int i){return ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);}
ivec2 nw(int i){return i<4?nb(i):i<8?2*nb(i-4):ivec2(i<10?1:-1,i==8||i==10?1:-1);}
vec3 tm(vec3 t){t/=max(max(t.r,t.g),max(t.b,.001));return clamp(mix(vec3(dot(t,vec3(.3,.59,.11))),t,${T.toFixed(2)}),0.,1.);}
void main(){
ivec2 q=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(S,q,0).rgb;vec4 a=g(q);
float d=a.z,k=floor(a.w),tk=-1.,td=1e4;
for(int i=0;i<12;i++){vec4 b=g(q+nw(i));float kb=floor(b.w);if(kb>=${U.FOE}.&&kb!=k&&(i<4||b.z>45.)&&d-b.z>${e.outlineStep}+${e.outlineRel}*b.z&&b.z<td){td=b.z;tk=kb;}}
if(tk>=0.){o=vec4(tm(Pc[int(tk)-${U.FOE}]),0);return;}
bool lf=k==${U.LEAF}.;float f=k>=${U.FOE}.?1.:1.-(lf?smoothstep(12.,35.,d):smoothstep(50.,140.,d));
if(a.w<${W}||k==${U.REST}.||f<=0.){o=vec4(c,0);return;}
float gap=${e.outlineStep}+${e.outlineRel}*d,edge=0.,cr=0.,fa=fract(a.w);vec3 n=od(a.xy);
if(!lf){float bq=gb(q),sm=0.,ot=0.,su=0.;for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap)continue;float bb=gb(o);sm+=float(bb==bq);ot+=1.;su+=bb;}
if(ot>2.5&&sm<.5){float t=floor(su/ot+.5),cn=0.;vec3 cs=vec3(0);for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap||gb(o)!=t)continue;cs+=texelFetch(S,clamp(o,ivec2(0),textureSize(S,0)-1),0).rgb;cn+=1.;}if(cn>0.)c=cs/cn;}}
for(int i=0;i<4;i++){ivec2 s=nb(i);vec4 b=g(q+s),r=g(q-s);float kb=floor(b.w);
if(kb==${U.REST}.||lf&&kb==k)continue;
float z=2./d-1./r.z,p=floor(r.w)==k&&z>0.?1./z:floor(r.w)==${U.REST}.?b.z:d,ex=kb==k?b.z-p:b.z-d;
edge=max(edge,ex);
vec4 b2=g(q+(k==${U.MAP}.?${e.creaseSpan}:1)*s);float fb=fract(b2.w);vec3 m=od(b2.xy);
if(!lf&&kb==k&&abs(ex)<gap&&floor(b2.w)==k&&abs(b2.z-b.z)<gap&&dot(m-n,Ax[0]*float(s.x)+Ax[1]*float(s.y))>0.&&fa>${ie}&&fb>${ae})cr+=(1.-dot(n,m))*(abs(fa-fb)<${oe}?step(0.,dot(n-m,vec3(${se.join(`,`)}))):step(fb,fa));}
${Ce}float w=edge>gap?1.:cr>(k==${U.MAP}.?${e.creaseMin}:${e.creaseBody})?${e.creaseInk}:0.;
o=vec4(c,w*f*mix(1.,${(S/x).toFixed(3)},smoothstep(4.,80.,d)));}`)(),we=(e,t,n=q)=>{let r=m(e,a,n,[`S`,`G`,`Pc`,`Ax`,`Av`],t,t=>{e.uniform1i(t.G,1)});return Object.assign((t,n,i,a,o,s)=>{let c=r();e.uniform3fv(c.Pc,a),e.uniform3fv(c.Ax,o),e.uniform3fv(c.Av,s),e.bindFramebuffer(e.FRAMEBUFFER,i.f),e.viewport(0,0,i.w,i.h),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,n),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.t),e.drawArrays(e.TRIANGLES,0,3),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0)},{warm:r.warm})},Te=()=>{let e=p(),t=new Float32Array(64),n=new Float32Array(48),r=new Float32Array(6),i=new Float32Array(9),a=new Float32Array(3);return{mark:(o,c,l,u,d,f,p,m,h,g=1,_=1)=>{let v=e=>(e.x-d[0])**2+(e.z-d[2])**2,y=c.filter(e=>!e.down&&l.get(e.id)!==u).sort((e,t)=>v(e)-v(t)).slice(0,16);y.forEach((r,i)=>{t.set([r.x,r.y,r.z,s(r)+.3],i*4),n.set(e(m?.has(r.id)?ue:l.get(r.id)??`#888`),i*3)}),o(`uniform4fv`,`Fe`,t),o(`uniform1i`,`Fn`,y.length),r.set(f),r.set(p,3);let b=Math.hypot(f[0],f[2])||1;if(a[0]=f[2]/b,a[2]=-f[0]/b,o(`uniform3fv`,`Fh`,a),h)for(let e=0;e<3;e++)i[e]=h[e],i[3+e]=f[e]*g*_,i[6+e]=p[e]*g},teams:n,axes:r,view:i}},Ee=[.3,.59,.11],J=e=>e.toFixed(4),De=e=>M[e.scenery??`city`]??0,Oe={bands:4,lift:de,shadow:k},ke=[`Fh`],Ae=(e,{bands:t,lift:r})=>`uniform vec3 Fh;
${n}float pxp(float x){return floor(x*3.+pxd())/3.;}
float pxb(float s){return clamp(floor(s*${t-1}.+${Number.isInteger(r)?`${r}.`:r}),0.,${t-1}.)/${t-1}.;}
vec3 pxu(vec3 v,float k){return 1.+(v/max(dot(v,vec3(${Ee})),1e-3)-1.)*k;}
float pxa(float h){float q=floor(h*2.+.5)/2.;return 1.+${J(A)}*q*(q<0.?1.:${J(j)});}
vec3 pxh(float t){return mix(pxu(H[0],${J(+fe)}),pxu(X,${J(+E)}),t);}
float pxf(float k){return floor(k*6.+.5)/6.;}
${e?`vec3 pxs(float h){${l}return c;}
float pxq(vec3 d){float a=dot(Fh,Fh)>.25?dot(d,Fh):length(d.xz),h=a>1e-3?d.y*inversesqrt(d.y*d.y+a*a):sign(d.y),u=(min(floor(sqrt(min(abs(h),1.))*${e}.),${e-1}.)+.5)/${e}.;return sign(h)*u*u;}
`:``}`,je=`#ifdef FLESH
{vec3 fd=normalize(V+vec3(0,${J(P)},0)+${J(F)}*vec3(-Fh.z,0,Fh.x));lq+=y*X*${J(N)}*(1.-pt)*min(floor(max(dot(n,fd),0.)*3.),2.)/2.;}
#endif
`,Me=`#ifdef FLESH
if(kb>0.&&pt<=0.)lq+=y*X*sv*kb*${J(1)}*wr/(1.+wr)*mix(${J(I)},1.,floor(smoothstep(-.35,.1,dot(n,O))*2.+.5)/2.);
#endif
`,Ne=({bands:e,shadow:t})=>`float pxt=0.;{float pn=max(dot(n,O),0.)*sv,pt=pxb(pn);vec3 su=y*X*mix(vec3(sd),sw,kb)*sv,la=(l-su)*pxa(n.y),lq=la*(${J(t)}+${J(1-t)}*pt)+su*min(pt/max(pn,1e-4),4.);
${je}${Me}pxt=pt*${e-1}.;c*=mix((e(lq)*pxh(pt)+.02)/(e(l)+.02),vec3(1),clamp(g,0.,1.));}
`,Pe=`if(g>.05&&C.z>-1.5)c=exp2(floor(log2(max(c,1e-4))*2.+.5)/2.);
`,Fe=`if(Z<1.5){float pk=${f},pq=pk;
#ifdef FLESH
for(int i=0;i<16;i++){if(i>=Fn)break;vec4 e=Fe[i];vec2 q=P.xz-e.xz;if(dot(q,q)<${(w*w).toFixed(2)}&&P.y>e.y-.2&&P.y<e.y+e.w)pq=pk*${J(le)};}
#endif
o.rgb+=(fc-c)*(pxf(pq)-pk);}
`,Ie=`if(fa>.002)gk+=pxs(pxq(kd))-pxs(kd.y);
`,Le=`if(o1.w>${W})o1.zw*=vec2(mod(pxt,2.)>.5?-1.:1.,pxt>1.5?-1.:1.);
`,Re=`if(C.z<-2.5){if(pxs(o.a,${J(5)})<.5)discard;o.rgb=pxg(o.rgb);}
`,ze=`f=pxp(f);
`,Be=`a=pxs(a,${J(5)});c=pxg(c);
`,Ve=`d=pow(max(ceil(sqrt(d)*4.+${J(D)}*(vn(q*.45)+.5*vn(q*1.3)-.75)),1.)/4.,2.);
`,He=`#if defined(BEACH)&&defined(LAND)
{vec3 ck=lc*sv*${g};c*=(1.+floor(lc/${J(O)})*${J(O)}/max(lc,1e-4)*ck)/(1.+ck);}
#endif
`,Ue=`fr=.02+floor((fr-.02)*8.+.5)/8.;fz=pxf(fz);
`,We=(t,n,a=Oe)=>{if(!t.includes(`out vec4 o;`)||!t.includes(`//PIXEL_LIGHT
`)||!t.includes(`//PIXEL_OUT
`))throw Error(`pixel: a scene shader without its seams`);let s=t.includes(`//PIXEL_SKY
`)?De(n):0;return t.replace(`out vec4 o;`,`out vec4 o;
${Ae(s,a)}`).replace(i,He+Ne(a)+Pe+i).replace(o,Fe+Re+o+Le).replace(e,s?Ie+e:e).replace(h,Ue+h).replace(r,Ve+r).replace(c,ze+c).replace(d,Be+d)},Y=(e,t,n=2)=>[Math.round(e/n),Math.round(t/n)],Ge=(e,t,n=u())=>{let[r,i]=Y(e,t,n);return r&&i?[r+2,i+2]:[0,0]},Ke=`#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 Z;uniform float K;uniform int M;uniform float W;in vec2 U;out vec4 o;
vec3 tx(vec2 q){return texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).rgb;}
bool nr(vec3 a,vec3 b){return dot(abs(a-b),vec3(1))<.12;}
void main(){vec2 p=U*Z,c=floor(p),f=p-c-.5;vec3 r;
if(M==1||M==3){vec2 q=p-.5,i=floor(q),g=clamp((q-i-.5)*K+.5,0.,1.);r=texture(S,(i+g+.5)/Z).rgb;}else r=tx(c);
if(M>=2){vec2 s=vec2(f.x<0.?-1.:1.,f.y<0.?-1.:1.);vec3 C=tx(c),H=tx(c+vec2(s.x,0)),V=tx(c+vec2(0,s.y)),Hb=tx(c-vec2(s.x,0)),Vb=tx(c-vec2(0,s.y));
if(nr(H,V)&&!nr(C,H)&&!nr(H,Vb)&&!nr(V,Hb)){float a=clamp((abs(f.x)+abs(f.y)-.5)*.7071*K+.5,0.,1.);r=mix(r,(H+V)*.5,a);}}
r=mix(vec3(dot(r,vec3(.3,.59,.11))),r,${ce.toFixed(2)});
${((e,t,n=C)=>`if(W>0.){vec2 b=floor(p);float F=0.;
for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 q=b+vec2(i,j);float a=texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).a;if(a<.004)continue;
float wc=a*W,y=max(wc,1.)*.5/K;vec2 e=p-q-.5;F+=min(wc,1.)*exp((y*y-dot(e,e))*${(1/(n*n)).toFixed(4)});}
float l=log(max(F*${(1/(n*Math.sqrt(Math.PI))).toFixed(4)},1e-6)),v=clamp(l/max(fwidth(l),1e-4)+.5,0.,1.);
r=mix(r,clamp(mix(vec3(dot(r,vec3(.3,.59,.11))),r,${t}),0.,1.)*${e},v);}`)(`vec3(${ee.map(e=>(e*y).toFixed(3))})`,b)}
o=vec4(r,1);}`,qe=(e,t)=>{let n=m(e,a,Ke,[`S`,`Z`,`K`,`M`,`W`],t);return Object.assign((t,[r,i,a,o],s,c)=>{let l=n();e.uniform2f(l.Z,t.w,t.h),e.uniform1f(l.K,(a-r)/t.w),e.uniform1f(l.W,c?x*devicePixelRatio:0),e.uniform1i(l.M,s),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(r,i,a-r,o-i),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.t);let u=s===1||s===3;e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,u?e.LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,u?e.LINEAR:e.NEAREST),e.drawArrays(e.TRIANGLES,0,3),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.bindTexture(e.TEXTURE_2D,null)},{warm:n.warm})},X=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],Je=(e,t,n)=>{let r=Math.round(t/n)*n,i=n/Math.max(Math.cos(r),z);return[Math.round(e/i)*i,r]},Ye=(e,n,r,i,a,o)=>{let s=t(e,n)[2],[c,l,u]=t(r,i,a),d=X(s,u)*o;return[X(s,c)/d,X(s,l)/d]},Xe=()=>{let e=[0,0];return{off:e,lens:(t,n,r,i,a)=>{let o=a-2,s=2*i/o,[c,l]=Je(t,n,s);return[e[0],e[1]]=Ye(t,n,c,l,r,s),[c,l,i*a/o]}}},Ze=(e,t,n,r,i)=>{let[a,o]=[n/(e-2),r/(t-2)],s=Math.round(-(1+i[0])*a),c=Math.round(-(1+i[1])*o);return[s,c,s+Math.round(e*a),c+Math.round(t*o)]},Z={trace:1,bloom:[L,4,R],puffs:[3,5]},Qe=(e,t,n,r)=>{if(!e.getExtension(`EXT_color_buffer_float`)||t.samples)return;let i=i=>{let a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.texStorage2D(e.TEXTURE_2D,1,i,n,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),t.owned.push(()=>e.deleteTexture(a)),a},a=i(e.RGBA16F);e.bindFramebuffer(e.FRAMEBUFFER,t.msaa),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,a,0),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1]),t.layers=2;let o=i(e.RGBA8),s=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,o,0),t.owned.push(()=>e.deleteFramebuffer(s)),e.bindTexture(e.TEXTURE_2D,null),{gb:a,to:{t:o,f:s,w:n,h:r}}},$e=(e,t,n,r,i)=>{let a=()=>t.resets,o=we(e,a),s=qe(e,a);return e.getExtension(`EXT_color_buffer_float`)&&o.warm(),s.warm(),(a,c,l,u)=>{t.plain(a,c,l,u);let d=t.low?t.soft??t.out:void 0,f=d&&t.layers>1?n.get(t.msaa):void 0;d&&f&&o(d,f.gb,f.to,r.teams,r.axes,r.view);let p=f?.to??d;if(p){let[n,r,a,o]=t.at??Ze(p.w,p.h,e.drawingBufferWidth,e.drawingBufferHeight,i.off);s(p,[n,r,a,o],2,!!f),e.bindFramebuffer(e.FRAMEBUFFER,null)}}},Q=(e,t,n=2)=>{let r=Y(e,t,n);return{size:r,low:()=>r,art:Z}},$=new WeakMap,et=(e,t,n,r)=>{let i=$.get(t);i||$.set(t,i=[Te(),Xe()]);let[a,o]=i;if(r!==!!t.low){t.swap().owned.forEach(e=>e()),t.asides.forEach(e=>e.owned.forEach(e=>e())),t.asides.clear(),t.low=r?(e,t)=>Ge(e,t):void 0,t.art=r?{...Z,lens:o.lens}:void 0;let i=new WeakMap;t.more=r?(n,r)=>{let a=Qe(e,t,n,r);a&&i.set(t.msaa,a)}:void 0,t.picture=r?(e,t)=>Q(e,t,u()):void 0,t.post(r?$e(e,t,i,a,o):void 0),n.pix??=[(e,t)=>be(We(e,t)),[...ve,...ke]],n.flag(2,r&&!!e.getExtension(`EXT_color_buffer_float`)),n.fresh()}return r?a.mark:void 0};export{Q as picture,et as pixel};