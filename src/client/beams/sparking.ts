// What a machine bleeds: sparks, as many as a man would drops (the Dreadnought's execution, glory/boss/).
import type { Vec3 } from '../mesh';
import type { Tracer } from './types';

/** `tracer`'s sparks thrown as its gore() throws drops: `n` out of `at`. */
export const sparking =
  (tracer: Pick<Tracer, 'spit'>) =>
  (at: Vec3, n: number): void => {
    for (let i = 0; i < n; i++) {
      tracer.spit([...at]);
    }
  };
