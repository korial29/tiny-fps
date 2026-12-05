// The flak shotgun's standing breech: the two round bosses behind the barrels, the receiver's crown between them, the latch over it, and the top lever.
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { BARREL_X, BARREL_Z, BOSS, LATCH } from './constants';
import { engraving } from './engrave';
import { brushed, dark, polish } from './paint';
import { plate } from './plate';
import { B, quad, rev, section, skin, sweep } from './shape';

/**
 * The bosses: each chamber carried back behind the breech face as a short drum, closed in a big
 * round dome (`m` rings, `n` sides).
 */
const bosses = (out: Out, n: number, m: number) => {
  for (const s of [-1, 1]) {
    const dome = Array.from({ length: m }, (_, j) => {
      const a = ((j + 1) / m) * (Math.PI / 2);
      return [-BOSS.y - BOSS.l * Math.cos(a), BOSS.r * Math.sin(a)];
    });
    skin(
      out,
      rev(s * BARREL_X, [[-BOSS.y - BOSS.l, 0], ...dome, [-0.0005, BOSS.r]], n, BARREL_Z),
      brushed(s * BARREL_X, BARREL_Z - 0.025, s),
    );
    const face = [
      [0, BOSS.r],
      [0, 0],
    ];
    skin(out, rev(s * BARREL_X, face, n, BARREL_Z), brushed(s * BARREL_X, BARREL_Z - 0.025, s));
  }
};

/** The receiver's crown: a smooth hump between the bosses that runs down and back into the tang over the stock. */
const CROWN = [
  [0.001, 0.021, 0.0125, 0.081],
  [-0.014, 0.0242, 0.0135, 0.0815],
  [-0.03, 0.0225, 0.013, 0.0803],
  [-0.045, 0.0172, 0.0125, 0.0768],
  [-0.058, 0.012, 0.0115, 0.0735],
  [-0.078, 0.01, 0.0095, 0.07],
  [-0.112, 0.006, 0.005, 0.0655],
];

/** The top lever: its round pivot on the tang, a ring cut in it, and the tongue back from it to a thumb pad. */
const lever = (out: Out, close: boolean) => {
  const tongue = [
    B(0, -0.066, 0.0853),
    B(0, -0.083, 0.0818),
    B(0, -0.1, 0.0776),
    B(0, -0.113, 0.0752),
  ];
  skin(
    out,
    sweep(tongue, [0, 1, 0], 0.0016, [0.0034, 0.0026, 0.003, 0.0052], close ? 6 : 4, 0.75, 0.002),
    polish,
  );
  if (close) {
    // Discs one on the other, each a hair smaller and higher, leant back with the tang.
    const ring = (r: number, d: number) =>
      section(B(0, -0.0585, 0.0862 + d), [1, 0, 0], PIVOT, r, r, 12);
    skin(out, [ring(0.0118, -0.005), ring(0.0112, 0), [B(0, -0.0585, 0.0864)]], polish, true, true);
    skin(out, [ring(0.0088, 0.0003), [B(0, -0.0585, 0.0868)]], dark, true, true);
    skin(out, [ring(0.0076, 0.0007), [B(0, -0.0585, 0.0874)]], polish, true, true);
  }
};
/** The way the pivot's face runs back: down by 9 degrees. */
const PIVOT: Vec3 = [0, 0.156, -0.988];

/** The standing breech at `lod` 1 near or 2 close (with the bosses' engraving). */
export const breech = (out: Out, lod: number) => {
  const close = lod > 1;
  bosses(out, close ? 18 : 7, close ? 4 : 2);
  const rows = close ? CROWN : [0, 2, 4, 6].map(i => CROWN[i]);
  const ends = [CROWN[0], CROWN[CROWN.length - 1]].map(r => [r[0], 0, 0, r[3]]);
  // Back to front, so that it faces outward.
  skin(
    out,
    rev(0, [ends[1], ...[...rows].reverse(), ends[0]], close ? 12 : 6, undefined, 0.85),
    brushed(0, 0.045),
  );
  // The latch across the crown, over the rib's end.
  if (close) {
    plate(out, LATCH, 0.086, 0.0011);
    const [z, y] = [0.0967, [-0.0095, -0.0065]];
    quad(
      out,
      [B(-0.009, y[0], z), B(0.009, y[0], z), B(0.0105, y[1], z), B(-0.0105, y[1], z)],
      [0, 1, 0],
      dark,
    );
    engraving(out);
  }
  lever(out, close);
};
