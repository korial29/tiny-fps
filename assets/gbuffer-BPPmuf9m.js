import{Im as e,jm as t}from"./index-D36j75mB.js";import{O as n}from"./data-D6Grd7YD.js";var r={REST:2,MAP:3,LEAF:4,BODY:5,FOE:6},i=`vec2 oc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
vec3 od(vec2 p){vec3 n=vec3(p,1.-abs(p.x)-abs(p.y));float t=max(-n.z,0.);n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t);return normalize(n);}
`,a=`layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform vec4 Fe[16];uniform int Fn;
${i}`,o=`if(Z>1.5)o1=vec4(0);else{vec3 pv=normalize(E-P),pn=normalize(N);if(dot(pn,pv)<0.)pn=-pn;float pk=${r.MAP}.;
#ifdef FADE
pk=${r.LEAF}.;
#endif
#ifdef FLESH
pk=${r.BODY}.;for(int i=0;i<16;i++){if(i>=Fn)break;vec4 e=Fe[i];vec2 q=P.xz-e.xz;if(dot(q,q)<${(n*n).toFixed(2)}&&P.y>e.y-.2&&P.y<e.y+e.w)pk=${r.FOE}.+float(i);}
#endif
if(C.z<-1.5)pk=${r.REST}.;
o1=vec4(oc(pn),length(P-E),pk+min(max(dot(pn,pv),0.),.99));}
`,s=`if(Z<1.5&&C.z>0.&&fract(C.z)>${t/4}&&fract(C.z)<.5)o1.x+=4.;
`,c=[`Fe`,`Fn`],l=`void main(){o1=Y>.5||Z>1.5?vec4(0):vec4(0,0,length(P-E),${r.REST});`,u=t=>{if(!t.includes(`out vec4 o;`)||!t.includes(`//PIXEL_OUT
`))throw Error(`pixel: a scene shader without its seams`);return t.replace(`out vec4 o;`,a).replaceAll(`void main(){`,l).replace(e,t.includes(`//PIXEL_GROUND
`)?o+s:o)};export{u as i,c as n,i as r,r as t};