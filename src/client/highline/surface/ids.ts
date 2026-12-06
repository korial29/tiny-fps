// Highline's own surfaces: finer textures than the shared TEX layers, in a texture array of their
// own (surfaces()) that only the city's shader reads (CITY, glsl.ts). A vertex names one by its
// layer: the shared layer it stands in for, less a tenth or more (ARCH). Rounded, that is still the
// shared layer, so whatever the shader does by layer (the glass's and the steel's reflections, the
// highlights' row of SPEC) goes on as before; only the colour and the relief come from here.
import { TEX } from '../../../shared/types';

/** Texels a side of each surface. */
export const HS = 512;

/**
 * One surface: the vertex layer that names it, metres a tile spans, the panels across and up a
 * tile (the shader shifts each tile by whole panels, from a hash of where it lies, so no two
 * neighbours repeat; 1 up: no shift up, the tile holds a storey), how much a slow mottle and a
 * panel's own tone vary it, and its Blinn-Phong strength and exponent.
 */
export type Surface = {
  layer: number;
  span: number;
  across: number;
  up: number;
  mottle: number;
  spec: [number, number];
};

/** Concrete walls cast in formwork: 2 m by 1 m panels, tie holes, streaks under each storey. */
const WALL: Surface = {
  layer: TEX.CONCRETE - 0.1,
  span: 4,
  across: 2,
  up: 1,
  mottle: 0.1,
  spec: [0.05, 12],
};
/** The roofs: concrete slabs of 1 m by 50 cm in a running bond on pedestals, open joints, exposed aggregate. */
const ROOF: Surface = {
  layer: TEX.CONCRETE - 0.2,
  span: 4,
  across: 4,
  up: 4,
  mottle: 0.12,
  spec: [0.05, 12],
};
/** The podium low on the towers: honed granite slabs, 1.33 m by 0.67 m. */
const PODIUM: Surface = {
  layer: TEX.CONCRETE - 0.3,
  span: 4,
  across: 3,
  up: 6,
  mottle: 0.05,
  spec: [0.3, 50],
};
/** The curtain wall: a mullion every metre, transoms at 0.4, 3 and 3.6 m of each 4 m storey. */
const CURTAIN: Surface = {
  layer: TEX.GLASS - 0.1,
  span: 4,
  across: 4,
  up: 1,
  mottle: 0,
  spec: [1.5, 110],
};
/** Painted structural steel: beams, fins, ducts, the sides of the crates. */
const STEEL: Surface = {
  layer: TEX.STEEL - 0.1,
  span: 4,
  across: 4,
  up: 4,
  mottle: 0.06,
  spec: [0.45, 40],
};
/**
 * Steel underfoot: diamond tread plates of 1 m by 2 m, bolted. It stands in for the grating, not the
 * steel: worn tread is matt, and the steel's mirror (MIRROR) would light it up white.
 */
const TREAD: Surface = {
  layer: TEX.GRATE - 0.1,
  span: 4,
  across: 4,
  up: 2,
  mottle: 0.06,
  spec: [0.5, 40],
};
/** Painted steel plates of 2 m, near white so the brush tint is their colour: the viaduct, bands, banners. */
const PAINT: Surface = {
  layer: TEX.PAINT - 0.1,
  span: 4,
  across: 2,
  up: 1,
  mottle: 0.05,
  spec: [0.3, 34],
};
/** Painted floors, near white so the tint is their colour: worn where feet go. */
const DECK: Surface = {
  layer: TEX.PAINT - 0.2,
  span: 4,
  across: 4,
  up: 4,
  mottle: 0.08,
  spec: [0.2, 26],
};

/**
 * The air-conditioning plant's sides (highline/plant.ts): off-white sheet-metal panels of 1 m,
 * seamed and screwed. It stands in for the paint, as the roofs' plant boxes are painted.
 */
const CASING: Surface = {
  layer: TEX.PAINT - 0.3,
  span: 4,
  across: 4,
  up: 4,
  mottle: 0.05,
  spec: [0.35, 40],
};
/** The plant's lid, stood on: panels of 1 m by 2 m, service hatches, scuffed where feet land. */
const LID: Surface = {
  layer: TEX.PAINT - 0.4,
  span: 4,
  across: 4,
  up: 2,
  mottle: 0.06,
  spec: [0.25, 30],
};

/** The surfaces in the order of their layers in surfaces(). */
export const SURFACES = [WALL, ROOF, PODIUM, CURTAIN, STEEL, TREAD, PAINT, DECK, CASING, LID];

/** Each surface's vertex layer, by name. */
export const ARCH = {
  WALL: WALL.layer,
  ROOF: ROOF.layer,
  PODIUM: PODIUM.layer,
  CURTAIN: CURTAIN.layer,
  STEEL: STEEL.layer,
  TREAD: TREAD.layer,
  PAINT: PAINT.layer,
  DECK: DECK.layer,
  CASING: CASING.layer,
  LID: LID.layer,
} as const;

/** A surface's index in SURFACES, from its name. */
export const INDEX = Object.fromEntries(Object.keys(ARCH).map((k, i) => [k, i])) as Record<
  keyof typeof ARCH,
  number
>;
