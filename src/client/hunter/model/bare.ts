// The Hunter's bare head (the user, 2026-12-23: the conquest's Krigare shown without his helmet,
// after his face on the HUD: blue eyes, fangs), in the parts hunterRig() swaps for the helmet's:
// the hide (face.ts), the neck (neck.ts), the crown (crown.ts), the dreadlocks (locks.ts), the brow, the
// glowing eyes and the teeth. Built on the first picture that asks for it, never in a match.
import { STRIDE, add, mix, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { tube } from '../../shape/sweep';
import {
  BONE,
  BROW,
  EYE,
  EYE_BLUE,
  EYE_CORE,
  EYE_RIM,
  FACE_SPOTS,
  ROOT,
  SEAT,
  SHADE,
  SLIT,
  SOCKET,
  TEETH,
  TRAIL,
} from '../data/face';
import { band, spikes } from './crown';
import { faceAt, seated, skull, spotted, stripes } from './face';
import { HEAD_AHEAD, HEAD_RISE } from '../constants';
import { headHide, spots } from './hide';
import { locks } from './locks';
import type { Strand } from './locks';
import { neck } from './neck';
import type { Model } from './types';

/** The glow's layer: its colour as it is, whatever the light. */
const GLOW = -2;

/** The eyes: two slanted almonds, pointed at both corners, a white-hot core in the blue; `shut`, the lids down to a slit low in the socket. */
function eyes(out: number[], lod: 0 | 1, shut = 0) {
  const [n, m] = lod ? [14, 8] : [6, 2];
  const [[ax, ay], [bx, by]] = [EYE.inner, EYE.outer];
  for (const s of [-1, 1]) {
    grid(
      out,
      m,
      n,
      (i, j) => {
        const [u, v] = [j / n, (i / m) * 2 - 1];
        const t = s > 0 ? u : 1 - u;
        const w = Math.max(0, Math.sin(Math.PI * t)) ** 0.75;
        const h = EYE.open * w * (v * (1 - 0.94 * shut) - 0.45 * shut);
        const x = ax + (bx - ax) * t - h * 0.45;
        const y = ay + (by - ay) * t + h * 0.9;
        const p = faceAt(s * x, y, -EYE.in + EYE.bulge * w * (1 - v * v));
        const r = Math.hypot((t - 0.45) * 2.6, v * 1.15);
        return [
          p,
          [0, 0, -1],
          mix(mix(EYE_CORE, EYE_BLUE, ease((r - 0.2) / 0.35)), EYE_RIM, ease((r - 0.75) / 0.5)),
        ];
      },
      GLOW,
    );
  }
}

/** The heavy brow over each socket, a fold of the hide, dark over the eye. */
function brow(out: number[], lod: 0 | 1) {
  for (const s of [-1, 1]) {
    const path = BROW.map(([x, y, , o]) => faceAt(s * x, y, o));
    tube(
      out,
      path,
      i => [BROW[i][2], BROW[i][2] * 1.15],
      lod ? 10 : 6,
      (p, _, a) => {
        const up = Math.cos(2 * Math.PI * a);
        const c = headHide(seated(p), [0, up, -Math.sqrt(1 - up * up)])[0] as Vec3;
        return mix(c, c.map(v => v * SHADE * 0.6) as Vec3, ease(0.45 - up));
      },
    );
  }
}

/** The nose's two slits. */
function slits(out: number[], lod: 0 | 1) {
  const [ax, ay, bx, by, w] = SLIT;
  for (const s of [-1, 1]) {
    const path = [0, 0.33, 0.67, 1].map(t => faceAt(s * (ax + (bx - ax) * t), ay + (by - ay) * t));
    tube(
      out,
      path,
      i => [w * [0.1, 1, 0.9, 0.1][i], w * [0.1, 1, 0.9, 0.1][i]],
      lod ? 8 : 5,
      () => SOCKET,
    );
  }
}

/** The fangs and teeth: pointed cones, darker at the root. */
function teeth(out: number[], lod: 0 | 1) {
  const steps = lod ? 6 : 3;
  for (const [x, root, tip, wide, inset, end] of TEETH) {
    for (const s of [-1, 1]) {
      const path = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const y = root + (tip - root) * t;
        return faceAt(s * x * (1 - 0.06 * t), y, -inset + (inset - end) * t);
      });
      tube(
        out,
        path,
        i => {
          const r = Math.max(wide * (1 - (i / steps) ** 1.5), 1e-5);
          return [r, r];
        },
        lod ? 8 : 5,
        (_, i) => mix(ROOT, BONE, ease(i / steps / 0.35)),
        [0, 0, 1],
      );
    }
  }
}

