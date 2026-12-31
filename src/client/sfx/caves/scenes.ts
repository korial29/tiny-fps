// The caves' scenes heard (docs/CAVES.md "Scenes"): each sound at its moment, where the cast then has who makes it
// (caves/cast/). Numbers in mix.ts.
import type { CavesDef } from '../../../shared/caves/types';
import { BROOD } from '../../caves/cast/ceiling.data';
import { MAN, RUN, SHOTS, T } from '../../caves/cast/latched.data';
import { LEAD } from '../../caves/cast/blast.data';
import { SAYS, VANISH } from '../../caves/cast/escape.data';
import { PLACES } from '../../caves/cast/threat';
import { MEN, STAMP } from '../../guards/data/threat';
import { through } from '../../caves/cast/track';
import { FALLS, ROCK_AT } from '../../caves/rockfall/data';
import type { Vec3 } from '../../mesh';
import { THREAT } from '../../voice/guard/play';
import type { Clip, Sprite } from '../audio';
import { SOUND } from '../sounds';
import { escapePart } from './escape';
import {
  CEILING,
  CHIEF,
  GUARDED,
  LATCHED,
  LEECH_AT,
  MAN_AT,
  RIFLE,
  STAMPED,
  THREATENS,
} from './mix';
import type { Cue } from './mix';

/** A scene's cues in order, and where the one numbered `who` is at `t`. */
export interface Part {
  cues: readonly Cue[];
  at(who: number, t: number): Vec3;
  /** One with a fade of its own (presence/data.ts), played as it is: when, and from where. */
  far?: { at: number; id: number; from: Vec3 };
  /** What is spoken in it: seconds from its start, the clip of a lazy sprite, by whom, `tall` m over his place, dB. */
  said?: { at: number; sprite: Sprite; clip: Clip; who: number; tall: number; db: number };
}

const L = LATCHED;
const latched: Part = {
  cues: (
    [
      ...SHOTS.map((t, i): Cue => [
        t,
        SOUND.CAVES_SHOT,
        MAN_AT,
        RIFLE.db,
        1 + RIFLE.stray * Math.sin(2.4 * i),
      ]),
      [T.leap, SOUND.CAVES_LEAP, LEECH_AT, L.leap.db, L.leap.rate],
      [T.grab + L.yell.late, SOUND.CAVES_YELL, MAN_AT, L.yell.db, 1],
      [T.drop + L.clatter.late, SOUND.CAVES_CLATTER, MAN_AT, L.clatter.db, 1],
      [T.latch - L.scream.early, SOUND.CAVES_SCREAM, MAN_AT, L.scream.db, 1],
      [L.knees.at, SOUND.CAVES_THUD, MAN_AT, L.knees.db, L.knees.rate],
      [T.dead + L.fall.late, SOUND.CAVES_THUD, MAN_AT, L.fall.db, L.fall.rate],
      [T.rise + L.gurgle.late, SOUND.CAVES_GURGLE, MAN_AT, L.gurgle.db, L.gurgle.rate],
      [T.rise + L.up.late, SOUND.CAVES_GURGLE, MAN_AT, L.up.db, L.up.rate],
    ] as Cue[]
  ).sort((a, b) => a[0] - b[0]),
  at(who, t) {
    const [x, y, z] = through(who === LEECH_AT ? RUN : MAN, t);
    return [x, y + 1, z];
  },
};

const ceiling = (def: Pick<CavesDef, 'scenes'>): Part => {
  // Under the roof its camera looks up at.
  const y = def.scenes.find(s => s.kind === 'ceiling')?.camera?.to[1] ?? 0;
  return {
    cues: CEILING,
    at(who, t) {
      const [x, z] = through(BROOD[who].way, t);
      return [x, y, z];
    },
  };
};

/** The guards' own part comes after it (cast/blast.ts). */
const later = ([at, ...cue]: Cue): Cue => [at + LEAD, ...cue];

const guarded: readonly Cue[] = [
  [STAMP, SOUND.HALBERD_BUTT, CHIEF, STAMPED.butt.db, STAMPED.butt.rate] as Cue,
  [
    STAMP + STAMPED.plates.late,
    SOUND.STEP_METAL,
    CHIEF,
    STAMPED.plates.db,
    STAMPED.plates.rate,
  ] as Cue,
  ...MEN.flatMap(({ from, lift, fall }, i): Cue[] => {
    const { foot, stop, stray } = GUARDED;
    const own = 1 + stray * Math.sin(2.4 * i + 1);
    const down = from + lift + fall;
    return [
      [from + GUARDED.lift.late, SOUND.STEP_METAL, i + 1, GUARDED.lift.db, GUARDED.lift.rate / own],
      [down - foot.early, SOUND.STEP, i + 1, foot.db, foot.rate * own],
      [down + stop.late, SOUND.STEP_METAL, i + 1, stop.db, stop.rate * own],
    ];
  }),
];

const threat: Part = {
  cues: guarded.map(later).sort((a, b) => a[0] - b[0]),
  at: who => [...PLACES[who].at],
  // The rock that shuts the gorge, on the blast's own frame (the user, 2026-12-31).
  far: { at: FALLS.blast, id: SOUND.CAVES_ROCKFALL, from: ROCK_AT },
  said: { ...THREAT, who: CHIEF, ...THREATENS, at: THREATENS.at + LEAD },
};

/** Each scene's part, by its kind: none for one heard elsewhere (`leave`, ship.ts). `chief`: where the guards' chief is, his feet. */
export const partsOf = (
  def: Pick<CavesDef, 'scenes'>,
  chief: () => Vec3 = () => [...PLACES[CHIEF].at],
): Partial<Record<string, Part>> & Record<'latched' | 'ceiling' | 'threat' | 'escape', Part> => ({
  latched,
  ceiling: ceiling(def),
  threat,
  escape: escapePart({ line: SAYS, vanish: VANISH, at: chief }),
});
