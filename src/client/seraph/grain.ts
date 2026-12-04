// Seraphfall's grain: the one texture its materials read besides the plates (glsl.ts), a cube of
// random texels made when the map's chunk loads. Read between its texels it is a smooth noise of
// four channels for one fetch: worked out in the shader by hashes instead, it made the
// materials cost an M2 three times as much (docs/SERAPH.md "Materials").

/** Texels along the cube's side: it repeats past them. */
export const GRAIN = 32;

export const grain = (): Uint8Array => {
  let seed = 7;
  return Uint8Array.from(
    { length: GRAIN ** 3 * 4 },
    () => (seed = (seed * 16807) % 2147483647) >> 16,
  );
};
