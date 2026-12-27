// The contour's program (Programs.outline): the bodies' vertices (VERT, under OUTLINE) pushed out
// along their normals by a width on the screen, in one flat colour.
import { LINE_RGB } from './data';

/** The contour's uniforms besides the vertex shader's: Lw. */
export const LINE_UNIFORMS = ['Lw'];

/** Declared in VERT under OUTLINE. Lw: the width in clip units along x and y, the picture's aspect, and the depth it is drawn at (over 1: its own). */
export const LINE_HEAD = `#ifdef OUTLINE
uniform vec4 Lw;
#endif
`;

/** The end of VERT's main() under OUTLINE: the point moved the way its normal goes on the screen. What the near plane cuts keeps its own depth, to be cut still. */
export const LINE_PUSH = `#ifdef OUTLINE
if(Y<.5){vec4 q=m*vec4(N,0);vec2 d=(q.xy*gl_Position.w-gl_Position.xy*q.w)*vec2(Lw.z,1);
gl_Position.xy+=d/max(length(d),1e-6)*Lw.xy*gl_Position.w;
if(Lw.w<1.&&gl_Position.z>-gl_Position.w)gl_Position.z=Lw.w*gl_Position.w;}
#endif
`;

/** One flat colour; the smoke and the hair's cards draw none, as in the shadow maps (FRAG's DEPTH). */
export const LINE_FRAG = `#version 300 es
precision highp float;in vec4 C;out vec4 o;
void main(){if(C.z<-2.5||(C.z<-1.3595&&C.z>-1.3895))discard;o=vec4(${LINE_RGB.join(',')},1);}`;
