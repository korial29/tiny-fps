import{a as e,c as t,i as n,n as r,o as i,p as a,r as o,s,t as c}from"./glsl-BpSDSKun.js";var l=e=>`vec3(${e.map(e=>a(e)).join(`,`)})`,u=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${l(e)}
#define SEA_DEEP ${l(t)}
#define SEA_TAKE ${l(n)}
`+(r?`#define TURF
#define TURF_RGB ${l(r.rgb)}
`:``),d=e=>e.open?.water===void 0?``:`#define WATERLINE ${a(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,f={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+d(e)+(e.cove?u(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:c,sky:i,noise:r,own:o,rock:e,surface:t,spec:s,reflect:n}};export{f as t};