const heads: Partial<Record<number, Record<string, number[]>>> = {};
const strands: Partial<Record<number, Strand[]>> = {};
/** Which floats of 'Bare crown' are its spikes: from, to. */
const spiked: Partial<Record<number, [number, number]>> = {};
const shut: Partial<Record<number, number[]>> = {};
/** What of the bare head moves (hair.ts): its dreadlocks, each apart, and its eyes shut, vertex for vertex as open. */
export const bareLife = (lod: 0 | 1 | 2): { strands: Strand[]; shut: number[] } => {
  bareHead(lod);
  return { strands: strands[+!!lod]!, shut: shut[+!!lod]! };
};

/** Which floats of its part 'Bare crown' are the spikes, from and to: the Jarl has none (jarl/head.ts). */
export const bareSpikes = (lod: 0 | 1 | 2): [number, number] => {
  bareHead(lod);
  return spiked[+!!lod]!;
};

/** The bare head's parts at `lod` (2 as 1: only the character picture draws it), each built once, seated as the helmet. */
export const bareHead = (lod: 0 | 1 | 2): Record<string, number[]> => {
  const at = lod ? 1 : 0;
  if (heads[at]) {
    return heads[at]!;
  }
  const make = (...builds: ((out: number[], lod: 0 | 1) => void)[]) => {
    const out: number[] = [];
    builds.forEach(b => b(out, at));
    return out;
  };
  /** The same at the head's own size, on the neck (SEAT): the places, and the normals the other way. */
  const seat = (v: number[]) => {
    for (let i = 0; i < v.length; i += STRIDE) {
      const p = seated([v[i], v[i + 1], v[i + 2]]);
      const n = unit(SEAT.size.map((k, c) => v[i + 3 + c] / k) as Vec3);
      for (let c = 0; c < 3; c++) {
        [v[i + c], v[i + 3 + c]] = [p[c], n[c]];
      }
    }
    return v;
  };
  // The hide's round spots run from the neck on over the jaw and the temples.
  const hide = make(skull);
  const faces: [number, number][] = [];
  for (let i = 0; at && i < hide.length; i += 3 * STRIDE) {
    const p = hide.slice(i, i + 3) as Vec3;
    if (spotted(p)) {
      faces.push([i, FACE_SPOTS * headHide(seated(p), hide.slice(i + 3, i + 6) as Vec3)[1]]);
    }
  }
  const dots = spots(seat(hide), faces);
  const m: Model = { lod: at, parts: {}, out: [] };
  strands[at] = locks(m).map(k => {
    /** How far ahead what of the lock is at the height `y` goes with the head. */
    const ahead = (y: number) => HEAD_AHEAD * span(y, TRAIL[0], TRAIL[1]);
    const v = m.parts[k.part];
    for (let i = k.from; i < k.to; i += STRIDE) {
      v[i + 2] -= ahead(v[i + 1]);
    }
    return {
      ...k,
      at: t => {
        const p = k.at(t);
        return add(p, [0, HEAD_RISE, -ahead(p[1])]);
      },
    };
  });
  const crown = make(band);
  const from = crown.length;
  spikes(crown, at);
  spiked[at] = [from, crown.length];
  brow(crown, at);
  const head: Record<string, number[]> = {
    ...m.parts,
    'Bare neck': make(neck),
    'Bare skull': hide.concat(seat(make(stripes, slits)), dots),
    'Bare crown': seat(crown),
    'Bare eyes': seat(make(eyes)),
    'Bare fangs': seat(make(teeth)),
  };
  shut[at] = seat(make((out, l) => eyes(out, l, 1)));
  for (const [name, v] of [...Object.entries(head), ['Bare shut', shut[at]!] as const]) {
    // The locks are there already, and the neck leans there from its foot (neck.ts).
    const ahead = /^Dreads|neck/.test(name) ? 0 : HEAD_AHEAD;
    for (let i = 1; i < v.length; i += STRIDE) {
      v[i] += HEAD_RISE;
      v[i + 1] -= ahead;
    }
  }
  return (heads[at] = head);
};
