// Kazehime's fight heard, from the snapshots (docs/KAZEHIME.md "Heard"; ../blows/hearing.ts): each blade as
// it is told, the gust from the side it blows from, her shrines a note apart, the storm by how far out of
// the eye the player is, the updrafts at their feet, a hit from the air brighter than one from the floor.
// In her chunk (../kaze-fight.ts), handed each snapshot by cue.ts.
import { ACT, PHASE } from '../../../../shared/boss/data';
import { AIR, DRAFT, GALE, GUST, HANDS, SHRINE, SUMMON } from '../../../../shared/boss/kaze/data';
import { cutOf } from '../../../../shared/boss/kaze/gales';
import { ORDER } from '../../../../shared/boss/wave';
import { EXEC } from '../../../../shared/constants/health';
import { forward } from '../../../../shared/physics/maths';
import type { Gale, KazeState } from '../../../../shared/types';
import { BLOWS } from '../../../boss/beats';
import { hearShell } from '../../../boss/shell/ear';
import { hearStorm } from '../../../boss/storm/ear';
import type { Vec3 } from '../../../mesh';
import { kazeId } from '../../../survival/look';
import type { Audio, Loop } from '../../audio';
import { SOUND } from '../../sounds';
import { createHearing } from '../blows/hearing';
import type { Body, Fight, Scene } from '../blows/hearing';
import {
  APART,
  BREAST,
  GROUNDED,
  HOWLS,
  NOTES,
  OTHERS,
  PAIR,
  REACH,
  TOLLS,
  UPWIND,
  stormAt,
} from './data';
import { KAZE_SOUNDS, kazeSamples } from './render';

/** The sound that tells each act that is no throw. */
const SAID: Readonly<Record<number, number>> = {
  [ACT.FALLEN]: SOUND.KAZE_FALL,
  [ACT.RISE]: SOUND.KAZE_EYE,
  [ACT.DIVE_WIND]: SOUND.KAZE_HAWK,
  [ACT.SPENT]: SOUND.KAZE_SPENT,
};
/** The sound that tells each kind of throw, and throws it. */
const THROWN: Readonly<Record<number, number>> = {
  [GALE.FLAT]: SOUND.KAZE_FLAT,
  [GALE.EDGE]: SOUND.KAZE_EDGE,
  [GALE.FAN]: SOUND.KAZE_FEATHERS,
  [GALE.WHEEL]: SOUND.KAZE_WHEEL,
};
/** The acts that put her down: what she was about to throw dies out. */
const DOWN: ReadonlySet<number> = new Set([ACT.FALLEN, ACT.KNEEL, ACT.BROKEN]);

/** Whether `g` was there already in `was`: the same throw, younger. */
const known = (g: Gale, was: readonly Gale[]): boolean =>
  was.some(
    o =>
      o.kind === g.kind &&
      o.t <= g.t &&
      o.yaw === g.yaw &&
      o.x === g.x &&
      o.y === g.y &&
      o.z === g.z,
  );
const brokenIn = (k: KazeState): number => k.shrines.filter(s => s.id < 0).length;

