// Where a placed sound is heard: the listener stays at the AudioContext's origin looking down -z,
// and each panner is set where its sound is round the eye (audio.ts play() and its placed loops).
import type { Vec3 } from '../mesh';

/**
 * Sets the HRTF panner `p` where `at` is round a listener at `eye` looking `yaw` (a player's:
 * 0 looks toward -z): its right (cos yaw, -sin yaw) on x, its ahead (-sin yaw, -cos yaw) on -z.
 */
export const panAt = (p: PannerNode, at: Vec3, eye: Vec3, yaw: number): PannerNode => {
  const [dx, dy, dz] = at.map((v, i) => v - eye[i]);
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  p.panningModel = 'HRTF';
  p.setPosition(dx * c - dz * s, dy, dx * s + dz * c);
  return p;
};
