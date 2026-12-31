// What the motion moves, as a row of numbers, and the smooth way of each of its parts through keys of its own: the parts of one
// move are keyed apart, so they start and stop apart. No DOM, pure.

/**
 * The parts of a row and how many numbers each has. Metres to his right, up and ahead; degrees to his left, bowed ahead, leant to
 * his right. `grip`, `wrist`: the middle of the right fist and the left wrist, from his chest's joint as others see him, from the
 * eye in his own; `blade`, `edge`: the way the point and the edge look; `faces`: the way the shield does; the two elbows' sides;
 * each foot off where the gait has it (right, ahead, up, then turned to the left and its toes up).
 */
export const PARTS = [
  ['hips', 3],
  ['pelvis', 3],
  ['spine', 3],
  ['chest', 3],
  ['head', 3],
  ['grip', 3],
  ['blade', 3],
  ['edge', 3],
  ['elbowR', 3],
  ['wrist', 3],
  ['faces', 3],
  ['elbowL', 3],
  ['footL', 5],
  ['footR', 5],
] as const;
export type Part = (typeof PARTS)[number][0];
/** A whole posture. */
export type Posture = Record<Part, readonly number[]>;
/** A move: each part's keys [when, its numbers...]; a part it leaves alone has none. */
export type Move = Partial<Record<Part, readonly (readonly number[])[]>>;

/** Where each part's numbers start in a row, each number's part, and how many there are. */
export const AT = {} as Record<Part, number>;
export const PART_OF: Part[] = [];
for (const [part, n] of PARTS) {
  AT[part] = PART_OF.length;
  for (let i = 0; i < n; i++) {
    PART_OF.push(part);
  }
}
export const N = PART_OF.length;

export const flat = (p: Posture): number[] => PARTS.flatMap(([part]) => [...p[part]]);
export const zeros = (): number[] => Array.from({ length: N }, () => 0);

/** The slopes at the keys of `K`, by number: none at the ends nor where it turns back, so that no key is overrun. */
const slopesOf = (K: readonly (readonly number[])[]): number[][] =>
  K.map((k, i) =>
    k.slice(1).map((v, j) => {
      if (!i || i === K.length - 1) {
        return 0;
      }
      const [a, b] = [K[i - 1], K[i + 1]];
      const [d0, d1] = [k[0] - a[0], b[0] - k[0]];
      const [p, q] = [(v - a[j + 1]) / d0, (b[j + 1] - v) / d1];
      const [w0, w1] = [2 * d1 + d0, d1 + 2 * d0];
      return p * q <= 0 ? 0 : (w0 + w1) / (w0 / p + w1 / q);
    }),
  );

export type Track = Partial<
  Record<Part, { keys: readonly (readonly number[])[]; slopes: number[][] }>
>;
export const trackOf = (m: Move): Track =>
  Object.fromEntries(
    Object.entries(m).map(([part, keys]) => [part, { keys, slopes: slopesOf(keys) }]),
  );

/** The number `j` of `part` on `t` at `at`, held at its ends; `other` when the move leaves the part alone. */
export const along = (t: Track, part: Part, j: number, at: number, other = 0): number => {
  const k = t[part];
  if (!k) {
    return other;
  }
  const { keys, slopes } = k;
  const n = keys.length - 1;
  if (at <= keys[0][0]) {
    return keys[0][j + 1];
  }
  if (at >= keys[n][0]) {
    return keys[n][j + 1];
  }
  let i = 0;
  while (at >= keys[i + 1][0]) {
    i++;
  }
  const [a, b] = [keys[i], keys[i + 1]];
  const d = b[0] - a[0];
  const u = (at - a[0]) / d;
  const [u2, u3] = [u * u, u * u * u];
  return (
    (2 * u3 - 3 * u2 + 1) * a[j + 1] +
    (u3 - 2 * u2 + u) * d * slopes[i][j] +
    (3 * u2 - 2 * u3) * b[j + 1] +
    (u3 - u2) * d * slopes[i + 1][j]
  );
};
