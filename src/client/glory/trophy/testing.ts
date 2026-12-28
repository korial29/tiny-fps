// The trophy played whole for its test and for tuning (glory/testing.ts), and what its test measures on
// the skins as drawn: the hand on the skull, the steel at the neck, the face in the picture.
import { EXEC } from '../../../shared/constants/health';
import { nearest } from '../../../shared/maths/triangle';
import { kit } from '../../classes/kit';
import { STRIDE, add, basis, cross, dot, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Quat } from '../../rig';
import { FOV_DEG } from '../../render/constants';
import { gash } from '../../skin/gash';
import { capOf, skin } from '../../skin/pose';
import { cut } from '../../skin/severed';
import { PART } from '../../xeno/data/parts';
import { hunterPieces, placeHunterPart } from '../../soldier/hunter';
import { cutAt } from '../../soldier/maimed';
import { LIMB } from '../../../shared/types';
import { eyesOf, outsideOf } from '../testing';
import type { FoeRole, Shot } from '../testing';
import { PALM } from '../trophy';
import type { Held } from '../trophy';
import type { Move } from '../types';
import { TROPHY, TROPHY_BLADES } from './trophy';

export const ARMS = ['katana', 'claws'] as const;
export type Steel = (typeof ARMS)[number];
export const MOVE: Record<Steel, Move> = { katana: TROPHY, claws: TROPHY_BLADES };
const bout = (arm: Steel) => ({
  move: MOVE[arm],
  near: arm === 'katana' ? EXEC.REACH : EXEC.FIST,
  hunter: arm === 'claws',
});
/** In his killer's eyes. */
export const eyes = (arm: Steel, role: FoeRole, hits?: number, until?: number) =>
  eyesOf(bout(arm), role, hits, until);
/** As the others see it. */
export const outside = (arm: Steel, role: FoeRole, hits?: number, until?: number) =>
  outsideOf(bout(arm), role, hits, until);

type Tri = [Vec3, Vec3, Vec3];
const WHITE = Array.from({ length: 256 }, () => [1, 1, 1]);
const cornered = (out: number[]): Tri[] =>
  Array.from({ length: out.length / STRIDE / 3 }, (_, t) =>
    [0, 1, 2].map(k => out.slice((3 * t + k) * STRIDE, (3 * t + k) * STRIDE + 3)),
  ) as Tri[];

type Posed = { pos: Vec3[]; rot: Quat[] };
/** A body with its head where it hangs. */
const held = ({ pos, rot }: Posed, { at, q }: Held): Posed => ({
  pos: pos.map((p, j) => (j === J.HEAD ? at : p)),
  rot: rot.map((r, j) => (j === J.HEAD ? q : r)),
});
/** The foe's bare head as drawn. */
export const skullOf = ({ his: body, head }: Shot, role: FoeRole): Tri[] => {
  const out: number[] = [];
  const his = head ? held(body, head) : body;
  if (role === 'xeno') {
    // Its dome.
    kit.xeno.partsOf(1)[PART.HEAD].make(out, his.pos[J.HEAD], his.rot[J.HEAD]);
    return cornered(out);
  }
  if (role !== 'hunter') {
    skin(out, cut(1, LIMB.HEAD)[1], his as Parameters<typeof skin>[2], WHITE);
    return cornered(out);
  }
  for (const p of hunterPieces(1, false).pieces.filter(q => q.joint === J.HEAD)) {
    placeHunterPart(out, p.vertices, his.pos[J.HEAD], his.rot[J.HEAD]);
  }
  return cornered(out);
};

/** Where on him the neck is cut. */
export const nape = ({ his }: Shot, role: FoeRole): Vec3 =>
  role === 'hunter'
    ? cutAt(LIMB.HEAD, his as Parameters<typeof cutAt>[1])
    : capOf(
        role === 'xeno' ? gash(1, LIMB.HEAD)[0] : cut(1, LIMB.HEAD)[0],
        his as Parameters<typeof capOf>[1],
      );

const off = (p: Vec3, tris: Tri[]): number =>
  Math.min(
    ...tris.map(t => {
      const [u, v, w] = nearest([...p, ...t.flat()], 0, 3, 6, 9, new Float64Array(3));
      const on = [0, 1, 2].map(i => u * t[0][i] + v * t[1][i] + w * t[2][i]);
      return Math.hypot(on[0] - p[0], on[1] - p[1], on[2] - p[2]);
    }),
  );
/** Metres from the middle of his left palm's skin to the skull. */
export const palmOff = (s: Shot, role: FoeRole): number => {
  const [o, q] = [s.shown[J.HAND_L], s.mine.rot[J.HAND_L]];
  return off(add(o, turn(q, PALM)), skullOf(s, role));
};

/** Metres from the edge to where the neck is cut, and how far along the steel from its root, 0 to 1. */
export const edge = ({ blades: [a, b] }: Shot, at: Vec3): [number, number] => {
  const d = sub(b, a);
  const k = Math.min(Math.max(dot(sub(at, a), d) / dot(d, d), 0), 1);
  return [Math.hypot(...sub(mix(a, b, k), at)), k];
};

/**
 * How much of the steel is inside a man's skin below his neck, 0 to 1: of SAMPLES down its middle,
 * those from which a ray leaves the skin an odd number of times.
 */
const SAMPLES = 60;
export const sunk = ({ his, blades: [a, b] }: Shot): number => {
  const out: number[] = [];
  skin(out, cut(1, LIMB.HEAD)[0], his as Parameters<typeof skin>[2], WHITE);
  // Askew, so that it runs along no face.
  const ray = unit([0.123, 0.031, -0.992]);
  const faces = cornered(out).map(([o, u, v]) => [o, sub(u, o), sub(v, o)] as Tri);
  const crosses =
    (p: Vec3) =>
    ([o, u, v]: Tri) => {
      const n = cross(ray, v);
      const d = dot(u, n);
      if (Math.abs(d) < 1e-12) {
        return false;
      }
      const s = sub(p, o);
      const q = cross(s, u);
      const [x, y] = [dot(s, n) / d, dot(ray, q) / d];
      return x >= 0 && y >= 0 && x + y <= 1 && dot(v, q) / d > 0;
    };
  const inside = Array.from({ length: SAMPLES }, (_, i) => mix(a, b, (i + 0.5) / SAMPLES)).filter(
    p => faces.filter(crosses(p)).length % 2,
  );
  return inside.length / SAMPLES;
};

/** His head, on him or in the hand. */
export const headAt = ({ his, head }: Shot): Held =>
  head ?? { at: his.pos[J.HEAD], q: his.rot[J.HEAD] };
/** Degrees between his face and the killer's eye. */
export const facing = (s: Shot): number => {
  const { view } = s;
  const { at, q } = headAt(s);
  const skull = add(at, turn(q, [0, 0.1, 0]));
  const face = turn(q, [0, 0, -1]);
  return (Math.acos(dot(face, unit(sub(view!.at, skull)))) * 180) / Math.PI;
};
/** A place in the picture: across and down, 0 to 1 at 16:9. */
export const pictured = ({ view: v }: Shot, p: Vec3): [number, number] => {
  const [r, u, f] = basis(v!.yaw, v!.pitch, v!.roll);
  const h = 2 * Math.tan(((FOV_DEG + v!.fov) * Math.PI) / 360);
  const d = sub(p, v!.at);
  const z = dot(d, f);
  return [((dot(d, r) / z / h) * 9) / 16 + 0.5, 0.5 - dot(d, u) / z / h];
};
