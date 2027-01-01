// The Jarl drawn on a posed runner: his skin, then what he wears and holds, by his look (state.ts).
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { turn } from '../rig';
import type { Quat } from '../rig';
import { placeHunterPart } from '../soldier/hunter';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Dress } from '../soldier/types';
import { SHED } from './acts/data';
import type { Shed } from './acts/shed';
import { axe, halfAxe, heldAxe, SPIN } from './axe';
import { flesh } from './body';
import { fists, gauntlets, onHaft, openHand } from './claws';
import { flightAt } from './flight';
import { face, locks, mask } from './head';
import { maskPart } from './mask';
import { lightClaws, lightFlying, lightHeld } from './light';
import { pack } from './pack';
import { belt, bracers, cuirass, legs, shoulders, spots } from './plates';
import { JOINT as J } from '../rig';
import { jarlPose } from './rest';
import { bend, hungAt, tailor } from './skin';
import type { Suit, Tailor } from './skin';
import { ARMS, HANDS, aloft } from './state';
import type { JarlLook } from './state';
import { trophies } from './trophies';

type Build = (t: Tailor, lod: number) => void;
/** How the hand `i` is in the look `l` (HANDS). */
const handOf = (l: JarlLook, i: number) =>
  l.hands?.[i] ?? [HANDS.HAFT, HANDS.OPEN, HANDS.CLAW][l.arms];
const PARTS: [key: string, when: (l: JarlLook) => boolean, build: Build[]][] = [
  ['body', () => true, [(t, lod) => spots(t, flesh(t, lod), lod)]],
  ['wear', () => true, [cuirass, shoulders, bracers, legs, belt, pack, trophies]],
  ['locks', () => true, [locks]],
  ['mask', l => l.mask, [mask]],
  ['face', l => !l.mask, [face]],
  ['axe', l => l.arms === ARMS.AXE, [heldAxe]],
  ['haft R', l => handOf(l, 0) === HANDS.HAFT, [onHaft(0)]],
  ['haft L', l => handOf(l, 1) === HANDS.HAFT, [onHaft(1)]],
  ['open R', l => handOf(l, 0) === HANDS.OPEN, [openHand(0)]],
  ['open L', l => handOf(l, 1) === HANDS.OPEN, [openHand(1)]],
  ['claws', l => l.arms === ARMS.CLAWS, [fists, gauntlets]],
];
/** The levels a runner is drawn at: far, near and close. */
export const LODS = [0, 1, 3];

const suits = new Map<string, Suit>();
/** Pieces the same near and close (his face is a class's own, of two levels): built once. */
const SAME = ['face'];
const suitOf = (key: string, lod: number, build: Build[]): Suit => {
  lod = SAME.includes(key) ? Math.min(lod, 1) : lod;
  const k = `${key} ${lod}`;
  let s = suits.get(k);
  if (!s) {
    const t = tailor();
    build.forEach(b => b(t, lod));
    suits.set(k, (s = t.done()));
  }
  return s;
};

/** What he throws off (acts/shed.ts), round the hand that lets it go. */
const loose: Record<Shed['key'], (lod: number) => number[]> = {
  butt: lod => halfAxe(lod, SHED.breaks, false, 0),
  head: lod => halfAxe(lod, SHED.breaks, true, SHED.left),
  mask: maskPart,
};
const looseOf = new Map<string, number[]>();
const pieceOf = (key: Shed['key'], lod: number): number[] => {
  const k = `${key} ${lod}`;
  let v = looseOf.get(k);
  if (!v) {
    looseOf.set(k, (v = loose[key](lod)));
  }
  return v;
};

/** The names his pieces have in the store: on the bone `j`, hung, thrown off. */
const NAME = {
  on: (key: string, lod: number, j: number) => `jarl ${key} ${lod} ${j}`,
  hung: (key: string, lod: number, i: number) => `jarl ${key} ${lod} hung ${i}`,
  loose: (key: string, lod: number) => `jarl loose ${key} ${lod}`,
};
/** Puts `v` in the store as `name`, as the frame that first shows it would. */
const stow = (name: string, v: number[]) => void mesh(name, o => placeHunterPart(o, v, ORIGIN, ID));

/** The axe in flight: finely drawn whatever his distance, it comes at the player. */
const FLYING = 'jarl axe out';
const flying = (o: Out, at: Vec3, q: Quat): void => placeHunterPart(o, axePart(3), at, q);

