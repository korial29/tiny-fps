"""The work on a synthesised voice shared by scripts/advisors.py and scripts/narrator.py: equaliser, pitch,
size of the throat, growl, whisper and breath. Mono floats at RATE."""
import numpy as np

RATE = 24000


def eq(a, points):
    """Gains in dB at (Hz) points."""
    n = len(a) + 4800
    x, y = zip(*points)
    db = np.interp(np.log(np.fft.rfftfreq(n, 1 / RATE) + 1), np.log(x), y)
    return np.fft.irfft(np.fft.rfft(a, n) * 10 ** (db / 20), n)[: len(a)]


def pitch(a):
    """The pitch each 10 ms, Hz (0 unvoiced), by normalised autocorrelation, 45 to 320 Hz."""
    hop, win, lo, hi = 240, 1440, RATE // 320, RATE // 45 + 2
    p = np.pad(a, win)
    f = np.stack([p[win + i * hop - win // 2 : win + i * hop + win // 2] for i in range(len(a) // hop)])
    f = f - f.mean(1, keepdims=True)
    w = np.hanning(win)
    same = lambda x: np.fft.irfft(np.abs(np.fft.rfft(x, 4096)) ** 2)[..., :hi]
    ac, wa = same(f * w), same(w)
    ac = ac / (ac[:, :1] + 1e-9) / (wa / wa[0])
    e = np.sqrt((f**2).mean(1))
    k = (ac[:, lo:] - 0.00025 * np.arange(hi - lo)).argmax(1) + lo
    voiced = (ac[np.arange(len(k)), k] > 0.5) & (e > 0.08 * np.percentile(e, 95))
    return np.where(voiced, RATE / k, 0)


def phase(a, rng, jitter):
    """The voice's running pitch phase, cycles: held through the unvoiced, wandering by `jitter`."""
    f = pitch(a)
    mid = np.median(f[f > 0])
    v = (f > 0.6 * mid) & (f < 1.6 * mid)
    i = np.arange(len(f))
    f = np.convolve(np.pad(np.interp(i, i[v], f[v]), 3, "edge"), np.ones(7) / 7, "valid")
    f = f * (1 + jitter * np.convolve(rng.standard_normal(len(f)), np.ones(3) / 3**0.5, "same"))
    return np.cumsum(np.interp(np.arange(len(a)), i * 240, f)) / RATE


def deepen(a, r):
    """Slowed by r: pitch and formants times r."""
    m = round(len(a) / r)
    f, g = np.fft.rfft(a), np.zeros(m // 2 + 1, complex)
    k = min(len(f), len(g))
    g[:k] = f[:k]
    return np.fft.irfft(g, m) * m / len(a)


def compress(a):
    """Slow levelling: a voice with few peaks."""
    e = np.sqrt(np.convolve(a**2, np.hanning(720) / 360, "same") + 1e-9)
    return a * np.minimum(1, (e / np.percentile(e[e > 0.02 * e.max()], 60)) ** (1 / 1.8 - 1))


def growl(a, turns, depth):
    """The false vocal folds: every second pitch period damped, less at the phrase's first consonant."""
    g = a * (1 - depth * (0.5 + 0.5 * np.cos(np.pi * turns)) ** 1.5)
    return a + (g - a) * np.clip((np.arange(len(a)) / RATE - 0.08) / 0.2, 0.3, 1)


def whisper(a, rng):
    """The same words breathed: noise under the voice's own spectrum."""
    win, hop = 720, 180
    w = np.hanning(win + 1)[:-1]
    p = np.pad(a, win)
    s = np.abs(np.fft.rfft(np.stack([p[i : i + win] for i in range(0, (len(p) - win) // hop * hop, hop)]) * w))
    k = np.hanning(9) / np.hanning(9).sum()
    env = np.apply_along_axis(lambda m: np.convolve(m, k, "same"), 1, s)
    out = np.zeros(len(s) * hop + win)
    for i, x in enumerate(np.fft.irfft(env * np.exp(2j * np.pi * rng.random(s.shape)), win)):
        out[i * hop : i * hop + win] += x * w
    return eq(out[win : win + len(a)] / 1.5, [(100, -20), (600, -3), (2000, 3), (5000, 3), (9000, -6)])


def breath(n, rng):
    """A rasp drawn in through a big throat."""
    a = eq(rng.standard_normal(n), [(100, -30), (350, 0), (700, -8), (1200, -2), (2200, -14), (5000, -34)])
    a *= np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * (1 + 0.6 * np.sin(2 * np.pi * 27 * np.arange(n) / RATE))
    return a / np.abs(a).max()


def hush(a, depth):
    """A voice held back: its folds close softly, so its upper partials fall, by `depth` (0..1)."""
    return eq(a, [(60, 0), (150, 2 * depth), (500, 0), (1200, -5 * depth), (3000, -9 * depth), (8000, -12 * depth)])
