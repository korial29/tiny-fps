import{Go as e,Iu as t,Jo as n,Ko as r,Wo as i,qo as a,wc as o}from"./index-D4uM_3Tl.js";var s=e=>e.toFixed(4),c=r.length,l=`#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 R;in vec2 U;out vec4 o;
const float Q[${c}]=float[${c}](${r.map(e=>e.toFixed(1)).join(`,`)});
float lm(vec2 p){return dot(texture(S,p).rgb,vec3(.299,.587,.114));}
void main(){vec4 c=texture(S,U);float m=dot(c.rgb,vec3(.299,.587,.114));
float n=lm(U+vec2(0,R.y)),s=lm(U-vec2(0,R.y)),e=lm(U+vec2(R.x,0)),w=lm(U-vec2(R.x,0));
float hi=max(m,max(max(n,s),max(e,w))),rg=hi-min(m,min(min(n,s),min(e,w)));
if(rg<max(${s(i)},hi*${s(e)})){o=c;return;}
float ne=lm(U+R),sw=lm(U-R),nw=lm(U+vec2(-R.x,R.y)),se=lm(U+vec2(R.x,-R.y));
float ns=n+s,ew=e+w;
float sb=clamp(abs((2.*(ns+ew)+ne+nw+se+sw)/12.-m)/rg,0.,1.);sb=smoothstep(0.,1.,sb);sb*=sb*${s(a)};
float eh=abs(-2.*w+nw+sw)+2.*abs(-2.*m+ns)+abs(-2.*e+ne+se),ev=abs(-2.*s+sw+se)+2.*abs(-2.*m+ew)+abs(-2.*n+nw+ne);
bool hz=eh>=ev;float a=hz?s:w,b=hz?n:e,ga=a-m,gb=b-m,gs=.25*max(abs(ga),abs(gb)),sl=hz?R.y:R.x,la;
if(abs(ga)>=abs(gb)){sl=-sl;la=.5*(a+m);}else la=.5*(b+m);
vec2 p=U+(hz?vec2(0,sl*.5):vec2(sl*.5,0)),d=hz?vec2(R.x,0):vec2(0,R.y),p1=p,p2=p;float e1=0.,e2=0.;bool d1=false,d2=false;
for(int i=0;i<${c};i++){if(!d1){p1-=d*Q[i];e1=lm(p1)-la;d1=abs(e1)>=gs;}if(!d2){p2+=d*Q[i];e2=lm(p2)-la;d2=abs(e2)>=gs;}if(d1&&d2)break;}
float t1=hz?p.x-p1.x:p.y-p1.y,t2=hz?p2.x-p.x:p2.y-p.y;bool f1=t1<t2;
float po=.5-min(t1,t2)/(t1+t2);bool ok=((f1?e1:e2)<0.)!=(m<la);
float fo=max(ok?po:0.,sb);
o=vec4(texture(S,U+(hz?vec2(0,fo*sl):vec2(fo*sl,0))).rgb,c.a);}`,u=(e,n)=>{let r=o(e,t,l,[`S`,`R`],n);return{scratch:()=>[],draw:(t,n)=>{let i=r();e.uniform2f(i.R,1/t.w,1/t.h),e.bindFramebuffer(e.FRAMEBUFFER,n?.f??null),e.viewport(0,0,t.w,t.h),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.drawArrays(e.TRIANGLES,0,3),e.bindTexture(e.TEXTURE_2D,null)}}},d=[0,.5,-.5],f=32,p=(e,t,n,r)=>{if(n*r<0)return n+(r-n)*e/t;let i=t/2;return e<i?n*(1-e/i):r*(e-i)/i},m=(e,t,n,r)=>{let i=n+r+1,[a,o]=[0,0];for(let r=0;r<f;r++){let s=p(n+(r+.5)/f,i,d[e],d[t]);a+=Math.max(s,0)/f,o+=Math.max(-s,0)/f}return a>o?[a,0]:[0,o]},h=e=>{let t=e+1,n=new Uint8Array(9*t*t*2);for(let e=0;e<9;e++)for(let r=0;r<t;r++)for(let i=0;i<t;i++){let[a,o]=m(Math.floor(e/3),e%3,i,r),s=(r*9*t+e*t+i)*2;n[s]=Math.round(a*255),n[s+1]=Math.round(o*255)}return n},g=16,_=`#version 300 es
precision highp float;precision highp int;uniform sampler2D S;uniform ivec2 Z;out vec4 o;`,v=`${_}
float l(ivec2 q){return dot(texelFetch(S,clamp(q,ivec2(0),Z-1),0).rgb,vec3(.2126,.7152,.0722));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float m=l(p),a=l(p-ivec2(1,0)),b=l(p-ivec2(0,1));
vec2 d=abs(m-vec2(a,b)),e=step(${n.toFixed(3)},d);
if(e.x+e.y==0.){o=vec4(0);return;}
vec2 d2=abs(m-vec2(l(p+ivec2(1,0)),l(p+ivec2(0,1)))),d3=abs(vec2(a,b)-vec2(l(p-ivec2(2,0)),l(p-ivec2(0,2))));
float mx=max(max(max(d.x,d.y),max(d2.x,d2.y)),max(d3.x,d3.y));
o=vec4(e*step(mx,${2 .toFixed(1)}*d),0,0);}`,y=`${_}uniform sampler2D A;
vec2 g(ivec2 q){return any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,Z))?vec2(0):texelFetch(S,q,0).rg;}
int k(bool a,bool b){return a==b?0:a?1:2;}
vec2 ar(int e1,int e2,int l,int r){return texelFetch(A,ivec2((e1*3+e2)*${g+1}+l,r),0).rg;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),X=ivec2(1,0),Y=ivec2(0,1);vec2 e=g(p);vec4 w=vec4(0);
if(e.y>0.){int a=0,b=0;
for(int i=0;i<${g};i++){ivec2 q=p-a*X;if(g(q).x>0.||g(q-Y).x>0.||g(q-X).y==0.)break;a++;}
for(int i=0;i<${g};i++){ivec2 q=p+(b+1)*X;if(g(q).x>0.||g(q-Y).x>0.||g(q).y==0.)break;b++;}
ivec2 s=p-a*X,t=p+(b+1)*X;w.rg=ar(k(g(s).x>0.,g(s-Y).x>0.),k(g(t).x>0.,g(t-Y).x>0.),a,b);}
if(e.x>0.){int a=0,b=0;
for(int i=0;i<${g};i++){ivec2 q=p-a*Y;if(g(q).y>0.||g(q-X).y>0.||g(q-Y).x==0.)break;a++;}
for(int i=0;i<${g};i++){ivec2 q=p+(b+1)*Y;if(g(q).y>0.||g(q-X).y>0.||g(q).x==0.)break;b++;}
ivec2 s=p-a*Y,t=p+(b+1)*Y;w.ba=ar(k(g(s).y>0.,g(s-X).y>0.),k(g(t).y>0.,g(t-X).y>0.),a,b);}
o=w;}`,b=`${_}uniform sampler2D W;
vec4 c(ivec2 q){return texelFetch(S,clamp(q,ivec2(0),Z-1),0);}
float wt(ivec2 q,int i){return any(greaterThanEqual(q,Z))?0.:texelFetch(W,q,0)[i];}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),X=ivec2(1,0),Y=ivec2(0,1);vec4 m=c(p),w=texelFetch(W,p,0);
float dn=w.r,lf=w.b,up=wt(p+Y,1),rt=wt(p+X,3),v=dn+up,h=lf+rt;
if(v+h<.002){o=m;return;}
vec3 r=v>=h?(dn*mix(m.rgb,c(p-Y).rgb,dn)+up*mix(m.rgb,c(p+Y).rgb,up))/v:(lf*mix(m.rgb,c(p-X).rgb,lf)+rt*mix(m.rgb,c(p+X).rgb,rt))/h;
o=vec4(r,m.a);}`,x=(e,n)=>{let r=o(e,t,v,[`S`,`Z`],n),i=o(e,t,y,[`S`,`Z`,`A`],n,t=>e.uniform1i(t.A,1)),a=o(e,t,b,[`S`,`Z`,`W`],n,t=>e.uniform1i(t.W,1)),s=h(g),c=NaN,l=null,u=()=>(n()!==c&&(c=n(),l=e.createTexture(),e.bindTexture(e.TEXTURE_2D,l),e.texStorage2D(e.TEXTURE_2D,1,e.RG8,9*(g+1),g+1),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,9*(g+1),g+1,e.RG,e.UNSIGNED_BYTE,s),e.pixelStorei(e.UNPACK_ALIGNMENT,4)),l),d=(t,n,r,i,a,o)=>{e.uniform2i(t.Z,r,i),e.bindFramebuffer(e.FRAMEBUFFER,n?.f??null),e.viewport(0,0,r,i),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,o??null),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,a),e.drawArrays(e.TRIANGLES,0,3)};return{scratch:(t,n,r)=>[r(t,n,e.RG8),r(t,n,e.RGBA8)],draw:(t,n,[o,s])=>{let{w:c,h:l}=t,f=u();d(r(),o,c,l,t.t),d(i(),s,c,l,o.t,f),d(a(),n,c,l,t.t,s.t),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,null)}}},S=new WeakMap,C=(e,t,n)=>{let r=S.get(t);r||S.set(t,r=new Map);let i=r.get(n);if(!i){let a=()=>t.resets;r.set(n,i=n===`fxaa`?u(e,a):x(e,a))}return i};export{C as smoother};