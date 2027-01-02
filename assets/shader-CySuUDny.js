import{a as e,c as t,i as n,m as r,n as i,o as a,r as o,s,t as c}from"./glsl-D_qm9fh_.js";var l=e=>`vec3(${e.map(e=>r(e)).join(`,`)})`,u=({sea:[e,t,n],turf:r})=>`#define NOCHAR
#define SEA_NEAR ${l(e)}
#define SEA_DEEP ${l(t)}
#define SEA_TAKE ${l(n)}
`+(r?`#define TURF
#define TURF_RGB ${l(r.rgb)}
`:``),d=e=>e.open?.water===void 0?``:`#define WATERLINE ${r(e.open.water)}
#define LITTER_X 1e5
#define PAVED
`,f={defines:(e,t)=>e.scenery===`beach`&&t?`#define BEACH
`+d(e)+(e.cove?u(e.cove):``):``,prints:e=>!!e.relief&&e.scenery===`beach`,glsl:{head:c,sky:a,noise:i,own:o,rock:e,surface:t,spec:s,reflect:n}};export{f as t};