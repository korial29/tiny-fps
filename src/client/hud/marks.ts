// The HUD's markers toward the flags, toward the own base while its flag is being carried home,
// toward king of the hill's zone, toward assassination's officer and toward escort's VIP and
// extraction: where on the screen each one goes. A target in view gets its mark over it; one off screen
// or behind gets an arrow on the edge of the screen, pointing the way to turn. Pure, no DOM.
import { FLAG } from '../../shared/types';
import { HOLD } from '../../shared/zone/data';
import { ESCORTS } from '../../shared/vip/data';
import type { FlagState } from '../../shared/types';
import { MARK_UP } from '../assault/objective/data';
import type { Point } from '../assault/objective';
import type { Vec3 } from '../mesh';

export interface Mark {
  /**
   * The team whose flag or base it is, or who holds the zone: its colour; -1 for the station's and
   * a contested zone, in amber; EMPTY_MARK for a zone nobody is in, in white; OFFICER_MARK for
   * assassination's officer, in his gold; red (ESCORTS) for escort's VIP and extraction.
   */
  team: number;
  kind:
    | 'flag'
    | 'base'
    | 'station'
    | 'post'
    | 'zone'
    | 'point'
    | 'officer'
    | 'leader'
    | 'vip'
    | 'extract'
    | 'doubt';
  /** Where it is on the screen, in [0, 1] from the top left. */
  x: number;
  y: number;
  /** Radians clockwise from straight up that the arrow points at; absent when the mark is over its target. */
  arrow?: number;
  /** The label: the distance in metres. */
  text: string;
  /** A landing's point: its badge's sign and the share of its hold done, 0 to 1; a guard's doubt: its sign and how full it is. */
  badge?: { sign: string; share: number };
}

/** Mark.team of a zone nobody holds. */
export const EMPTY_MARK = -2;

/** Mark.team of assassination's officer: drawn in gold, as he is. */
export const OFFICER_MARK = -3;

/** The officer's mark colour: the gold of the champion's health frame (play/shell.ts). */
export const OFFICER_GOLD = '#ffd76a';

/** Height above the officer's feet the mark aims at: over his head. */
const HEAD = 2.2;

/** The screen area a mark stays in: the middle of the screen, clear of the score at the top. */
const BOX = { x0: 0.05, x1: 0.95, y0: 0.15, y1: 0.92 };

/**
 * The angle to the right of straight ahead, in radians (0 ahead, π/2 to the right, ±π behind), at
 * which the point (x, z) is seen from the eye (ex, ez) looking along `yaw`.
 */
export const bearing = (ex: number, ez: number, yaw: number, x: number, z: number): number => {
  const [dx, dz] = [x - ex, z - ez];
  // forward(yaw) is (-sin, -cos), the right of it (cos, -sin).
  return Math.atan2(
    dx * Math.cos(yaw) - dz * Math.sin(yaw),
    -dx * Math.sin(yaw) - dz * Math.cos(yaw),
  );
};

/** The point of the screen's box the direction `angle` (see bearing) leaves it by, from its centre. */
export const edge = (angle: number): [number, number] => {
  const [ux, uy] = [Math.sin(angle), -Math.cos(angle)];
  const [cx, cy] = [(BOX.x0 + BOX.x1) / 2, (BOX.y0 + BOX.y1) / 2];
  const [hx, hy] = [(BOX.x1 - BOX.x0) / 2, (BOX.y1 - BOX.y0) / 2];
  const k = Math.min(hx / (Math.abs(ux) || 1e-9), hy / (Math.abs(uy) || 1e-9));
  return [cx + ux * k, cy + uy * k];
};

