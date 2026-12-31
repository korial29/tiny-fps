// The xeno's body over its gait (stance() in stance.ts): its prowl, its swipe, its feast, all fours and its swim.
import { GLORY_TICKS } from '../../shared/constants/health';
import { BITE, devour } from '../body/motion';
import { kit } from '../classes/kit';
import { coil } from '../ready/coil';
import { tightness } from '../ready/gun';
import { slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { FEAST } from '../xeno/feast/constants';
import { ease } from './carry';
import { menace, prowl, stood } from './prowl';
import type { Runner } from './types';

/** How far the xeno and its prey rock together (swaying()), still as its teeth go in. */
export const rocking = (r: Runner): number => {
  const e = r.maul ?? 0;
  return (
    0.7 *
    kit.xeno.swaying(GLORY_TICKS - e, r.mount!) *
    (1 - kit.xeno.swell(e, BITE[1], BITE[2], 999, 1000))
  );
};

/** The xeno `r` over the gait's `pose`: wholly on all `fours`, or on its prey `mate`. */
export const beast = (pose: Pose, r: Runner, fours: boolean, mate: Runner['with']): Pose => {
  const { p } = r;
  // On all fours in a sprint and on a wall, which leaves nothing of the prowl once it is all in.
  if (!fours) {
    pose = coil(prowl(pose, solve(pose), p, r.t, stood(r), r.gait.slid, tightness(r)), r);
  }
  // A swipe of its claws: a feral slash over the prowl, not a punch (xeno/swipe/swipe.ts).
  if (r.swipe) {
    pose = kit.xeno.swiped(pose, r.swipe);
  }
  // Its head still down at his a while after the kill (FEAST.FEED), lifted slowly at the end;
  // turned to him all along, whatever the player looks at.
  const fed = ease((r.feed ?? 0) / FEAST.FEED[1]);
  const prey = mate ?? (fed ? r.fedOn : undefined);
  if (prey) {
    pose = kit.xeno.intent(pose, prey, Math.max(r.mount ?? 0, fed));
  }
  // Lifting, it keeps its head low (FEAST.LOW), then lets it come up slowly: not too high at once.
  const [held, slow] = FEAST.LOW;
  if (r.menace || p.lock || mate || fed) {
    const bite = r.feed ? held + (devour(0) - held) * fed : 0;
    pose = menace(pose, p.lock ? devour(GLORY_TICKS - (r.maul ?? GLORY_TICKS - p.lock)) : bite);
  } else if (r.low) {
    // The whole of its menace let go of together, as its head comes up.
    const k = ease(r.low / slow);
    const m = menace(pose, held);
    pose = { ...pose, rot: pose.rot.map((q, j) => slerp(q, m.rot[j], k)) };
  }
  pose = r.fours?.apply(pose) ?? pose;
  // In the water it swims as an eel does (swim/swim.ts), whatever the gait under it.
  pose = r.swim?.apply(pose) ?? pose;
  if (mate) {
    // After the kill it hops back off him on an arc (FEAST.HOP), its head still at his.
    // It pushes off: slow at first.
    const m = p.lock ? r.mount! : 1 - (1 - r.mount!) ** 1.5;
    const hop = p.lock ? 0 : Math.sin(Math.PI * (1 - m));
    pose = kit.xeno.seize(pose, mate, m, p.lock ? rocking(r) : 0, hop, r.size);
  }
  // Standing as it eats; down in a low hunting crouch only at the end, as its head comes up
  // (FEAST.CROUCH, the user 2026-11-17), then back to its prowl slowly.
  pose = kit.xeno.crouch(pose, r.feed ? 1 - fed : ease((r.low ?? 0) / slow));
  if (r.maul !== undefined) {
    const done = p.lock || r.maul >= GLORY_TICKS - 3;
    const w = (done ? 1 : r.mount!) * (1 - (r.fours?.weight ?? 0));
    pose = kit.xeno.maul(pose, r.maul, r.fate ?? 0, w, r.held);
    pose = r.eyed ? kit.xeno.glare(pose, r.eyed, r.maul, r.fate ?? 0, w) : pose;
  }
  // It shakes what it bites, then only chews (glare()).
  pose = kit.xeno.chew(
    pose,
    (p.lock ? kit.xeno.eating(p.lock, r.mount ?? 0) : fed) * kit.xeno.shaking(r.maul ?? 0),
    r.t,
  );
  // Its dome's rear kept off its back whatever the pose (the coordinator, 2026-12-08), more so
  // in the feast, bent over its prey.
  // Under a ceiling its head is tipped right back, to its prey under it.
  pose = kit.xeno.nape(
    pose,
    r.fours?.hang?.share ? r.fours.hang.nape : Math.max(r.mount ?? 0, fed),
  );
  return pose;
};
