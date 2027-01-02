import{Gv as e,Js as t,O_ as n,Sm as r,Ys as i,_A as a,_b as o,bf as s,j_ as c,lb as l,ox as u,qs as d,qv as f,sb as p}from"./index-CwNCFJuY.js";var m={SCORCH:0,SOOT:1,CHIP:2,DENT:3,STAR:4,GASH:5,DIMPLE:6},h={PLAIN:0,PALE:8,TIGHT:16},g={seraph:h.PALE,moon:h.TIGHT},_=.62,{SCORCH:v,CHIP:y,DENT:b,STAR:x,GASH:S,DIMPLE:C}=m,w=e=>[1,.85,1,.6,1,.7,.75].map((t,n)=>[v,n===i.GLASS?e*.8:e,t]),T=e=>[[y,e,1],[b,e*.9,1],[y,e*.9,1],[x,e*2.2,.9],[C,e*.7,1],[C,e*1.5,.9],[C,e*1.5,.9]],E=[w(.17),w(.14),w(.13),T(.085),T(.07),[[S,.15,1],[S,.14,.9],[S,.15,1],[x,.17,.9],[S,.13,1],[C,.12,1],[C,.12,1]]],D=.18,O=.95,k=.15,A=[.5,.6],j=.4,M=.6,N=.7,P=.35,F=.75,I=.6,[L,R]=[new Float32Array(30),new Float32Array(30)],z=(e,t,{p:n,axes:r,lo:i,hi:a},o,s,c)=>{let l=3;for(let i=0;i<3;i++){let a=t+i*10,[o,s,c]=[e[a]-n[0],e[a+1]-n[1],e[a+2]-n[2]];for(let e=0;e<3;e++)L[i*3+e]=o*r[e][0]+s*r[e][1]+c*r[e][2]}for(let e=0;e<3;e++)for(let t of[1,-1]){let n=t>0?a[e]:-i[e],r=0;for(let i=0;i<l;i++){let[a,o]=[i*3,(i+1)%l*3],[s,c]=[n-t*L[a+e],n-t*L[o+e]];if(s>=0&&(R[r*3]=L[a],R[r*3+1]=L[a+1],R[r*3+2]=L[a+2],r++),s>=0!=c>=0){let e=s/(s-c);for(let t=0;t<3;t++)R[r*3+t]=L[a+t]+(L[o+t]-L[a+t])*e;r++}}if([L,R]=[R,L],(l=r)<3)return 0}if(l-2>c)return-1;let u=s;for(let e=1;e<l-1;e++)for(let t of[0,e*3,e*3+3])o[u++]=L[t],o[u++]=L[t+1],o[u++]=L[t+2];return l-2},{min:B,max:V}=Math,H=(e,t,n)=>{let[r,i]=[t+10,t+20],[a,o,s]=[e[r]-e[t],e[r+1]-e[t+1],e[r+2]-e[t+2]],[c,l,u]=[e[i]-e[t],e[i+1]-e[t+1],e[i+2]-e[t+2]],[d,f,p]=[o*u-s*l,s*c-a*u,a*l-o*c],m=(d*(e[t+3]+e[r+3]+e[i+3])+f*(e[t+4]+e[r+4]+e[i+4])+p*(e[t+5]+e[r+5]+e[i+5])<0?-1:1)/(Math.sqrt(d*d+f*f+p*p)||1);n[0]=d*m,n[1]=f*m,n[2]=p*m},U=(e,t,n,r,i,a)=>{let[o,s]=[0,0];for(let c=0;c<3;c++){let[l,u]=[t+c*10,t+(c+1)%3*10],[d,f,p]=[e[u]-e[l],e[u+1]-e[l+1],e[u+2]-e[l+2]],[m,h,g]=[n-e[l],r-e[l+1],i-e[l+2]],_=(f*g-p*h)*a[0]+(p*m-d*g)*a[1]+(d*h-f*m)*a[2];o+=+(_>1e-6),s+=+(_<-1e-6)}return!o||!s};function*W(e,t,[n,r,i,a]){let o=V(1,Math.ceil((i-n)/2)),s=V(1,Math.ceil((a-r)/2)),c=new Int32Array(4),l=t=>{let[l,u]=[t+10,t+20],d=B(e[t],e[l],e[u]),f=V(e[t],e[l],e[u]),p=B(e[t+2],e[l+2],e[u+2]),m=V(e[t+2],e[l+2],e[u+2]);return f<n||d>i||m<r||p>a||e[t+8]<-1.5?!1:(c[0]=V(0,Math.floor((d-n)/2)),c[1]=V(0,Math.floor((p-r)/2)),c[2]=B(o-1,Math.floor((f-n)/2)),c[3]=B(s-1,Math.floor((m-r)/2)),!0)},u=new Uint32Array(o*s+1),d=new Uint32Array;for(let e of[!1,!0]){let n=0;for(let[r,i]of t)for(let t=r*10;t<(r+i)*10;t+=30){if(l(t))for(let n=c[1];n<=c[3];n++)for(let r=c[0];r<=c[2];r++)e?d[--u[r+n*o]]=t:u[r+n*o]++;++n%4e4==0&&(yield)}if(!e){for(let e=1;e<=o*s;e++)u[e]+=u[e-1];d=new Uint32Array(u[o*s])}}let f=(t,i,a)=>{let f=V(0,Math.floor((t[0]-n)/2)),p=V(0,Math.floor((t[2]-r)/2)),m=B(o-1,Math.floor((i[0]-n)/2)),h=B(s-1,Math.floor((i[2]-r)/2));for(let n=p;n<=h;n++)for(let r=f;r<=m;r++){let s=r+n*o;for(let o=u[s];o<u[s+1];o++){let s=d[o],[u,m]=[s+10,s+20];B(e[s+1],e[u+1],e[m+1])>i[1]||V(e[s+1],e[u+1],e[m+1])<t[1]||B(e[s],e[u],e[m])>i[0]||V(e[s],e[u],e[m])<t[0]||B(e[s+2],e[u+2],e[m+2])>i[2]||V(e[s+2],e[u+2],e[m+2])<t[2]||(l(s),r===V(f,c[0])&&n===V(p,c[1])&&a(s))}}},p=t.filter(e=>e[2]).map(([e,t])=>[e*10,(e+t)*10]),m=[0,0,0];return{near:f,ray(t,n,r,i){let a=1/0,o=t.map((e,t)=>e+n[t]*r);return f(t.map((e,t)=>B(e,o[t])),t.map((e,t)=>V(e,o[t])),o=>{if(p.some(([e,t])=>o>=e&&o<t))return;H(e,o,m);let s=m[0]*n[0]+m[1]*n[1]+m[2]*n[2];if(s>-.001)return;let c=((e[o]-t[0])*m[0]+(e[o+1]-t[1])*m[1]+(e[o+2]-t[2])*m[2])/s;c<0||c>r||c>=a||U(e,o,t[0]+n[0]*c,t[1]+n[1]*c,t[2]+n[2]*c,m)&&(a=c,[i[0],i[1],i[2]]=m)}),a}}}var G=[[1,0,0],[0,1,0],[0,0,1]],K=G.map(e=>[-1,1].map(t=>o(e.map(e=>e*t+1e-4)))),q=(e,t,n,r)=>{let i=n+Math.ceil(n*k);return{at:e,size:t*3*10,n:i,cap:n,life:r,next:0,who:new Float32Array(i*5),dirty:new Uint8Array(i)}},J=(e,r,i,{shots:s,booms:f,shotLife:v,boomLife:y})=>{let b=q(0,20,s,v),x=q(b.n*b.size,384,f,y),S=[b,x],C=new Float32Array(x.at+x.n*x.size),w=new Float32Array(3456),T=c(29),k=()=>T()/n,L=g[e.def.scenery??`city`]??h.PLAIN,R=0,B=[0,0,0],V=({who:e,n:t},n,r)=>{let i=0;for(let a=0;a<t*5;a+=5)if(e[a+4]>R+3){let[t,o,s]=[e[a]-n[0],e[a+1]-n[1],e[a+2]-n[2]];i+=+(t*t+o*o+s*s<(.45*(r+e[a+3]))**2)}let a=1/(1+I*i);return a<.22?0:a},U=(e,t,n)=>{let[a,o]=[[...e.p],[...e.p]];e.axes.forEach((t,n)=>{for(let r=0;r<3;r++)a[r]+=Math.min(t[r]*e.lo[n],t[r]*e.hi[n]),o[r]+=Math.max(t[r]*e.lo[n],t[r]*e.hi[n])});let s=0;return i.near(a,o,i=>{if(s>=0&&(H(r,i,B),n(i))){let n=z(r,i,e,w,s*9,t-s);s=n<0?-1:s+n}}),s},W=(e,{p:t,axes:n},r,i,o,s)=>{let c=e.next;e.next=(c+1)%e.n;let l=k()*97,u=R+e.life,d=e.at+c*e.size;C.fill(0,d,d+e.size);for(let e=0;e<r*9;e+=3){let[r,c,f]=[w[e],w[e+1],w[e+2]];for(let e=0;e<3;e++)C[d+e]=t[e]+n[0][e]*r+n[1][e]*c+n[2][e]*f;C[d+3]=l,C[d+4]=r/i,C[d+5]=c/i,C[d+6]=f/i,C[d+7]=o+a(s)*.99,C[d+8]=R,C[d+9]=u,d+=10}e.who.set([t[0],t[1],t[2],i,u],c*5),e.dirty[c]=1;let f=(c-e.cap+e.n)%e.n;if(e.who[f*5+4]>R+3){let t=e.at+f*e.size;e.who[f*5+4]=R+3;for(let n=t+9;n<t+e.size;n+=10)C[n]=C[n]&&R+3;e.dirty[f]=1}},J=t=>!!e.def.doors?.some(e=>t.every((t,n)=>t>e.min[n]-.05&&t<e.max[n]+.05));return{v:C,runs(e){for(let{at:t,size:n,n:r,who:i}of S){let a=-1;for(let o=0;o<=r;o++){let s=o<r&&i[o*5+4]>R;s&&a<0?a=o:!s&&a>=0&&(e((t+a*n)/10,(o-a)*n/10),a=-1)}}},time:()=>R,update:e=>void(R+=e),hit(t,n,r,a=1){if(l(r,r)<1e-6)return;let s=o(r),[c,f]=A,m=n.map((e,t)=>e-s[t]*c),g=[0,0,0];if(u(e,m,s,c+f)>=c+f)return;let _=i.ray(m,s,c+f,g);if(_>c+f)return;let v=m.map((e,t)=>e+s[t]*_),y=E[t][d(e,v,g)];if(!y||J(v))return;let x=y[1]*a*(1+D*(2*k()-1)),S=y[2]*V(b,v,x);if(!S)return;let C=o(p(Math.abs(g[1])<.9?[0,1,0]:s,g)),w=[C,p(g,C),g];for(let e=0,t=x;e<5;e++,t*=F){let e={p:v,axes:w,lo:[-t,-t,-t*M],hi:[t,t,t*M]},n=U(e,20,()=>l(B,g)>j);if(n>=0){if(n){let r=L===h.PALE&&Math.abs(g[1])<.5;W(b,e,n,t,y[0]+(r?L:0),S)}return}}},boom(n,i){let{water:a}=e.def;if(a!==void 0&&n[1]<=a+t.WET)return;let o=[...n],s=[0,0,0];for(let t=0;t<3;t++){let n=u(e,o,K[t][1],2*P),r=u(e,o,K[t][0],2*P);s[t]=t===1?r:Math.min(n,r),o[t]+=n+r<.7?(n-r)/2:Math.max(P-r,0)-Math.max(P-n,0)}let c=L===h.TIGHT&&Math.min(s[0],s[2])>=Math.min(s[1],.7)?h.PLAIN:L,l=Math.min(i,4)*(1+D*(k()-.5))*(c===h.TIGHT?_:1);for(let t=0;t<5;t++,l*=F){let[t,n]=[[0,0,0],[0,0,0]];for(let r=0;r<3;r++)n[r]=Math.min(l,u(e,o,K[r][1],l)+N),t[r]=-Math.min(l,u(e,o,K[r][0],l)+N);let i={p:o,axes:G,lo:[-l,-l,-l],hi:[l,l,l]},a=U(i,384,e=>{for(let e=0;e<3;e++){let r=Math.abs(B[e])>.5;i.lo[e]=r?-l:t[e],i.hi[e]=r?l:n[e]}return B[0]*(o[0]-r[e])+B[1]*(o[1]-r[e+1])+B[2]*(o[2]-r[e+2])>.02});if(a===0)return;if(a>0){let e=O*V(x,o,l*.6);e&&W(x,i,a,l,m.SOOT+c,e);return}}},sent(e){for(let{at:t,size:n,dirty:r}of S)for(let i=0;i<r.length;i++)r[i]&&(r[i]=0,e(t+i*n,n))}}},Y=Object.fromEntries(Object.entries(m).map(([e,t])=>[e,`${t}.5`])),[X,Z]=[`2.2`,`.12`],ee=`#version 300 es
precision highp float;
layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec2 c;
uniform mat4 m;uniform vec3 E;uniform vec2 T;
out vec3 q;flat out vec3 k;out float A;
void main(){
if(T.x>=c.y){gl_Position=vec4(2,2,2,1);return;}
float g=T.x-c.x,d=distance(a.xyz,E);
q=b.xyz;k=vec3(mod(floor(b.w),8.),a.w,floor(b.w/8.)*8.);
A=fract(b.w)*(k.x<${Y.SCORCH}?smoothstep(.4,${X},g):k.x<${Y.SOOT}?smoothstep(0.,${Z},g):1.)
*clamp((c.y-T.x)/${3 .toFixed(1)},0.,1.)*exp(-T.y*d);
gl_Position=m*vec4(a.xyz+(E-a.xyz)/max(d,1e-3)*min(d*.2,.012+.004*d),1);}`,te=`#version 300 es
precision highp float;
in vec3 q;flat in vec3 k;in float A;out vec4 o;
float px;
float h(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float h3(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f*=f*(3.-2.*f);vec2 e=vec2(0,1);
return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),
mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float S(float e,float x){float w=max(px*.7,.03);return 1.-smoothstep(e-w,e+w,x);}
void main(){
px=max(length(dFdx(q)),length(dFdy(q)));
float far=1.-smoothstep(.45,1.,px);
if(A*far<.004)discard;
vec2 p=q.xy;vec3 c=vec3(1);float r=length(p),s=k.y;
float fine=1.-smoothstep(.12,.3,px);
bool pale=k.z==${h.PALE}.;vec3 bare=vec3(3,3.15,3.2);
if(k.x<${Y.SCORCH}){
float e=r+((n(p*2.6+s)-.5)*.75+(n(p*7.+s*3.)-.5)*.35*fine)*min(1.,r*2.5);
c=mix(c,pale?bare:vec3(.72,.69,.66),S(pale?.84:.74,e));c=mix(c,vec3(.44,.41,.39),S(.5,e));c=mix(c,vec3(.2,.18,.17),S(.27,e));
c=mix(c,vec3(.55),step(.84,n(p*9.+s))*S(.9,r)*step(.5,r)*fine);
c=mix(vec3(1),c,S(.95,r));
}else if(k.x<${Y.SOOT}){
r=length(q);vec3 w=q/max(r,1e-3);
float y=k.z==${h.TIGHT}.?.4:1.;
float e=r*(1.05+.57*y-1.15*y*(.62*n3(w*3.1+s)+.38*n3(w*8.+s*2.)))+(n3(q*6.+s)-.5)*.34*y-.08*(1.-y)+(n3(q*17.+s)-.5)*.14*fine;
vec3 u=cross(dFdx(q),dFdy(q));
c=mix(c,pale&&abs(u.y)<0.5*length(u)?bare*.62:vec3(.8,.78,.76),S(.88,e));c=mix(c,vec3(.55,.52,.5),S(.68,e));c=mix(c,vec3(.3,.27,.25),S(.46,e));
c=mix(vec3(1),c,S(.96,r));
}else if(k.x<${Y.CHIP}){
float e=r+(n(p*3.4+s)-.5)*.7*min(1.,r*2.5)+(n(p*9.+s)-.5)*.2*fine;
c=mix(c,vec3(.8),S(.9,e+.1));
c=mix(c,p.y+(n(p*4.+s)-.5)*.5>0.?pale?bare*.7:vec3(.55,.54,.53):pale?bare:vec3(1.16,1.15,1.12),S(pale?.9:.62,e));
c=mix(c,vec3(.17),S(.3,e));c=mix(vec3(1),c,S(.95,r));
}else if(k.x<${Y.DENT}){
float e=r+(n(p*3.+s)-.5)*.35;
c=mix(c,vec3(.7),S(.8,e));c=mix(c,p.y>.1?vec3(.5):pale?bare:vec3(1.4),S(.52,e));c=mix(c,vec3(.2),S(.33,e));
}else if(k.x<${Y.STAR}){
float a=atan(p.y,p.x)*1.11408+(n(p*4.+s)-.5)*.12*r+s,i=mod(floor(a+3.5),7.);
float l=abs(fract(a+.5)-.5+(h(vec2(i,s+5.))-.5)*.5)*r/1.11408,w=.016+px*.6;
float t=(1.-smoothstep(w*.5,w*1.6,l))*S(.45+.5*h(vec2(i,s)),r);
t=max(t,(1.-smoothstep(w*.5,w*1.6,abs(r-.32-.1*n(p*5.+s))))*step(.45,h(vec2(i+9.,s))));
c=mix(c,vec3(1.75),t*.9);c=mix(c,vec3(.25),S(.11,r+(n(p*9.+s)-.5)*.08));
}else if(k.x<${Y.GASH}){
float a=s*1.7,x=dot(p,vec2(cos(a),sin(a))),y=dot(p,vec2(-sin(a),cos(a)))+(n(vec2(x*4.,s))-.5)*.14;
float w=.12*sqrt(max(1.-x*x*1.25,0.))*(.7+.6*n(vec2(x*6.+s,3)));
c=mix(c,pale?bare:vec3(1.16),(1.-smoothstep(w,w+max(px,pale?.12:.05),abs(y+.05)))*step(.01,w));
c=mix(c,vec3(.2),(1.-smoothstep(w*.75,w*.75+max(px,.03),abs(y)))*step(.01,w));
}else{
float e=r+(n(p*3.+s)-.5)*.5;
c=mix(c,vec3(.86),S(.85,e));
c=mix(c,mix(vec3(1.14),vec3(.58),smoothstep(-.2,.2,p.y)),1.-smoothstep(.3,.62,e));
c=mix(vec3(1),c,S(.95,r));}
o=vec4(mix(vec3(1),c,A*far),1);}`,ne=(e,t,n,i)=>{let a=f(t.def)[3],o,c,l,u,d=!0,p=(t,r)=>e.bufferSubData(e.ARRAY_BUFFER,t*4,n.v,t,r),m=0,h=(e,t)=>void(m+=t),g=(t,n)=>e.drawArrays(e.TRIANGLES,t,n);return{setup(){[o,c]=r(e,ee,te,[`m`,`E`,`T`]),e.bindVertexArray(l=e.createVertexArray()),e.bindBuffer(e.ARRAY_BUFFER,u=e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,n.v,e.DYNAMIC_DRAW),[4,4,2].reduce((t,n,r)=>(e.enableVertexAttribArray(r),e.vertexAttribPointer(r,n,e.FLOAT,!1,40,t*4),t+n),0),d=!0},draw(t,r){return m=0,n.runs(h),!m&&!d?!1:(e.useProgram(o),e.bindVertexArray(l),e.bindBuffer(e.ARRAY_BUFFER,u),n.sent(p),e.uniformMatrix4fv(c.m,!1,t),e.uniform3fv(c.E,r),e.uniform2f(c.T,n.time(),a),s(e,i.layers,!1),e.enable(e.BLEND),e.blendFunc(e.ZERO,e.SRC_COLOR),e.depthMask(!1),n.runs(g),d&&!m&&g(0,3),d=!1,e.depthMask(!0),e.disable(e.BLEND),s(e,i.layers,!0),!0)},free(){e.deleteProgram(o),e.deleteVertexArray(l),e.deleteBuffer(u)}}},Q=6,re=({def:e})=>{let[t,n,r,i]=e.brushes.reduce((e,t)=>[Math.min(e[0],t.min[0]),Math.min(e[1],t.min[2]),Math.max(e[2],t.max[0]),Math.max(e[3],t.max[2])],[1/0,1/0,-1/0,-1/0]);return[t-Q,n-Q,r+Q,i+Q]},$=new WeakMap,ie=async(t,n,r,i,a,o)=>{let s=$.get(i);s||$.set(i,s=e(W(i,a,re(n))));let c=J(n,i,await s,o);return{...ne(t,n,c,r),book:c}};export{ie as createMarks};