const joints: Vec3[] = [];
/** Draws him in the look `l` on the runner `d`, facing `yaw`: on his own bones in his fight (acts/), else on the runner's pose. */
export const drawJarl = (d: Dress, l: JarlLook, yaw: number): void => {
  const { out, s, r, rigid } = d;
  const lod = d.lod > 2 ? 3 : Math.min(d.lod, 1);
  const { x, y, z } = r.p;
  const { giant } = r;
  const own = giant && !r.pin;
  const pos = own ? s.pos : jarlPose(s.pos, s.rot, [x, y, z], yaw, joints);
  if (own) {
    l = giant.look;
    for (const { key, at, rot } of giant.shed) {
      const v = pieceOf(key, lod);
      rigid(NAME.loose(key, lod), at, rot, (o, a, q) => placeHunterPart(o, v, a, q));
    }
  }
  const rot = s.rot as Quat[];
  // Out of his hand, his axe is drawn where it flies, till his hand has it again: never in both.
  const low = own ? giant.b.grip[2] : 0;
  const away = !!own && flightAt(giant.flight, pos[J.HAND_R], rot[J.HAND_R], low, aloft);
  if (own) {
    aloft.on = away;
    aloft.ground = r.p.ground;
    [aloft.chest[0], aloft.chest[1], aloft.chest[2]] = pos[J.CHEST];
  }
  if (away) {
    rigid(FLYING, aloft.at, aloft.q, flying);
    lightFlying(aloft.at, aloft.q, 1 - d.k);
  } else if (l.arms === ARMS.AXE) {
    lightHeld(pos[J.HAND_R], rot[J.HAND_R], low, 1 - d.k);
  } else if (l.arms === ARMS.CLAWS) {
    lightClaws(pos[J.HAND_R], rot[J.HAND_R], false, 1 - d.k);
    lightClaws(pos[J.HAND_L], rot[J.HAND_L], true, 1 - d.k);
  }
  for (const [key, when, build] of PARTS) {
    if (!when(l) || (away && key === 'axe')) {
      continue;
    }
    const suit = suitOf(key, lod, build);
    bend(out, suit.soft, pos, rot);
    for (const [j, v] of suit.rigid) {
      // His fist lower on the haft than it is modelled: the axe as far on, the way of its head.
      const on = low && key === 'axe' ? turn(rot[j], [0, 0, -low]) : [0, 0, 0];
      const spot = pos[j].map((v, i) => v + on[i]) as Vec3;
      rigid(NAME.on(key, lod, j), spot, rot[j], (o, at, q) => placeHunterPart(o, v, at, q));
    }
    suit.hung.forEach((h, i) => {
      const [at, q] = hungAt(h, pos, rot);
      rigid(NAME.hung(key, lod, i), at, q, (o, a, r) => placeHunterPart(o, h.v, a, r));
    });
  }
};

export const jarlSteps = (): (() => void)[] => [
  // Into the store too, all he may show: his first close view sent 9 MB in its frame, and the axe, mask,
  // face and claws of his RISE 6 MB more (2026-12-25). The frame the axe leaves his hand sends nothing new.
  () => void mesh(FLYING, o => flying(o, ORIGIN, ID)),
  ...LODS.flatMap(lod => [
    ...PARTS.map(([key, , build]) => () => {
      const { rigid, hung } = suitOf(key, lod, build);
      rigid.forEach(([j, v]) => stow(NAME.on(key, lod, j), v));
      hung.forEach((h, i) => stow(NAME.hung(key, lod, i), h.v));
    }),
    ...(Object.keys(loose) as Shed['key'][]).map(
      key => () => stow(NAME.loose(key, lod), pieceOf(key, lod)),
    ),
  ]),
];

/** How many vertices each piece has at `lod`: whole on a bone, bent across two (skin.ts). */
export const counted = (lod: number): [key: string, rigid: number, soft: number][] =>
  PARTS.map(([key, , build]) => {
    const { rigid, hung, soft } = suitOf(key, lod, build);
    const stiff = [...rigid.map(([, v]) => v), ...hung.map(h => h.v)];
    return [key, stiff.reduce((n, v) => n + v.length / STRIDE, 0), soft.t.length];
  });
/** The axe round the middle it spins about, for its flight: the haft up y, the edge towards -z. */
export const axePart = (lod: number): number[] => {
  const o = [...axe(lod > 2 ? 3 : Math.min(lod, 1))];
  for (let i = 0; i < o.length; i += STRIDE) {
    for (let c = 0; c < 3; c++) {
      o[i + c] -= SPIN[c];
    }
  }
  return o;
};
