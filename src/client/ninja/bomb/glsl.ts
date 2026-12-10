// The explosive bomb's fired clay (the user, 2026-12-10: a flat colour; give it a surface), spliced
// into the scene's shader (render/shader/frag.ts) under FL(): only the bodies' program runs it, and
// only the pixels of its layer pay for more than one compare.
import {
  CLAY,
  CLAY_SPEC,
  FINE,
  GRAIN,
  GRIT,
  GROG,
  GROOVE,
  HEMP,
  HEMP_SPEC,
  MOTTLE,
  PITS,
  SOOT,
  SPREAD,
  STRANDS,
  TWIST,
} from './data';

/**
 * The layer of fired clay: lit as -1, its colour worked per pixel from the place on the unit sphere
 * its vertex holds (fired() in model.ts). Clear of every band round it: the cards' (down to
 * -1.3895, which the depth pass drops), SHINE's mirror (to -1.35) and GILT's (from -1.40).
 */
export const FIRED = -1.3965;
/** The layer of the hemp cord round it (twined() in model.ts), beside it in the same clear band. */
export const TWINE = -1.3925;

const f = (n: number) => n.toFixed(4);
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(',')})`;

/**
 * Fired clay: a slow mottle of its tone, the kiln's smoke in patches gathering toward the mouth,
 * raised grains coarse and fine and pits in relief and pale grains of grog, each octave faded out once a pixel spans
 * it (no shimmer). Needs c, h, C, L, n3 (frag.ts).
 */
export const CLAY_GLSL = `float kcl=FL(step(abs(L-(${FIRED})),.001));
if(kcl>0.){vec3 q=(vec3(C.x,C.y,C.w)-${v3(CLAY)})*${f(1 / SPREAD)};float pq=max(max(length(dFdx(q)),length(dFdy(q))),1e-5);
float fg=1.-smoothstep(.3,1.,pq*${GRAIN[0]}.),ff=1.-smoothstep(.3,1.,pq*${FINE[0]}.),fi=1.-smoothstep(.4,1.2,pq*${GRIT[0]}.),fp=1.-smoothstep(.3,1.,pq*${PITS[0]}.),fr=1.-smoothstep(.3,1.,pq*${GROG[0]}.);
float mo=n3(q*${MOTTLE[0]}+1.)*.6+n3(q*${MOTTLE[1]}.+4.)*.4,so=smoothstep(.42,.78,n3(q*${SOOT[0]}+7.)*.75+.6*max(q.y-${SOOT[1]},0.));
float gr=smoothstep(.38,.78,n3(q*${GRAIN[0]}.))-.35,gf=smoothstep(.35,.8,n3(q*${FINE[0]}.+3.))-.4,gi=smoothstep(.4,.75,n3(q*${GRIT[0]}.+11.))-.35,pt=fp*smoothstep(${PITS[1]},${PITS[1] + 0.08},n3(q*${PITS[0]}.+9.)),gg=fr*smoothstep(${GROG[1]},${GROG[1] + 0.05},n3(q*${GROG[0]}.+2.));
c=${v3(CLAY)}*(1.+${MOTTLE[2]}*(mo-.5))*vec3(1.,.97+.06*mo,.95+.1*mo);c=mix(c,c*${v3(SOOT[2])},so*${SOOT[3]});
c*=(1.+fg*${GRAIN[1]}*gr+ff*${FINE[1]}*gf+fi*${GRIT[1]}*gi)*(1.-${PITS[2]}*pt);c=mix(c,${v3(GROG[2])},gg*${GROG[3]}*(1.-.6*so));
h+=fg*${GRAIN[2]}*gr+ff*${FINE[2]}*gf+fi*${GRIT[2]}*gi-${PITS[3]}*pt;}`;

/**
 * Twisted hemp: strands leaning across the cord, each round with a dark groove before the next,
 * the cord itself round across its width, a faint fibre along it; the strands fade out once a pixel
 * spans one. The way round from the sine and cosine, whose arc a pixel spans gives the fade (atan's
 * wrap would show as a line). Needs c, h, C, L, n3.
 */
export const TWINE_GLSL = `float ktw=FL(step(abs(L-(${TWINE})),.001));
if(ktw>0.){vec3 e=(vec3(C.x,C.y,C.w)-${v3(HEMP)})*${f(1 / SPREAD)};float ac=clamp(e.x,-1.,1.),an=atan(e.y,e.z)*${f(1 / (2 * Math.PI))};
float u=an*${STRANDS}.+ac*${TWIST},fu=1.-smoothstep(.15,.5,max(length(dFdx(e.yz)),length(dFdy(e.yz)))*${f(STRANDS / (2 * Math.PI))}+fwidth(ac)*${TWIST}),t=fract(u),r=sin(t*3.1416);
c=${v3(HEMP)}*(.6+.4*sqrt(max(1.-ac*ac,0.)))*(1.+fu*(.35*r-.18-.4*smoothstep(.14,0.,t)))*(1.+.14*(n3(vec3(an*400.,ac*3.,5.))-.5));h+=fu*${GROOVE}*r;}`;

/** Their sheen, set over the layer's row of the table after SPEC_OF. */
export const CLAY_SHEEN = `if(kcl>0.)R=vec2(${CLAY_SPEC[0]},${CLAY_SPEC[1]}.);if(ktw>0.)R=vec2(${HEMP_SPEC[0]},${HEMP_SPEC[1]}.);`;
