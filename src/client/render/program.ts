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
