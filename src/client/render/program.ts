export const linkProgram = (
  gl: WebGL2RenderingContext,
  vert: string,
  frag: string,
  names: string[],
) => {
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
  gl.useProgram(prog);
  return [prog, Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)!]))] as const;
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
  return () => {
    if (epoch() !== at) {
      at = epoch();
      [prog, u] = linkProgram(gl, vert, frag, names);
      init?.(u);
    }
    gl.useProgram(prog!);
    return u;
  };
};
