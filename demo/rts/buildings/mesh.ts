// The three buildings' vertices for the frame (view.ts and shots.ts hand draw() to the renderer,
// play/frame/overview.ts draw): their fixed parts built once, and the parts in each holder's colour
// (red, blue, or the neutral grey) built once per colour; a frame copies them into its store.
import { teamRgb } from '../../../src/client/flag/flag';
import type { Out } from '../../../src/client/verts';
import { NEUTRAL_RGB } from '../../../src/shared/tactics/buildings/data';
import { pad, padOwner } from './pad';
import { plant, plantOwner } from './plant';
import { relay, relayOwner } from './relay';
import { placeAt, turnBy } from '../../../src/shared/tactics/buildings/site/place';
import type { Site } from '../../../src/shared/tactics/buildings/site/place';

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

/** Each building's parts in its form on a generated Highline (site/data.ts FORMS): flat, B's without its dais, and its gear or C's tank where it fits. */
const FORMED = [
  [() => relay, () => relayOwner],
  [
    (form: number) => (out: number[]) => plant(out, false, form === 0),
    () => (out: number[], rgb: number[]) => plantOwner(out, rgb, false),
  ],
  [(form: number) => (out: number[]) => pad(out, form === 0), () => padOwner],
] as const;

/** `v`'s vertices (10 floats each: the place, the normal, then colour and layer) of building `i` moved where `site` puts it. */
const moved = (v: Float64Array, i: number, site: Site) => {
  const p = site.placed[i];
  const out = new Float64Array(v.length);
  out.set(v);
  for (let k = 0; k < v.length; k += 10) {
    out.set(placeAt(i, p, [v[k], v[k + 1], v[k + 2]]), k);
    out.set(turnBy(p, [v[k + 3], v[k + 4], v[k + 5]]), k + 3);
  }
  return out;
};

/** A site's parts, built once each: the fixed ones, and by point and holder the coloured ones. */
const sites = new WeakMap<Site, { fixed?: Float64Array; owned: Map<number, Float64Array> }>();
const siteParts = (site: Site) => {
  let s = sites.get(site);
  if (!s) {
    sites.set(site, (s = { owned: new Map() }));
  }
  return s;
};
const fixedOn = (site: Site) => {
  const s = siteParts(site);
  return (s.fixed ??= Float64Array.from(
    FORMED.flatMap(([b], i) =>
      site.bare?.includes(i) ? [] : [...moved(made(b(site.placed[i].form)), i, site)],
    ),
  ));
};
const ownedOn = (site: Site, i: number, owner: number) => {
  const s = siteParts(site);
  const key = i * 3 + owner + 1;
  let v = s.owned.get(key);
  if (!v) {
    const rgb = owner < 0 ? NEUTRAL_RGB : teamRgb(owner);
    const build = FORMED[i][1]();
    s.owned.set(
      key,
      (v = moved(
        made(out => build(out, rgb)),
        i,
        site,
      )),
    );
  }
  return v;
};

/**
 * The buildings into the frame's vertices, each point's lights in its holder's colour: Highline's
 * as built, or where `site` puts them on a generated Highline.
 */
export const drawBuildings = (out: Out, owners: readonly number[], site?: Site) => {
  copy(out, site ? fixedOn(site) : fixedParts());
  owners.forEach(
    (o, i) =>
      i < BUILDINGS.length &&
      !site?.bare?.includes(i) &&
      copy(out, site ? ownedOn(site, i, o) : ownerParts(i, o)),
  );
};

/**
 * The buildings' meshes the match can show, each a build to run ahead (view.ts, in idle time):
 * the fixed parts, then each point's in each holder's colour (-1 nobody, 0, 1). Built in the frame
 * they first showed, the fixed parts took 19 to 22 ms of one (Highline tactics, Chromium, dev
 * build, 2026-12-23), and a point's first capture by a team built its colour in the match.
 */
export const buildingWarmups = (site?: Site): (() => Float64Array)[] => [
  () => (site ? fixedOn(site) : fixedParts()),
  ...BUILDINGS.flatMap((_, i) =>
    site?.bare?.includes(i)
      ? []
      : [-1, 0, 1].map(o => () => (site ? ownedOn(site, i, o) : ownerParts(i, o))),
  ),
];
