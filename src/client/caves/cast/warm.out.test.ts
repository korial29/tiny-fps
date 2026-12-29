// What the scenes' rehearsal draws into. A frame draws into a Verts; once a plain array has gone through the same code, the
// browser runs it slower for the whole match (body/glove.ts hand(): 17 ms a second of play became 282, 2026-12-29).
import { expect, it, vi } from 'vitest';
import { loadCaves } from '../../../shared/caves/load';
import { mapOf } from '../../../shared/maps';
import { Verts } from '../../verts';
import type * as Cast from '.';
import type { Show } from './types';
import { warmScenes } from './warm';

const shown = vi.hoisted(() => [] as unknown[]);
vi.mock('.', async importOriginal => ({
  ...(await importOriginal<typeof Cast>()),
  castOf: () => ({ draw: ({ v }: Show) => shown.push(v) }),
}));

it('rehearses the scenes into the buffer a frame draws in, never a plain array', async () => {
  await loadCaves();
  warmScenes(mapOf('caves')).forEach(step => step());
  expect(shown.length).toBeGreaterThan(10);
  expect(shown.every(v => v instanceof Verts)).toBe(true);
});
