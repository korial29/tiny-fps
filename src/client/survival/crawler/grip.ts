// The crawler latched on a head (the user, 2026-12-12): it slams onto the face, its legs open, then
// wraps them round the head and squeezes, for the lock's 2 s. Seen by others round the victim's
// face; seen by the victim himself, before his own eyes, filling his view. One function the
// crawler's sculpt owns: it gets the head's pose and the latch's progress, nothing else.
import { GLORY_TICKS } from '../../../shared/constants/health';
import { basis, place, segment, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import {
  BLACK,
  BODY,
  BODY_R,
  GRIP_AHEAD,
  GRIP_AHEAD_OWN,
  GRIP_BEAT,
  GRIP_DROP,
  GRIP_FROM,
  GRIP_OUT,
  GRIP_SLAM,
  GRIP_SQUEEZE,
  GRIP_WRAP,
  HEAD_R,
} from './data';

/** The head a crawler holds: where the eyes are, where they look (yaw zero faces -z, pitch up). */
export interface Head {
  eye: Vec3;
  yaw: number;
  pitch: number;
  /** The victim's own eyes: the camera itself, not his face seen by another. */
  own: boolean;
}

/** The latch's progress, 0 at the grip to 1 at the kill, from the crawler's `lock` ticks left. */
export const gripOf = (lock: number): number => Math.min(1, Math.max(0, 1 - lock / GLORY_TICKS));

/** Draws the crawler latched on `head`, `t` of the way through the latch (gripOf()), at `lod` 0 to 2. */
export const grip = (v: Out, lod: number, head: Head, t: number, now: number): void => {
  // It faces the eyes: its forward is the head's back.
  const axes = basis(head.yaw + Math.PI, -head.pitch);
  const [r, u, f] = axes;
  const look: Vec3 = [-f[0], -f[1], -f[2]];
  // The slam: from further out, legs open, onto the face; then the squeeze, beat after beat.
  const slam = Math.min(1, t / GRIP_SLAM);
  const ease = 1 - (1 - slam) ** 3;
  const squeeze =
    slam < 1 ? 0 : GRIP_SQUEEZE * Math.max(0, Math.sin(now * GRIP_BEAT * 2 * Math.PI));
  const ahead = (head.own ? GRIP_AHEAD_OWN : GRIP_AHEAD) + GRIP_FROM * (1 - ease);
  const drop = head.own ? 0 : GRIP_DROP;
  const at: Vec3 = [0, 1, 2].map(i => head.eye[i] + look[i] * ahead - (i === 1 ? drop : 0)) as Vec3;
  const body = solid(lod, BODY, [BODY_R * 0.7, BODY_R, BODY_R * 0.8]);
  place(v, body, at, axes, [0, 0, -BODY / 2], 1, BLACK);
  place(v, solid(lod, 0, [HEAD_R]), at, axes, [0, 0.02, BODY / 2 + HEAD_R * 0.6], 1, BLACK);
  const leg = solid(lod, 1, [0.018, 0.012], [1, 1]);
  // Open at the slam, wrapped round the head after it.
  const [out, wrap] = [GRIP_OUT * (1.6 - 0.6 * ease) - squeeze, GRIP_WRAP * ease];
  for (let k = 0; k < 8; k++) {
    // Round the body, as a hand round a ball: each leg at its own angle about the forward axis.
    const a = ((k + 0.5) / 8) * 2 * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const side: Vec3 = [0, 1, 2].map(i => r[i] * c + u[i] * s) as Vec3;
    const hip: Vec3 = [0, 1, 2].map(i => at[i] + side[i] * BODY_R * 0.7) as Vec3;
    const foot: Vec3 = [0, 1, 2].map(i => at[i] + side[i] * out + f[i] * wrap) as Vec3;
    const knee: Vec3 = [0, 1, 2].map(
      i => (hip[i] + foot[i]) / 2 + side[i] * 0.06 - f[i] * 0.03,
    ) as Vec3;
    segment(v, leg, hip, knee, f, 1, 1, BLACK);
    segment(v, leg, knee, foot, f, 1, 1, BLACK);
  }
};
