import { expect, it, vi } from 'vitest';
import { createNet } from './net';
import type { NetDeps, NetState } from './net';

it('hands the host\u2019s word of a weak spot to the page', () => {
  const weak = vi.fn();
  const onmessage = createNet({} as NetState, { weak } as unknown as NetDeps);
  const m = { t: 'weak', k: 1, kind: 'window', at: [-34.8, 6, 10.2], open: true };
  onmessage({ data: JSON.stringify(m) });
  expect(weak.mock.calls).toEqual([[m]]);
});