export const createFight = (
  audio: Pick<Audio, 'play' | 'bank' | 'loop'>,
  random = Math.random,
  clock = () => performance.now() / 1000,
): Fight => {
  // No other boss's ears are left from a match before.
  hearShell(undefined);
  hearStorm(undefined);
  let storm: Loop | undefined;
  let blowing = false;
  /** Cuts what she was throwing or blowing short: her last blade's, the gust's. */
  let cuts: (() => void)[] = [];
  /** Where each shrine stood, for the one that breaks: its body is gone from the snapshot that says so. */
  const places: Vec3[] = [];
  let struck = -Infinity;
  let rung = -Infinity;
  let falling = false;
  let cracked = false;
  let dead = false;
  /** Cuts her dive's air as she ends it. */
  let halt: (() => void) | undefined;
  /** The nave's floor, one height all over: where the lowest on his feet stands. */
  let floor = 0;

  const hold = (cut: (() => void) | undefined) => {
    if (cut) {
      cuts = [...cuts.slice(-1), cut];
    }
  };
  const hush = () => {
    cuts.forEach(cut => cut());
    cuts = [];
  };

  const throws = ({ boss, was }: Scene) => {
    for (const g of boss.kaze?.gales ?? []) {
      if (g.t < cutOf(g.kind).wind / 2 && !known(g, was?.kaze?.gales ?? [])) {
        hold(audio.play(THROWN[g.kind], [g.x, g.y, g.z], 0, 0.98 + 0.04 * random()) || undefined);
      }
    }
  };

  const gust = ({ boss, was, at }: Scene, ear: Body | undefined) => {
    const g = boss.kaze?.gust;
    if (g && !was?.kaze?.gust && g.t > GUST.ticks) {
      const [fx, fz] = forward(g.yaw);
      const from = ear ? [ear.x, ear.y + 1.5, ear.z] : at;
      hold(
        audio.play(SOUND.KAZE_GUST, [from[0] - fx * UPWIND, from[1], from[2] - fz * UPWIND]) ||
          undefined,
      );
    }
  };

  const shrines = ({ boss, was, at, players }: Scene) => {
    const k = boss.kaze;
    const old = was?.kaze;
    if (!k) {
      return;
    }
    if (old && k.round > old.round && k.round > 1) {
      audio.play(SOUND.KAZE_RAISE, at);
    }
    let broken = old ? brokenIn(old) : 0;
    k.shrines.forEach((s, i) => {
      const body = players.find(p => p.id === s.id);
      if (body) {
        places[i] = [body.x, body.y + 1.2, body.z];
      }
      const o = old?.round === k.round ? old.shrines[i] : undefined;
      const spot = places[i] ?? at;
      if (!o || o.id < 0) {
        return;
      }
      if (s.id < 0) {
        audio.play(SOUND.KAZE_BREAK, spot, 0, NOTES[Math.min(broken++, SHRINE.n - 1)]);
      } else if (o.priest >= 0 && s.priest < 0) {
        audio.play(SOUND.KAZE_OPEN, spot);
      } else if (s.hp < o.hp && clock() - rung >= TOLLS) {
        rung = clock();
        audio.play(SOUND.KAZE_STRUCK, spot, 0, NOTES[Math.min(broken, SHRINE.n - 1)]);
      }
    });
  };

  const eye = ({ boss }: Scene, ear: Body | undefined) => {
    const e = boss.kaze?.eye;
    if (e && !dead) {
      // Closing in from 30 m, it is outside them all: the breath of its middle.
      const out = ear ? Math.hypot(ear.x - e.x, ear.z - e.z) - e.r : -e.r;
      storm ??= audio.loop(SOUND.KAZE_STORM);
      storm.set(stormAt(out), out > 0 ? HOWLS[1] : HOWLS[0]);
      blowing = true;
    } else if (blowing) {
      storm!.set(0, HOWLS[0]);
      blowing = false;
    }
  };

  const drafts = ({ boss, was }: Scene) => {
    const old = was?.kaze?.drafts ?? [];
    boss.kaze?.drafts.forEach((d, i) => {
      const o = old.find(q => q.x === d.x && q.z === d.z && q.t <= d.t);
      const foot: Vec3 = [d.x, floor + 1.2, d.z];
      const rate = PAIR[i % PAIR.length];
      if (!o && d.t < DRAFT.wind / 2) {
        audio.play(SOUND.KAZE_DRAFT, foot, 0, rate);
      } else if (o && o.t < DRAFT.wind && d.t >= DRAFT.wind) {
        audio.play(SOUND.KAZE_LIFT, foot, 0, rate);
      }
    });
  };

  /** Her bar drops: no snapshot says by whose hand, so the ear goes by who is up there with her. */
  const hits = ({ boss, was, him, at, players, me }: Scene) => {
    const now = clock();
    if (!was || was.phase !== boss.phase || boss.hp >= was.hp || now - struck < APART) {
      return;
    }
    struck = now;
    const up = players.filter(
      p =>
        p.id !== him.id &&
        !p.down &&
        !p.ground &&
        p.y >= floor + AIR.over &&
        (p.id === me || Math.hypot(p.x - him.x, p.z - him.z) <= REACH),
    );
    const rate = 0.95 + 0.1 * random();
    if (boss.phase === PHASE.EYE && up.length) {
      audio.play(SOUND.KAZE_HIT_AIR, at, up.some(p => p.id === me) ? 0 : OTHERS, rate);
    } else {
      audio.play(SOUND.KAZE_HIT, at, GROUNDED, rate);
    }
  };

  /** Down from her altar; her face cracked by the execution's last cut or by her change; her end. */
  const falls = ({ boss, was, him, at }: Scene) => {
    falling = boss.act === ACT.FALLEN && (falling || was?.act !== boss.act);
    if (falling && was && him.ground) {
      falling = false;
      audio.play(SOUND.KAZE_LAND, [him.x, him.y, him.z]);
    }
    const cut = him.exec === EXEC.VICTIM && !!him.lock && EXEC.TICKS - him.lock >= BLOWS.LAST;
    const changed = boss.act === ACT.RISE && was?.act !== boss.act;
    if (was && !cracked && (cut || changed)) {
      audio.play(SOUND.KAZE_CRACK, at);
    }
    // Once for the first cut, once more for the last.
    cracked = cut || (cracked && boss.act !== ACT.FIGHT);
    if (was && him.down && !dead) {
      audio.play(SOUND.KAZE_DEATH, at);
    }
    dead = !!him.down;
  };

  return createHearing(audio, { ids: KAZE_SOUNDS, samples: kazeSamples }, kazeId, {
    chest: BREAST,
    starts: [
      [ACT.ORDER, ORDER, SOUND.KAZE_ORDER],
      [ACT.SUMMON, SUMMON, SOUND.KAZE_SUMMON],
    ],
    shock: true,
    knee: () => SOUND.KAZE_KNEE,
    tell({ boss, at, players, me }) {
      const { act } = boss;
      halt?.();
      halt = undefined;
      if (DOWN.has(act)) {
        hush();
      }
      const lane = boss.kaze?.lane;
      if (act === ACT.DIVE && lane) {
        // Where she passes nearest to the ear.
        const ear = players.find(p => p.id === me);
        const [fx, fz] = forward(lane.yaw);
        const s = ear ? (ear.x - lane.x) * fx + (ear.z - lane.z) * fz : lane.run / 2;
        const on = Math.max(0, Math.min(lane.run, s));
        const y = ear ? ear.y + HANDS : at[1];
        halt = audio.play(SOUND.KAZE_DIVE, [lane.x + fx * on, y, lane.z + fz * on]) || undefined;
        return halt;
      }
      const id = SAID[act];
      return (id && audio.play(id, at)) || undefined;
    },
    each(s) {
      const ear = s.players.find(p => p.id === s.me);
      const stand = s.players.filter(p => p.ground && !p.down).map(p => p.y);
      floor = stand.length ? Math.min(...stand) : floor;
      shrines(s);
      throws(s);
      gust(s, ear);
      falls(s);
      eye(s, ear);
      drafts(s);
      hits(s);
    },
    end() {
      storm?.set(0, HOWLS[0]);
      hush();
      halt?.();
      halt = undefined;
      places.length = 0;
      [blowing, falling, cracked, dead] = [false, false, false, false];
      [struck, rung] = [-Infinity, -Infinity];
    },
  });
};
