export const UNIFORMS = [
  'Hh',
  'Bx',
  'Bn',
  'm',
  'E',
  'T',
  'Z',
  'Q',
  'A',
  'B',
  'K',
  'M',
  'D',
  'F',
  'U',
  'G',
  'W',
  // The near sun window's (render/cascade/glsl.ts), in its twins only.
  'Wn',
  'H',
  'O',
  'X',
  'Y',
  'J',
  'R',
  'Sg',
  'Sm',
  'Ak',
  'Fz',
  'Zc',
  'Zo',
  'Gp',
  'Fu',
  'Au',
  'Hc',
  'Hs',
  'Ss',
  'Sb',
  'Sq',
  'Sp',
  'Sw',
  'Sc',
  'Ob',
  'Cb',
  'Sn',
  'Ve',
  'Vk',
  'Vn',
  'Hv',
  'Pl',
  'Gr',
  'Ik',
  'Ha',
  'Og',
  'Fp',
  'Fc',
  'Gf',
  'Gn',
  'Cw',
  // A fold (guards/going/fold.ts), on the caves alone.
  'Fd',
  // The overhead view's cut-away (render/cut/glsl.ts), in its twins only.
  'Cu',
];
/** The vertex shader's uniforms (VERT): all the depth passes' program reads. */
export const DEPTH_UNIFORMS = [
  'm',
  'T',
  'Y',
  'J',
  'R',
  'Sg',
  'Sm',
  'Sb',
  'Sq',
  'Sw',
  'Sp',
  'Sc',
  'Hc',
  'Ak',
  'Fz',
  'Zc',
  'Zo',
  'Hs',
  'Cw',
  'Fd',
];

/** A scene program (fragOf()): its uniforms' places and the arguments last sent to each. */
export interface Variant {
  p: WebGLProgram;
  u: Record<string, WebGLUniformLocation>;
  sent: Map<string, unknown[]>;
  /** The kind it was made for (fragOf()), to make its twins (Programs.twinOf). */
  kind: string;
  /** For a twin (Programs.twinOf: the vision's code, VISION, or the pixel mode's, PIXEL): the plain one it stands in for. */
  base?: Variant;
}
export type Setter = Extract<keyof WebGL2RenderingContext, `uniform${string}`>;

/** The most boxes the mirrors are tested against: a reflected pixel loops over all of them. */
