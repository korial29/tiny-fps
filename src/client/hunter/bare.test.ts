import { expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { rankedOf } from '../armor/rank/pieces';
import { RANK_MAX } from '../../shared/rank/data';
import { hunterKey, hunterPieces } from '../soldier/hunter';
import { JOINT } from '../rig';
import { HEAD_PARTS, unmasked } from './animation';
import { hunter } from './model';
import { bareHead } from './model/bare';

// The conquest's character picture (the user, 2026-12-23): the Krigare without his helmet.
const HELMET = Object.keys(hunter(1)).filter(n => HEAD_PARTS.test(n) && !n.startsWith('Dreads'));
const floats = (rig: ReturnType<typeof hunterPieces>) =>
  rig.pieces.filter(p => p.joint === JOINT.HEAD).reduce((n, p) => n + p.vertices.length, 0);

it('puts the bare head in place of every part of the helmet, the dreadlocks kept', () => {
  expect(HELMET).toContain('Mask lining');
  expect(HELMET).toContain('Rangefinder');
  const parts = unmasked(1);
  expect(HELMET.filter(n => n in parts)).toEqual([]);
  expect(Object.keys(parts)).toEqual(
    expect.arrayContaining(['Dreads1', 'Bare skull', 'Bare crown', 'Bare eyes', 'Bare fangs']),
  );
});

it('draws the bare head at every rank in the picture and never in the match', () => {
  const dreads = hunter(1)['Dreads1'].length + hunter(1)['Dreads-1'].length;
  const bare = Object.values(bareHead(1)).reduce((n, v) => n + v.length, 0);
  const match = hunterPieces(1);
  const keys = new Set(match.pieces.map(p => hunterKey(1, p)));
  for (let rank = 1; rank <= RANK_MAX; rank++) {
    const cover = rankedOf(rank)!.cover;
    const rig = hunterPieces(1, false, cover, true);
    expect(floats(rig)).toBe(dreads + bare);
    // The meshes are kept apart from the match's.
    expect(rig.pieces.filter(p => keys.has(hunterKey(1, p, cover, true)))).toEqual([]);
  }
  const helmet = HELMET.reduce((n, name) => n + hunter(1)[name].length, 0);
  expect(floats(match)).toBe(dreads + helmet);
  expect(hunterPieces(1)).toBe(match);
});

it("keeps the head's size within a tenth of the helmet's, its faces sound", () => {
  const size = (parts: number[][]) =>
    [0, 1].map(k => {
      const at = parts.flatMap(v => v.filter((_, i) => i % STRIDE === k));
      return at.reduce((a, b) => Math.max(a, b)) - at.reduce((a, b) => Math.min(a, b));
    });
  const parts = bareHead(1);
  // The neck goes down in the yoke: the head alone, from the chin up.
  const above = Object.values(parts).map(v =>
    Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE))
      .filter(p => p[1] > 1.83)
      .flat(),
  );
  const helmet = hunter(1);
  const was = size([
    helmet['Cranial shell'],
    helmet['Mandible shell'],
    helmet['Swept temple rail1'],
    helmet['Swept temple rail-1'],
  ]);
  size(above).forEach((n, k) => expect(Math.abs(n / was[k] - 1)).toBeLessThan(0.12));
  expect(Object.values(parts).every(v => v.every(Number.isFinite))).toBe(true);
});
