// The fort's lorries in numbers (the user, 2026-12-28: "a lorry made of stone bricks, not the right texture,
// improve the lorry"): an army lorry of its box's length (shared/fort/data.ts, 6 by 2.6 by 2.5 m), x from its
// bumper back, y up, z across from its middle, metres.

/** Its wheels: radius, width, and the axles' places from the bumper. */
export const WHEEL = { r: 0.46, w: 0.3, lug: 0.035, lugs: 9, rim: 0.27 } as const;
export const AXLES = [0.8, 4.22, 5.24] as const;

/** The bonnet's box, narrower than the wings either side. */
export const BONNET = { x0: 0.2, x1: 1.4, y0: 0.62, y1: 1.4, half: 0.56 } as const;
/** The front wing's line and the running board's behind it: x, y. */
export const WING = [
  [0.14, 0.72],
  [0.17, 0.9],
  [0.32, 1.03],
  [0.72, 1.07],
  [1.08, 1.01],
  [1.28, 0.82],
  [1.38, 0.62],
  [1.5, 0.54],
  [2.3, 0.54],
] as const;
/** The wing's section: across, and down from its line. */
export const LIP = [
  [0.5, 0],
  [1.16, 0],
  [1.24, 0.025],
  [1.27, 0.1],
] as const;

/** The cab: its body to the sill of its windows, then its top drawn in by `inset`. */
export const CAB = {
  x0: 1.22,
  x1: 2.3,
  y0: 0.56,
  sill: 1.46,
  top: 2.36,
  half: 1.12,
  inset: 0.05,
} as const;
/** The door in the cab's side: its middle along the lorry, its width, its foot; its emblem's height and radius. */
export const DOOR = { x: 1.78, w: 0.82, y0: 0.66, crest: 1.07, r: 0.26 } as const;

/** The bed: its floor, the boards of its drop sides. */
export const BED = { x0: 2.5, y0: 0.86, floor: 1.02, side: 1.5, half: 1.25, boards: 3 } as const;

/** The tilt: its section from its hem to its ridge (across, up from the lorry's foot), the lorry 2.5 m high. */
export const TILT = [
  [1.285, 1.42],
  [1.245, 1.86],
  [1.13, 2.17],
  [0.86, 2.36],
  [0.46, 2.47],
  [0, 2.5],
] as const;
/** Its hoops' bays; where in a bay its cloth is drawn; how deep it sags between two hoops, on top and on a side. */
export const BAYS = 4;
export const STATIONS = [0, 0.13, 0.5, 0.87] as const;
export const SAG = { top: 0.1, side: 0.05, hem: 0.05 } as const;
