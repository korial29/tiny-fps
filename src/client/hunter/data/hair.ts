// The life of the Hunter's bare head in the conquest's character picture as numbers (hair.ts hangs
// the dreadlocks, regard.ts moves the gaze and the lids): the user, 2026-12-23, "take the Hunter's
// new head into account for the idle animation". Metres, radians and seconds.

/**
 * How the dreadlocks hang. `nodes`: the points each is bent at. `stiff`: how much of the head's tilt
 * goes through them, the rest hanging straight down. `cling`: the
 * seconds their ends, caught on the shoulders and the chest they lie on, take to slide back under the
 * head once it has turned, one that falls over the chest the longest; `keep`: what of its turn from the
 * chest never comes back; `half`: how much of all that the upper half feels.
 * `hz` and `damp`: the swing of the upper half, then of the end behind it: a heavy rope's, about one a
 * second, that passes its place once. `vary`: how unlike one another they are. `air`: their own
 * unrest and its pace. `most`: how far one bends at all. `give`: how far
 * what it meets pushes it aside at most, felt `spread` nodes up and down it.
 */
export const HANG = {
  nodes: 9,
  stiff: 0.25,
  cling: { nape: 0.7, chest: 1.1 },
  keep: 0.1,
  half: 0.45,
  hz: [1.05, 0.72],
  damp: [0.42, 0.3],
  vary: 0.22,
  air: [0.022, 0.31],
  most: 0.4,
  give: 0.045,
  spread: 3,
};
/** Where along a lock its upper half and its end take over, from where it leaves the scalp (0) to its tip (1). */
export const GIVE = { mid: [0, 0.55], tip: [0.35, 1.05] };

/**
 * What a lock is kept out of, each a rod from a point of a joint's frame to another's (the finished
 * model's places) with its radius, the lock's own in it: the neck, its foot in the chest, and the
 * post of the shoulder cannon. One closer than that at rest keeps the distance it was sculpted at.
 */
export const RODS = { neck: { foot: 1.8, top: 1.95, radius: 0.1 }, post: { radius: 0.045 } };

/**
 * The chest under the ends of the front locks, in the finished model: how far ahead its skin and its
 * guard are at two heights, a lock's half width over them, and how it rounds off to the shoulders past
 * `flat` from the middle.
 */
export const BREAST = {
  ...{ low: 1.7, high: 1.8, ahead: [-0.235, -0.08] },
  ...{ flat: 0.12, round: 4.5 },
};

/**
 * The helmet's locks in the match and the picture (the user, 2026-12-24: they did not follow the
 * shoulders and the chest). `free`: how much of each stays under the shell's rim. `lie`: how near its
 * middle comes to what it lies on, its own 14 to 22 mm sunk a little in it, as weight does: at least, however it was sculpted, and at most. `drag`:
 * radians the ends trail for each metre a second he goes, `lift`: they rise for each he falls, `gust`:
 * how much more restless each makes them; `most`: how far all that goes. `over`: how upright the head is (the
 * height of its top, 1 upright) as they go rigid on it and as they hang free. `skull`: the helmet as the
 * locks meet it (hair.ts OVAL): from what height, its half width, front and back.
 */
export const HELMED = {
  free: 0.08,
  lie: [0.013, 0.016],
  ...{ drag: 0.032, lift: 0.045, gust: 0.35, most: 0.34 },
  over: [0.1, 0.5],
  skull: { from: 1.82, wide: 0.135, front: 0.18, back: 0.2 },
};

/**
 * The trunk they lie on, as a grid of distances (drape.ts) about his shoulders in the finished
 * model: its cell, its corners, how many cells about the skin are measured, and what a place out of
 * all that reads. `lid`: the neck's opening, its height and half width. `arm`: how far from the middle
 * the shoulder starts to go with the arm, and over what width. `times`: how often a node is moved out
 * and back to its length from the last, `settle`: for how many frames more when first seen. `near`: how
 * near him one is for the middle of that length to be kept out of him too. `rate`: how fast (a second)
 * one goes from where it lay to where it hangs, `ease`: how fast it takes the place found for it,
 * `cling`: the least move there it takes at all.
 */
export const DRAPE = {
  cell: 0.025,
  ...{ low: [-0.42, 1.2, -0.32], high: [0.42, 1.98, 0.32] },
  ...{ reach: 3, far: 0.09, times: 3, settle: 6 },
  arm: { inside: 0.21, over: 0.14 },
  ...{ near: 0.06, rate: 16, ease: 40, cling: 0.003 },
  lid: { at: 1.84, wide: 0.09 },
};

/**
 * His look in the picture: at the viewer, then away at something else and back, a look in each span of
 * `every` seconds at no set moment of it. How far aside at most and down or up, and how long the
 * head takes to go.
 */
export const REGARD = { aside: 0.42, up: 0.12, every: 5.6, go: 2.1 };
/** The neck comes after the head in its turns (a second) and takes this share of them. */
export const NAPE = { rate: 3.2, share: 0.5 };
/** A slow blink in each span of `every` seconds, at no set moment: the lids' way down, closed and up again. */
export const BLINK = { every: 6.7, down: 0.13, shut: 0.07, up: 0.3 };
