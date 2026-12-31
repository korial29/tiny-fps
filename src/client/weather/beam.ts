// The sunbeam on the bunkers (BEAM): its rays, each a ribbon along its axis turned to the eye, blended over the scene by
// pass.ts in one draw of three instances; the gap they come through and the light they lay down are in glsl.ts.
import { glf } from '../landfall/water';
import { BEAM } from './data';

const vec = (v: readonly number[]) => `vec3(${v.map(glf).join(',')})`;
const { foot, up, high, rays, rgb, near, breath } = BEAM;
const size = Math.hypot(...up);
/** The way up the beam, of length 1. */
export const UP = up.map(v => v / size);
/** Metres from the foot up to the clouds, and where that is over the plan (x, z). */
export const LONG = (high - foot[1]) / UP[1];
export const GAP = [foot[0] + UP[0] * LONG, foot[2] + UP[2] * LONG];

/** br(): how bright the beam is at the time T, about 1. */
export const BREATH = `(1.+${glf(breath[0])}*sin(T*${glf(breath[1])})*sin(T*${glf(breath[1] * 0.37)}+1.))`;

/** A ray goes a little under its foot, fading, so no end of it shows on the slopes. */
const UNDER = 14;

export const BEAM_VERT = `#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T;out vec2 U;out float a;
const vec4 Ry[${rays.length}]=vec4[](${rays.map(r => `vec4(${r.map(glf).join(',')})`).join(',')});
void main(){vec4 r=Ry[gl_InstanceID];int k=gl_VertexID;U=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.);
vec3 u=${vec(UP)},f=${vec(foot)}+vec3(r.x,0,r.y),q=E-f,x=cross(q,u);float l=length(x);
a=r.w*${BREATH}*smoothstep(${glf(near[0])},${glf(near[1])},l/r.z);
gl_Position=a<.004?vec4(2,2,2,1):m*vec4(f+u*mix(${glf(-UNDER)},${glf(LONG)},U.y)+x/max(l,1e-3)*U.x*r.z,1);}`;

/** Soft across, streaked along by the clouds' torn edge, strongest up high, thin where it reaches the ground. */
export const BEAM_FRAG = `#version 300 es
precision highp float;in vec2 U;in float a;layout(location=0)out vec4 o;
void main(){float x=1.-U.x*U.x,k=a*x*x*(.82+.18*sin(U.x*9.+1.)*sin(U.x*4.3))*smoothstep(0.,.3,U.y)*smoothstep(1.,.78,U.y)*mix(.72,1.,U.y);
o=vec4(${vec(rgb)}*k,k);}`;
