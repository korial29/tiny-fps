// The joints of the game's own run and stance, for the fighters of the briefings' scenes (the user, 2026-12-25:
// Krigare and Hyoko fighters in them): npx tsx scripts/art/conquest/fighter_joints.ts > scripts/art/conquest/fighter_joints.json
// Plays the move as pose-report does and writes, for each class and move, every frame's joints in centimetres
// from the soles' middle: ahead, up, to his right. Of the run one cycle, both strides, of the stance a breath.
import { load, replay } from '../../../src/client/pose/report/run';

const PLAYED = [
  ['hunter', 'sprint', 68, 104, 1],
  ['ninja', 'sprint', 68, 104, 1],
  ['hunter', 'idle', 180, 240, 12],
  ['ninja', 'idle', 180, 240, 12],
] as const;

await load();
const out: Record<string, number[][][]> = {};
for (const [role, move, from, to, step] of PLAYED) {
  const frames: number[][][] = [];
  replay({ role, move, weapon: 'none', fps: 60 }, ({ i, p, s }) => {
    if (i < from || i >= to || (i - from) % step) {
      return;
    }
    // Yaw 0 faces -z, +x on the right.
    const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    frames.push(
      s.pos.map(([x, y, z]) => {
        const [dx, dz] = [x - p.x, z - p.z];
        return [-dx * n - dz * c, y - p.y, dx * c - dz * n].map(v => Math.round(v * 1000) / 10);
      }),
    );
  });
  out[`${role}-${move}`] = frames;
}
console.log(JSON.stringify(out));
