// Test helper: a WebGL2 context that takes every call, for a pass's own logic.
/** A context that counts its draws and tells what is on. */
export const fakeGl = () => {
  const seen = {
    /** Vertices drawn. */
    vertices: 0,
    draws: 0,
    uses: 0,
    on: new Set<string>(),
    buffers: [] as number[][],
  };
  const own: Record<string, unknown> = {
    BLEND: 'blend',
    CULL_FACE: 'cull',
    enable: (k: string) => seen.on.add(k),
    disable: (k: string) => seen.on.delete(k),
    drawArrays: (_: number, _from: number, n: number) => {
      seen.draws++;
      seen.vertices += n;
    },
    useProgram: () => seen.uses++,
    drawBuffers: (b: number[]) => seen.buffers.push(b),
  };
  const gl = new Proxy(own, {
    get: (o, k: string) => o[k] ?? (/^[A-Z]/.test(k) ? 1 : () => ({})),
  });
  return { gl: gl as unknown as WebGL2RenderingContext, seen };
};
