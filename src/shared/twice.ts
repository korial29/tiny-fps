/** `load`'s promise, asked for once more when it fails: a chunk lost on the way often comes the second time. */
export const twice = <T>(load: () => Promise<T>): Promise<T> => load().catch(load);
