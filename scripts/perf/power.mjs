// The machine's power and sleep, for `npm run perf`: macOS (pmset, caffeinate) and Linux (/sys/class/power_supply,
// systemd-inhibit). A run on battery or on a sleeping machine clocks the GPU down.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SYSFS_POWER = '/sys/class/power_supply';

const read = (dir, name) => {
  try {
    return readFileSync(join(dir, name), 'utf8').trim();
  } catch {
    return undefined;
  }
};

/**
 * Linux: on battery when a supply of type Battery is Discharging and no Mains or USB supply is online.
 * No supply at all (a desktop) is mains. `root` is the sysfs directory (injected by the tests).
 */
export const linuxOnBattery = (root = SYSFS_POWER) => {
  if (!existsSync(root)) {
    return false;
  }
  const supplies = readdirSync(root).map(n => join(root, n));
  const kind = d => read(d, 'type')?.toLowerCase();
  const plugged = supplies.some(
    d => ['mains', 'usb'].includes(kind(d) ?? '') && read(d, 'online') === '1',
  );
  const draining = supplies.some(d => kind(d) === 'battery' && read(d, 'status') === 'Discharging');
  return draining && !plugged;
};

/** Whether the machine runs on battery. macOS: `pmset -g batt` must say AC Power. */
export const onBattery = (platform = process.platform) =>
  platform === 'linux'
    ? linuxOnBattery()
    : !/AC Power/.test(execFileSync('pmset', ['-g', 'batt'], { encoding: 'utf8' }));

/** The error of a run on battery, naming this platform's check. */
export const batteryMessage = (platform = process.platform) =>
  `on battery: run on AC power (${platform === 'linux' ? `no Mains supply online in ${SYSFS_POWER}` : 'pmset -g batt'}), the GPU is throttled otherwise`;

/** The command that keeps the machine awake round `argv`, or none (Linux without systemd-inhibit). */
export const awakeCommand = (argv, platform = process.platform, has = hasInhibit) =>
  platform === 'linux'
    ? has()
      ? ['systemd-inhibit', '--what=idle:sleep', '--who=tiny-fps-perf', '--why=perf run', ...argv]
      : undefined
    : ['caffeinate', '-dimsu', ...argv];

const hasInhibit = () =>
  spawnSync('systemd-inhibit', ['--version'], { stdio: 'ignore' }).status === 0;

/** Re-runs this process kept awake and exits with its status; returns when already awake (PERF_AWAKE). */
export const keepAwake = () => {
  if (process.env.PERF_AWAKE) {
    return;
  }
  const cmd = awakeCommand([process.execPath, ...process.argv.slice(1)]);
  if (!cmd) {
    console.warn('systemd-inhibit not found: running without keeping the machine awake');
    return;
  }
  const r = spawnSync(cmd[0], cmd.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, PERF_AWAKE: '1' },
  });
  process.exit(r.status ?? 1);
};
