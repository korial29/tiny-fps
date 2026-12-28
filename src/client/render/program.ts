/** A program given to the driver to compile and link: nothing asked of it yet, which would wait for it. */
export const startProgram = (gl: WebGL2RenderingContext, vert: string, frag: string) => {
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  return prog;
};

/** Where the uniforms `names` are in `prog`: waits until it is linked. */
export const uniformsOf = (
  gl: WebGL2RenderingContext,
  prog: WebGLProgram,
  names: string[],
): Record<string, WebGLUniformLocation> =>
  Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)!]));

export const linkProgram = (
  gl: WebGL2RenderingContext,
  vert: string,
  frag: string,
  names: string[],
) => {
  const prog = startProgram(gl, vert, frag);
  gl.useProgram(prog);
  return [prog, uniformsOf(gl, prog, names)] as const;
};

/**
 * A program linked on first use and again when `epoch()` moves (Offscreen.resets: a restored
 * context), `init` setting its fixed uniforms once linked. Each call puts it in use and returns its
 * uniforms. A check by gl.isProgram() each frame was a round trip to the GPU process that the CPU
 * waited on: up to 17 % of the frame's time on Tranquility (2026-12-17).
 */
export const keptProgram = (
  gl: WebGL2RenderingContext,
  vert: string,
  frag: string,
  names: string[],
  epoch: () => number,
  init?: (u: Record<string, WebGLUniformLocation>) => void,
) => {
  let at = NaN;
  let prog: WebGLProgram | undefined;
  let u: Record<string, WebGLUniformLocation> = {};
  const use = () => {
    if (epoch() !== at) {
      at = epoch();
      [prog, u] = linkProgram(gl, vert, frag, names);
      init?.(u);
    }
    gl.useProgram(prog!);
    return u;
  };
  /**
   * Linked now, as its mode is switched on, rather than in the frame it is first drawn with: a
   * link asks the GPU process for the uniforms and waits on all it was given before. The pixel
   * mode's lines waited 1 s so behind a portrait's first draws (Highline tactics, Chromium,
   * 2026-12-23). Leaves it in use: the caller binds its own program again.
   */
  use.warm = () => void use();
  return use;
};
