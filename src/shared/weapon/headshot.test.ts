// Headshots (the user, 2026-12-09): an aimed hit through the head (headOn()) takes HEADSHOT times
// the damage, and the host tells the shooter alone.
import { describe, expect, it } from 'vitest';
import { RAILGUN, chest, match } from '../../../test/weapon';
import type { Peer } from '../../../test/weapon';
import { CUTS } from '../constants/blade';
import {
  BOLT,
  BOLT_HP,
  DISK,
  DISK_HP,
  HARPOON,
  HEADSHOT,
  NADE,
  PLASMA_HP,
  RIFLE_HITS,
} from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { SNAP_EVERY } from '../constants/core';
import { FLAK_HP, FLAK_SHARD } from '../flak/constants';
import { ARROW, ARROW_HP, HOOK, SHURIKEN, SHURIKEN_HP } from '../ninja/constants';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import { CUT, KEY } from '../types';

/** Feet at y 1 on the slab, 1.8 m tall: the head starts at 1 + HEAD_FROM * 1.8 = 2.53; the eye is 2.6. */
const [BODY, HEAD] = [1.9, 2.6];

/** Bob, 10 m east of Cy, met by a flight of Cy's of `power` at the height `y`; the texts Cy is told. */
const hit = (power: number, y: number, over: Partial<Flying> = {}) => {
  const m = match();
  m.put(m.cy, 0, 0, { clip: 1 });
  m.put(m.bob, 10, 0, { armor: 0 });
  const texts = told(m.cy);
  const b: Flying = { ...launch(m.state(m.cy), 0), power, y, left: 30, ...over };
  // An arrow flies a tick at a time (loft()).
  for (let k = 0; k < 40 && !b.burst; k++) {
    m.room['fly'](b, 30);
  }
  return { lost: HP_MAX - m.state(m.bob).hp, m, texts };
};

/** The text messages the room sends `c` from now on. */
const told = (c: Peer): string[] => {
  const texts: string[] = [];
  const send = c.send;
  c.send = d => (typeof d === 'string' ? texts.push(d) : send(d));
  return texts;
};

const HEAD_TEXT = JSON.stringify({ t: 'head' });

describe('a headshot', () => {
  it.each([
    ['plain plasma', 1, PLASMA_HP],
    ['charged plasma', 2, 2 * PLASMA_HP],
    ['the Hunter’s disc', DISK, DISK_HP],
    ['a vehicle’s bolt', BOLT, BOLT_HP],
    ['a shuriken', SHURIKEN, SHURIKEN_HP],
  ])('takes HEADSHOT times the hp of %s, and tells the shooter alone', (_, power, hp) => {
    const body = hit(power, BODY);
    const head = hit(power, HEAD);
    expect([body.lost, head.lost]).toEqual([hp, hp * HEADSHOT]);
    expect(body.texts).not.toContain(HEAD_TEXT);
    expect(head.texts).toContain(HEAD_TEXT);
  });

  // An arrow by its draw (the user, 2026-12-24): only a full draw's kills on the body.
  it.each([
    ['a tapped', 0, 55, 0.3, 2, 4],
    ['a half-drawn', 1, 90, 0.1, 4, HP_MAX],
    ['a fully drawn', 2, 130, 0.05, HP_MAX, HP_MAX],
  ])('doubles %s arrow, and tells the shooter of the head', (_, draw, v, up, onBody, onHead) => {
    expect(ARROW_HP).toEqual([2, 4, Infinity]);
    // The arrow falls along its way (loft()): it flies a tick at a time, and leaves a little higher.
    const [body, head] = [BODY, HEAD].map(y => hit(ARROW + draw, y + up, { v }));
    expect([body.lost, head.lost]).toEqual([onBody, onHead]);
    expect([body.texts.includes(HEAD_TEXT), head.texts.includes(HEAD_TEXT)]).toEqual([false, true]);
  });

  it('puts him down with the harpoon either way, and tells the shooter of the head', () => {
    const [body, head] = [hit(HARPOON, BODY), hit(HARPOON, HEAD)];
    expect([body.lost, head.lost]).toEqual([HP_MAX, HP_MAX]);
    expect([body.texts.includes(HEAD_TEXT), head.texts.includes(HEAD_TEXT)]).toEqual([false, true]);
  });

  it('counts a laser rifle round on the head HEADSHOT toward RIFLE_HITS', () => {
    expect([RIFLE_HITS, HEADSHOT]).toEqual([2, 2]);
    // One round on the body: a graze toward the next hp, none taken yet.
    expect(hit(0, BODY).lost).toBe(0);
    // One on the head: RIFLE_HITS already, an hp.
    const head = hit(0, HEAD);
    expect([head.lost, head.m.room['peers'].get(head.m.bob)!.graze]).toEqual([1, 0]);
    expect(head.texts).toContain(HEAD_TEXT);
  });

  it.each([
    ['a flak shard', FLAK_SHARD, {}, FLAK_HP],
    ['the kusarigama’s chain', HOOK, {}, -1],
    ['a katana’s arc', 1, { arc: CUT.SLASH }, CUTS[CUT.SLASH].hp],
  ])('leaves %s as it was: the same on the head, nothing told', (_, power, over, hp) => {
    const body = hit(power, BODY, over);
    const head = hit(power, HEAD, over);
    expect(head.lost).toBe(body.lost);
    if (hp >= 0) {
      expect(body.lost).toBe(hp);
    }
    expect(head.texts).not.toContain(HEAD_TEXT);
  });

  it('is no blast’s: a grenade bursting at his head tells nothing', () => {
    expect(hit(NADE, HEAD).texts).not.toContain(HEAD_TEXT);
  });

  it('is no headshot from a line 0.25 m beside his axis, at the head’s height', () => {
    const side = hit(1, HEAD, { z: 0.25 });
    expect(side.lost).toBe(PLASMA_HP);
    expect(side.texts).not.toContain(HEAD_TEXT);
  });

  it('drains HEADSHOT times as fast with the rail gun held on the head, told to the shooter', () => {
    const drained = (look: { pitch?: number }) => {
      const m = match();
      m.put(m.cy, 0, 0, RAILGUN);
      m.put(m.bob, 10, 0, { armor: 0 });
      const texts = told(m.cy);
      m.ticks(SNAP_EVERY);
      m.hold(m.cy, 40, KEY.RAIL | KEY.FIRE, look);
      return { lost: HP_MAX - m.state(m.bob).hp, heads: texts.filter(t => t === HEAD_TEXT) };
    };
    const body = drained(chest(10));
    // A level look from the eye: at his head.
    const head = drained({ pitch: 0 });
    expect(body.lost).toBeGreaterThan(0);
    expect(head.lost).toBeGreaterThanOrEqual(HEADSHOT * body.lost - 1);
    // Told once for each step that took an hp or more.
    expect(body.heads).toHaveLength(0);
    expect(head.heads.length).toBeGreaterThan(0);
    expect(head.heads.length).toBeLessThanOrEqual(head.lost);
  });
});
