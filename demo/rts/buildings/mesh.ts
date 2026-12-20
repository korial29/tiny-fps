// The three buildings' vertices for the frame (view.ts and shots.ts hand draw() to the renderer,
// play/frame/overview.ts draw): their fixed parts built once, and the parts in each holder's colour
// (red, blue, or the neutral grey) built once per colour; a frame copies them into its store.
import { teamRgb } from '../../../src/client/flag/flag';
import type { Out } from '../../../src/client/verts';
import { NEUTRAL_RGB } from './data';
import { pad, padOwner } from './pad';
import { plant, plantOwner } from './plant';
import { relay, relayOwner } from './relay';

/** Each point's building, in POINTS' order (A, B, C), and its parts in the holder's colour. */
const BUILDINGS = [
  [relay, relayOwner],
  [plant, plantOwner],
  [pad, padOwner],
] as const;

/** The fixed parts of the three, built once. */
let fixed: Float64Array | undefined;
/** The coloured parts by point and holder (-1, 0, 1 at 0, 1, 2). */
const owned = new Map<number, Float64Array>();

const made = (build: (out: number[]) => void) => {
  const out: number[] = [];
  build(out);
  return Float64Array.from(out);
};

/** The fixed parts' vertices, as built. */
export const fixedParts = () => (fixed ??= made(out => BUILDINGS.forEach(([b]) => b(out))));

/** The coloured parts of point `i` held by `owner` (-1 nobody). */
export const ownerParts = (i: number, owner: number) => {
  const key = i * 3 + owner + 1;
  let v = owned.get(key);
  if (!v) {
    const rgb = owner < 0 ? NEUTRAL_RGB : teamRgb(owner);
    owned.set(key, (v = made(out => BUILDINGS[i][1](out, rgb))));
  }
  return v;
};

const copy = (out: Out, src: Float64Array) => {
  if (Array.isArray(out)) {
    for (const x of src) {
      out.push(x);
    }
    return;
  }
  out.room(src.length).set(src, out.length);
  out.length += src.length;
};

/** The buildings into the frame's vertices, each point's lights in its holder's colour. */
export const drawBuildings = (out: Out, owners: readonly number[]) => {
  copy(out, fixedParts());
  owners.forEach((o, i) => i < BUILDINGS.length && copy(out, ownerParts(i, o)));
};
