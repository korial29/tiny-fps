// The Dictator's shell of stones heard (docs/BOSS.md "SHELL"; the user, 2026-12-25), told each frame
// by its drawer (boss/shell/ear.ts) at the tick it is drawn at: each thing once as it comes, none
// that a late joiner missed the start of. Nothing here works out what the shell does.
import { GATHER, GATHER_WARN, RISE, RISE_SHOCK } from '../../../../../shared/boss/acts';
import { ACT } from '../../../../../shared/boss/data';
import type { Flight } from '../../../../../shared/boss/flights';
import type { Ear, Heard } from '../../../../boss/shell/ear';
import type { Vec3 } from '../../../../mesh';
import type { Audio } from '../../../audio';
import { SOUND } from '../../../sounds';
import { createVolley } from '../volley';
import { BREAKS, CHEST, CRACKS, LATE, PASS } from './data';

/** A burst heard, in its slot of the track's: its flight, the balls that passed close, when the last did (s). */
interface Slot {
  f: Flight | undefined;
  /** It was told, or its telling was missed. */
  told: boolean;
  /** Its flight's step last looked at. */
  seen: number;
  passed: Set<number>;
  at: number;
}

export const createShellHearing = (
  audio: Pick<Audio, 'play'>,
  random: () => number,
  clock: () => number,
): Ear => {
  /** His act at the last frame, undefined out of his last phase. */
  let act: number | undefined;
  /** What of this act was said, by sound. */
  const said = new Set<number>();
  /** Cuts the sounds that tell what his empty bar takes back; the last few are enough. */
  let cuts: (() => void)[] = [];
  let broke: number[] = [];
  let slots: Slot[] = [];
  let crack = 0;
  // Never the same crack twice running.
  const cracks = createVolley(
    audio,
    () => {
      crack = (crack + 1 + Math.floor(random() * (CRACKS - 1))) % CRACKS;
      return SOUND.BOSS_CRACK_A + crack;
    },
    random,
    BREAKS,
  );
  const passes = createVolley(audio, () => SOUND.BOSS_PASS, random, PASS);
  let passed = -Infinity;

  const tell = (id: number, at: Vec3) => {
    const cut = audio.play(id, at);
    if (cut) {
      cuts = [...cuts.slice(-5), cut];
    }
  };
  /** Says `id` once an act, `age` ticks after its moment came. */
  const due = (id: number, age: number, at: Vec3) => {
    if (age >= 0 && !said.has(id)) {
      said.add(id);
      if (age < LATE) {
        tell(id, at);
      }
    }
  };

  /** The nearest ball of the burst in slot `s` that comes close to `eye` at its flight's next step. */
  const near = (s: Slot, f: Flight, { arena }: Heard, eye: Vec3): Vec3 | undefined => {
    let best: Vec3 | undefined;
    let least = PASS.within;
    f.orbs.forEach((o, i) => {
      const d = Math.hypot(o.x - eye[0], o.y - eye[1], o.z - eye[2]);
      const out = Math.hypot(o.x - arena[0], o.z - arena[2]);
      if (d < least && o.s >= 1 && out > PASS.out && f.ends[i] === Infinity && !s.passed.has(i)) {
        // Every ball this close is this one's whoosh.
        s.passed.add(i);
        [best, least] = [[o.x, o.y, o.z], d];
      }
    });
    return best;
  };

  return (h, eye) => {
    const T = h.track;
    if (!T.on) {
      if (act !== undefined) {
        [act, broke, slots] = [undefined, [], []];
      }
      return;
    }
    const him: Vec3 = [h.arena[0], h.arena[1] + CHEST, h.arena[2]];
    const now = clock();
    if (T.act !== act) {
      said.clear();
      if (T.act === ACT.BROKEN) {
        cuts.forEach(cut => cut());
        if (act !== undefined) {
          audio.play(SOUND.BOSS_BLOW, him);
        }
        cuts = [];
      }
      act = T.act;
    }
    if (act === ACT.RISE) {
      const t = T.risen();
      due(SOUND.BOSS_ASSEMBLE, t, him);
      due(SOUND.BOSS_LOCK, t - (RISE - RISE_SHOCK), him);
    } else if (act === ACT.GATHER) {
      const t = T.gathered();
      due(SOUND.BOSS_GATHER, t, him);
      due(SOUND.BOSS_ALERT, t - (GATHER - GATHER_WARN), him);
    }

    let burst: Vec3[] | undefined;
    for (let k = 0; k < T.broke.length; k++) {
      // Those that go all at once at his empty bar are BOSS_BLOW's.
      if (T.broke[k] !== (broke[k] ?? -1) && T.broke[k] >= 0 && !T.blown[k]) {
        const { x, y, z } = h.at(k);
        (burst ??= []).push([x, y, z]);
      }
      broke[k] = T.broke[k];
    }
    if (burst) {
      cracks(burst, eye, now);
    }

    for (let i = 0; i < T.thrown.length; i++) {
      const { f, gone, born } = T.thrown[i];
      const s = (slots[i] ??= {
        f: undefined,
        told: true,
        seen: 0,
        passed: new Set(),
        at: -Infinity,
      });
      if (f !== s.f) {
        Object.assign(s, { f, told: !f, seen: 0, at: -Infinity });
        s.passed.clear();
      }
      // The drawn clock runs a little behind the snapshot that brought it.
      const age = s.told ? -1 : h.age(born);
      if (f && age >= 0) {
        s.told = true;
        if (age < LATE && gone < 0) {
          tell(SOUND.BOSS_SPIRAL + f.burst.kind, him);
        }
      }
      if (f && gone < 0 && f.seen !== s.seen) {
        s.seen = f.seen;
        const at = near(s, f, h, eye);
        if (at && now - s.at >= PASS.again && now - passed >= PASS.gap) {
          s.at = passed = now;
          passes([at], eye, now);
        }
      }
    }
  };
};
