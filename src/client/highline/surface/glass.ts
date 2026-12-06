// Highline's curtain wall: one storey (4 m) of a 4 m wide tile, x and y metres from its corner, y
// up. The storey's band (facade.ts, 0.4 m each side of the floor line) hides the spandrel glass.
import { put, type Layer } from './concrete';
import { HS } from './ids';
import { clamp, fbm, lattice } from './noise';

const M = 4;
/** A mullion's half width, and the transoms' heights in the storey (under the band, the fanlight's foot, over it). */
const HALF = 0.025;
const TRANSOMS = [0.4, 3, 3.6];
/** The pale aluminium of the frames. */
const FRAME = [176, 182, 190];

/**
 * Glass between pale aluminium frames: a mullion each metre, a rounded cap with a dark gasket each
 * side, transoms under the band, at the fanlight's foot and over it. The vision glass is a deep
 * blue-green, a little darker at the ceiling's height behind it; the fanlight darker still (the
 * ceiling void), the spandrels opaque. A faint film of dust at the foot of each pane. The shader
 * adds the sky's reflection, a tint and a tilt a pane, and blinds behind some (glsl.ts).
 */
export const curtain: Layer = (px, o) => {
  const haze = fbm(8, 3, 151);
  const smear = lattice(64, 153);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      const dm = Math.abs(x - Math.round(x));
      const dt = Math.min(
        Math.abs(y - TRANSOMS[0]),
        Math.abs(y - TRANSOMS[1]),
        Math.abs(y - TRANSOMS[2]),
      );
      const d = Math.min(dm, dt);
      if (d < HALF) {
        // The cap: bright along its crown, rounding darker to its edges, a dark gasket at them.
        const t = d / HALF;
        const k = t > 0.84 ? 0.45 : 1 - 0.3 * t * t;
        put(
          px,
          o,
          j * HS + i,
          FRAME[0] * k,
          FRAME[1] * k,
          FRAME[2] * k,
          0.3 + 0.03 * Math.cos(t * Math.PI * 0.5),
        );
        continue;
      }
      const spandrel = y < TRANSOMS[0] || y > TRANSOMS[2];
      const fan = !spandrel && y > TRANSOMS[1];
      const fx = x - Math.floor(x);
      // Dust gathered at the foot of the vision glass and in the corners.
      const dust =
        !spandrel && !fan
          ? Math.exp(-(y - TRANSOMS[0]) / 0.25) * (0.5 + 0.5 * haze(u, v)) +
            0.3 * Math.exp(-Math.min(fx, 1 - fx) / 0.04)
          : 0;
      const ceiling = clamp((y - 2.55) / 0.4);
      const s = 0.92 + 0.08 * smear(u * 64, v * 64);
      // Spandrel, fanlight or vision glass: a colour each, the last darker toward the ceiling.
      const r = spandrel ? 26 : fan ? 10 : 26 - 8 * ceiling;
      const g = spandrel ? 34 : fan ? 20 : 56 - 16 * ceiling;
      const b = spandrel ? 42 : fan ? 30 : 84 - 22 * ceiling;
      put(
        px,
        o,
        j * HS + i,
        (r + 10 * dust) * s,
        (g + 11 * dust) * s,
        (b + 11.5 * dust) * s,
        spandrel ? 0.36 : 0.3,
      );
    }
  }
};
