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
  'Gp',
  'Fu',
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
  'Vn',
  'Hv',
  'Pl',
  'Gr',
  'Ha',
  'Og',
  'Fp',
  'Fc',
  'Gf',
  'Gn',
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
  'Hs',
];

/** A scene program (fragOf()): its uniforms' places and the arguments last sent to each. */
export interface Variant {
  p: WebGLProgram;
  u: Record<string, WebGLUniformLocation>;
  sent: Map<string, unknown[]>;
  /** The kind it was made for (fragOf()), to make its twin with the vision's code. */
  kind: string;
  /** For a program with the vision's code (VISION): the one without it that it stands in for. */
  base?: Variant;
}
export type Setter = Extract<keyof WebGL2RenderingContext, `uniform${string}`>;

/** The most boxes the mirrors are tested against: a reflected pixel loops over all of them. */
