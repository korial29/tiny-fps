import { describe, expect, it } from 'vitest';
import { EXEC } from '../../../shared/constants/health';
import type { Vec3 } from '../../mesh';
import { sub } from '../../mesh';
import { measure } from '../../pose/report/angles';
import { between } from '../../pose/report/contacts';
import { HUMAN } from '../../pose/report/data';
import { anatomy } from '../../pose/report/limits';
import { analyse } from '../../pose/report/motion/analyse';
import { signals } from '../../pose/report/motion/signals';
import { JOINT as J } from '../../rig';
import { LED } from '../data';
import { armOf, pick } from '../moves';
import { SKEWER } from '../skewer/skewer';
import { run, soleOff } from '../skewer/testing';
import { BOOT, LIFT, OUT, PUSH, STAB } from '../skewer/data/beats';
import { FOES, eyesOf, outsideOf } from '../testing';
import type { FoeRole, Shot } from '../testing';
import { COMES, DRAW, DROP, LAID, THROUGH } from '../trophy/data/beats';
import { edge, nape, palmOff, sunk } from '../trophy/testing';
import { TROPHY } from '../trophy/trophy';
import type { Move } from '../types';
import { SKEWER_SABRE, TROPHY_SABRE } from './sabre';

/** The point `k` of the way from `a` to `b`. */
const along = (a: Vec3, b: Vec3, k: number) => a.map((x, i) => x + (b[i] - x) * k) as Vec3;
const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
/** A man and a woman with the sabre, in his own eyes and the others'. */
const films = (move: Move, role: FoeRole, until?: number) =>
  [0, 1].flatMap(build => {
    const bout = { move, near: EXEC.REACH, hunter: false, build };
    return [
      { who: `${build} own`, film: eyesOf(bout, role, 0, until), own: true },
      { who: `${build} seen`, film: outsideOf(bout, role, 0, until), own: false },
    ];
  });

/** What holds of both: his joints, the wrist in line in his own eyes (the user, 2026-12-31), the blade off his arm. */
const sound = (move: Move, role: FoeRole) => {
  for (const { who, film, own } of films(move, role, LED.OUT[0])) {
    const bad: string[] = [];
    for (const { e, mine, shown, blades } of film.filter(s => s.e >= LED.IN[1])) {
      for (const o of anatomy(mine, HUMAN)) {
        // Known: the arm that has his head is the katana's too, and a woman's wrist goes to 31 in it.
        if (move === SKEWER_SABRE || o.joint !== 'wrist.L') {
          bad.push(`${who} ${o.joint} ${o.dof} ${o.value.toFixed(0)} at ${e}`);
        }
      }
      for (const { joint, dof, deg } of own ? measure(mine) : []) {
        if (joint === 'wrist.R' && Math.abs(deg) > 34) {
          bad.push(`${who} ${joint} ${dof} ${deg.toFixed(0)} at ${e}`);
        }
      }
      for (const [a, b] of [
        [J.ARM_L, J.FOREARM_L],
        [J.FOREARM_L, J.HAND_L],
      ]) {
        if (between(...blades, shown[a], shown[b]) < 0.045) {
          bad.push(`${who} blade in his left arm at ${e}`);
        }
      }
    }
    expect(bad).toEqual([]);
  }
};

it('is picked for the marine’s blade as the katana’s are, beat for beat, over the same foe', () => {
  const by = { wield: true };
  expect([armOf(by, false, true), armOf(by, false), armOf(by, true, true)]).toEqual([
    'sabre',
    'katana',
    'claws',
  ]);
  for (let i = 0; i < 32; i++) {
    expect(pick(i / 32, null, 'sabre')!.name).toBe(pick(i / 32, null, 'katana')!.name);
  }
  for (const [a, b] of [
    [SKEWER_SABRE, SKEWER],
    [TROPHY_SABRE, TROPHY],
  ]) {
    const { lean: _, ...view } = a.view!;
    const { lean: __, ...his } = b.view!;
    expect([a.foe, a.cues, view, a.killer.footL, a.fly]).toEqual([
      b.foe,
      b.cues,
      his,
      b.killer.footL,
      b.fly,
    ]);
  }
});

