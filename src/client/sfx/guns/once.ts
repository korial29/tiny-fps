/** The samples of a sound of `all` by its id, each rendered the first time it is asked for, and kept. */
export const once = (all: ReadonlyMap<number, () => Float32Array>) => {
  const done = new Map<number, Float32Array>();
  return (id: number): Float32Array => {
    let s = done.get(id);
    if (!s) {
      s = all.get(id)!();
      done.set(id, s);
    }
    return s;
  };
};