/** What the markers read. */
export interface MarkScene {
  /** The own player: eye position and id, and the camera yaw. */
  eye: Vec3;
  id: number;
  team: number;
  yaw: number;
  flags: readonly FlagState[];
  bases: readonly Vec3[];
  /** Where a player is (his feet), for the carrier of a flag. */
  where(id: number): Vec3 | undefined;
  /** A world point on the screen as of the last frame, or undefined behind the camera. */
  project(x: number, y: number, z: number): [number, number] | undefined;
  /** The orbital mission's marker: the station or its command post, and where (mission.ts). */
  goal?: { kind: 'station' | 'post'; at: Vec3 };
  /** King of the hill's zone: its foot (zoneOf()) and who holds it (Snapshot.zone, HOLD). */
  zone?: { at: Vec3; holder: number };
  /** The landing's points at stake (assault/objective/): each told by its name, and the share taken. */
  points?: readonly Point[];
  /** Assassination: the officer's feet, to the attackers alone while he is up (mission.ts). */
  officer?: Vec3;
  /** An uprising's leader, once his gate is open: his feet, in the officer's gold (mission.ts). */
  leader?: Vec3;
  /** The infiltration: the guard whose doubt is the most filled, how full it is, and whether he raised the alarm. */
  doubt?: { at: Vec3; share: number; alarm: boolean };
  /** Escort: the VIP's feet, to his team alone while he is up, and the extraction, to all (mission.ts). */
  vip?: Vec3;
  extract?: Vec3;
}

/** Height above a flag's foot the mark aims at: the top of the pole. */
const TIP = 2.6;

/**
 * The markers of a frame: each flag but one the player carries, and the own base while he carries
 * (which stands for his own flag too while it is home there).
 */
export const marks = (s: MarkScene): Mark[] => {
  const out: Mark[] = [];
  const one = (
    team: number,
    kind: Mark['kind'],
    [x, y, z]: Vec3,
    tip = TIP,
    name = '',
    badge?: Mark['badge'],
  ) => {
    const d = Math.round(Math.hypot(x - s.eye[0], y + tip - s.eye[1], z - s.eye[2]));
    const on = s.project(x, y + tip, z);
    const ok = on && on[0] >= BOX.x0 && on[0] <= BOX.x1 && on[1] >= BOX.y0 && on[1] <= BOX.y1;
    const text = `${name}${d} m`;
    if (ok) {
      out.push({ team, kind, x: on[0], y: on[1], text, ...(badge ? { badge } : {}) });
    } else {
      const a = bearing(s.eye[0], s.eye[2], s.yaw, x, z);
      const [px, py] = edge(a);
      out.push({ team, kind, x: px, y: py, arrow: a, text, ...(badge ? { badge } : {}) });
    }
  };
  const carrying = s.flags.some(f => f.state === FLAG.CARRIED && f.by === s.id);
  s.flags.forEach((f, team) => {
    if (f.state === FLAG.CARRIED && f.by === s.id) {
      // Carried by the player: he knows where it is. His base is where to go.
      one(s.team, 'base', s.bases[s.team]);
      return;
    }
    // His flag at home is at that base: one mark says it.
    if (carrying && team === s.team && f.state === FLAG.HOME) {
      return;
    }
    const at =
      f.state === FLAG.HOME
        ? s.bases[team]
        : f.state === FLAG.DROPPED
          ? ([f.x, f.y, f.z] as Vec3)
          : s.where(f.by);
    if (at) {
      one(team, 'flag', at);
    }
  });
  if (s.goal) {
    one(-1, s.goal.kind, s.goal.at, 0.4);
  }
  if (s.zone) {
    const { at, holder } = s.zone;
    const team = holder === HOLD.CONTESTED ? -1 : holder === HOLD.EMPTY ? EMPTY_MARK : holder;
    one(team, 'zone', at, 0.4);
  }
  for (const { name, sign, zone, holder, share } of s.points ?? []) {
    const taken = share > 0 ? ` ${Math.floor(share * 100)}%` : '';
    one(holder === HOLD.CONTESTED ? -1 : holder, 'point', zone.at, MARK_UP, `${name}${taken} · `, {
      sign,
      share,
    });
  }
  if (s.officer) {
    one(OFFICER_MARK, 'officer', s.officer, HEAD);
  }
  if (s.leader) {
    one(OFFICER_MARK, 'leader', s.leader, HEAD);
  }
  if (s.doubt) {
    const { at, share, alarm } = s.doubt;
    one(-1, 'doubt', at, HEAD, '', { sign: alarm ? '!' : '?', share });
  }
  if (s.vip) {
    one(ESCORTS, 'vip', s.vip, HEAD);
  }
  if (s.extract) {
    one(ESCORTS, 'extract', s.extract, 0.4);
  }
  return out;
};