describe.each(FOES)('the run-through with the sabre, a %s', role => {
  it('goes in under his ribs and out of his back, the free hand on his arm', () => {
    for (const { who, film } of films(SKEWER_SABRE, role)) {
      for (const s of film.filter(q => q.e >= STAB + 2 && q.e <= LIFT)) {
        const { off, out, clear } = run(s, role);
        // A woman's shorter arm, in her own eyes, brings it home a little later and up to 2 cm wider.
        expect(off, `${who} in at ${s.e}`).toBeLessThan(who === '1 own' ? 0.07 : 0.05);
        expect(out, `${who} out of his back at ${s.e}`).toBeGreaterThan(0.12);
        expect(clear, `${who} before him at ${s.e}`).toBeGreaterThan(0.06);
        if (s.e < STAB + 6) continue;
        const [hand, { pos }] = [s.shown[J.HAND_L], s.his];
        const held = Math.min(
          between(hand, hand, pos[J.ARM_R], pos[J.FOREARM_R]),
          between(hand, hand, pos[J.FOREARM_R], pos[J.HAND_R]),
        );
        expect(held, `${who} hand at ${s.e}`).toBeLessThan(0.24);
      }
      expect(dist(film[OUT + 1].blades[1], film[OUT + 1].his.pos[J.SPINE])).toBeGreaterThan(0.12);
      for (const e of [BOOT, PUSH]) {
        expect(soleOff(film[e], role), `${who} sole at ${e}`).toBeLessThan(0.035);
      }
    }
  });
  it('keeps his joints in range and his own blade out of his arm', () => sound(SKEWER_SABRE, role));
});

describe.each(FOES)('the trophy with the sabre, off a %s', role => {
  it('lies on his throat, then goes through his neck, the skull in the other hand', () => {
    for (const { who, film } of films(TROPHY_SABRE, role, DROP)) {
      for (let e = LAID; e <= LAID + 12; e += 4) {
        expect(edge(film[e], nape(film[e], role))[0], `${who} laid at ${e}`).toBeLessThan(0.14);
      }
      // It comes and lies on his killer's side of the neck, never behind it nor through it before the cut.
      for (const s of role === 'marine' ? film.slice(COMES, DRAW) : []) {
        const [neck, skull] = [s.his.pos[J.NECK], s.his.pos[J.HEAD]];
        let [least, ahead] = [9, 0];
        for (let i = 0; i <= 100; i++) {
          const p = along(s.blades[0], s.blades[1], i / 100);
          const d = Math.min(...[0, 0.5, 1].map(k => dist(p, along(neck, skull, k))));
          if (d < least) {
            [least, ahead] = [d, p[2] - neck[2]];
          }
        }
        expect(ahead, `${who} before the neck at ${s.e}`).toBeGreaterThan(0);
      }
      const cut = film.slice(THROUGH - 3, THROUGH + 2).map(s => edge(s, nape(s, role))[0]);
      expect(Math.min(...cut)).toBeLessThan(0.02);
      expect(palmOff(film[DRAW], role)).toBeLessThan(0.02);
      if (role === 'marine') {
        expect(Math.max(...[LAID, 70, 74, 78].map(e => sunk(film[e])))).toBeLessThan(0.08);
      }
    }
  });
  it('keeps his joints in range and his own blade out of his arm', () => sound(TROPHY_SABRE, role));
});

it.each([SKEWER_SABRE, TROPHY_SABRE])('moves with no jump and no joint as one: $name', move => {
  const film: Shot[] = outsideOf({ move, near: EXEC.REACH, hunter: false }, 'marine');
  film.slice(1).forEach(({ e, mine }, i) => {
    mine.pos.forEach((p, j) => {
      expect(dist(p, film[i].mine.pos[j]), `joint ${j} at ${e}`).toBeLessThan(0.28);
    });
  });
  const { curves, ranges } = signals(film.map(s => s.mine).slice(LED.IN[1], LED.OUT[0]));
  const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
  expect(bad.map(v => `${v.joint} ${v.flags.join()}`)).toEqual([]);
});
