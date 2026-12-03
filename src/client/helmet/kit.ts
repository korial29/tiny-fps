import { GLOSS, STRIDE, dress, smooth } from '../mesh';
import { DETAIL, INTAKES } from './constants';
import { cheekPart } from './kit/cheeks';
import { guardPart, ventsPart } from './kit/guard';
import { intakePart } from './kit/intakes';
import { platePart } from './kit/plates';
import { roofPart } from './kit/roof';
import { shellPart } from './kit/shell';
import type { Kit } from './kit/types';
import { rimPart, visorPart } from './kit/visor';
import { scratches } from './scratches';

const kits = new Map<number, Kit>();

export const kit = (lod: number): Kit => {
  const level = Math.min(lod, 2);
  const k = kits.get(level);
  if (k) {
    return k;
  }
  const D = DETAIL[level];
  const shell = shellPart(D);
  const visor = visorPart(D.visor);
  const rim = rimPart(D.visor, level);
  const kitOut: Kit = {
    shell,
    visor,
    rim,
    guard: [],
    vents: [],
    plates: [],
    strips: [],
    intakes: [],
    cheeks: [],
    scratches: [],
    collar: [],
  };
  if (D.guard) {
    guardPart(D.guard, kitOut.guard);
  }
  if (D.vents) {
    ventsPart(kitOut.vents);
  }
  if (D.plate) {
    for (const side of [-1, 1]) {
      cheekPart(side, D.plate, kitOut.cheeks);
    }
    for (const intake of INTAKES) {
      intakePart(intake, D.plate, kitOut.intakes);
    }
    for (const side of [-1, 1]) {
      platePart(side, D.plate, kitOut.plates, kitOut.strips);
    }
  }
  if (D.plate) {
    roofPart(D.plate, kitOut.intakes);
  }
  if (D.collar) {
    kitOut.collar = dress(
      smooth(
        [
          [0.92, 0],
          [1, 1],
        ],
        D.collar,
      ),
      [1, 1, 1],
    );
  }
  // Hard and glossy (the user, 2026-11-10: reflections), then scratched close up.
  for (const v of [kitOut.shell, kitOut.guard, kitOut.plates, kitOut.intakes, kitOut.cheeks]) {
    for (let i = 8; i < v.length; i += STRIDE) {
      v[i] = v[i] == -1 ? GLOSS : v[i];
    }
  }
  if (D.vents) {
    scratches(kitOut.scratches);
  }
  kits.set(level, kitOut);
  return kitOut;
};
