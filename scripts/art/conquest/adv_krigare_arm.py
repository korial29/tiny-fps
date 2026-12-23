"""The Krigare advisor's two arms and his fists, modelled instead of traced (the user, 2026-12-23:
"his arms are not well drawn, the right one is too thin and the left one too thick, the hands are
badly drawn too", the sides being the picture's). The capture (hunter_wartable) was the cause: its
raised elbow points at the lens, so the upper arm swells to a slab and the wrist pinches to a
stump; its other arm is mostly hidden, and the game's hunter has mittens for hands. Both arms are
built here from the same measures, in the table's space (adv_krigare_solid.py), and painted over
the trace.

- The canon, on his mask (130 px high with its crest; the head in it about 112, 90 wide): upper
  arm 55 px thick, bracers 54 to 44, wrists 39, fists 52 across the knuckles. The
  upper arms come forward to the table, so they are seen shortened.
- The claw arm (our left): the elbow planted on the table's far edge, the forearm upright, the
  fist closed with its palm to us, turned a little to his head: the four fingers folded, the thumb
  across them on his head's side, as a right hand's is; the blades leave from behind the knuckles.
- The other arm: the elbow out on the table, the forearm lying across it to the map, the bare
  fist palm down on its folded fingers, pointing to our left and a little to us: we see its back,
  its knuckles and the fingers' first segments going down to the map; the thumb is on the index's
  side, at the far end.
- Light: both torches from the flanks and above, the room's dim front fill of the traced body."""
import math
import random

import numpy as np

from .adv_krigare_solid import (DEPTH, EDGE_Y, EYE, GLOVE, HIDE, PLATE, RISE, S, SKIN, STEEL, Bracer, Fist, Frame, bone,
                                clear, drawn, march, normal, shrink, unit)
from .advisor_hd import H, W, noise
from .adv_hyoko_hand import melt
from .brief_kit import THEIRS
from .dictator_hd import ramp
from .krigare_hd import blades
from .realism import blur, edge, grid, hexf, selout

FIRE = np.array([1.0, 0.62, 0.28])
RAMPS = {
    # The hide's and the skin's steps are the picture's own colours (adv_krigare.LOOK): no reddish specks.
    HIDE: ('#120b0d', '#2b1d19', '#452f1f', '#674931', '#7c5434', '#9b704a', '#b8a888'),
    PLATE: ('#2a040f',) + tuple(THEIRS),
    SKIN: ('#130c0c', '#33221a', '#452f1f', '#674931', '#7c5434', '#9b704a', '#b8a888'),
    GLOVE: ('#2a040f',) + tuple(THEIRS),
    STEEL: ('#16161e', '#4a4c58', '#7c7e8c', '#c8cad6', '#e4e6f0'),
}
TORCHES = (np.array([100.0, 60.0, 250.0]), np.array([860.0, 60.0, 250.0]))
HAND = 1.12  # a fist's pixels a unit: 52 across its knuckles


class Arm:
    """One arm: the shoulder, the elbow, the wrist, the hand's way and its back."""

    def __init__(self, shoulder, elbow, wrist, point, back, right, gloved, box):
        self.sh, self.el, self.wr = (np.array(p, float) for p in (shoulder, elbow, wrist))
        self.box = box
        self.gloved = gloved
        along = self.wr - self.el
        self.n = np.linalg.norm(along)
        self.fore = Frame(self.el, along, back)
        self.up = Frame(self.sh, self.el - self.sh, (0, 0.5, 1))
        self.len = np.linalg.norm(self.el - self.sh)
        hf = Frame(self.wr, point, back)
        # q must run to the index: on a right hand s x d points to it, on a left one away from it.
        self.fist = Fist(hf if right else hf.flip(), HAND)
        self.bracer = Bracer(self.fore, 27, self.n - 3, 25.0, 19.5)

    def flesh(self, P):
        """The netted hide: the upper arm with its biceps and triceps, the elbow, the forearm's
        root under the bracer."""
        L, u = self.len, self.up
        d = bone(P, self.sh, u.at(L * 0.55, 0, 0), 28, 26)
        d = melt(d, bone(P, u.at(L * 0.55, 0, 0), self.el, 25, 22), 8)
        d = melt(d, bone(P, u.at(L * 0.34, 0, 6), u.at(L * 0.66, 0, 5), 24, 22), 10)
        d = melt(d, bone(P, self.el, self.el - self.fore.s * 5, 20, 16), 8)  # the elbow's point
        return melt(d, bone(P, self.el, self.fore.at(self.n * 0.5, 0, 0), 22.5, 21), 9)

    def palm(self, P):
        """The hand's body, one skin with the wrist that comes out of the bracer."""
        f = self.fist
        wrist = melt(bone(P, self.fore.at(self.n - 16, 0, 0), f.pt((14, 5, -2)), 14, 11),
                     bone(P, self.fore.at(self.n - 16, 0, 0), f.pt((14, -5, -2)), 14, 11), 6)
        return melt(f.palm(P), wrist, 9)

    def parts(self):
        f = self.fist
        hand = GLOVE if self.gloved else SKIN
        out = [('arm', HIDE, self.flesh), ('bracer', PLATE, self.bracer),
               ('palm', hand, self.palm)]
        out += [('finger%d' % i, hand, lambda P, i=i: f.finger(P, i)) for i in range(4)]
        out.append(('thumb', hand, f.thumb))
        if self.gloved:
            out += [('cap%d' % i, STEEL, lambda P, i=i: f.cap(P, i)) for i in range(4)]
        return out


# The claw arm, his right; then the arm on the table, his left.
CLAW = Arm((385, -72, 40), (311, 26, 26), (321, 22, 156), (0.03, -0.02, 1), (-0.10, -1, 0.0), True, True, (270, 70, 430, 330))
REST = Arm((577, -72, 40), (652, 26, 25), (541, 76, 31), (-0.9, 0.42, -0.08), (0.0, 0.25, 1), False, False, (450, 190, 700, 335))


def nearest(parts, P):
    ds = np.stack([fn(P) for _, _, fn in parts])
    return ds.min(0), ds.argmin(0), ds


def net(arm, Q):
    """The hide's net on the upper arm and the elbow: diamonds of dark cord, a knot where they cross.
    Laid along the arm as drawn and wrapped round its sides and the elbow's end, so the cords never
    gather to a star on the elbow."""
    a, b, p = (np.stack(drawn(np.moveaxis(np.asarray(v), -1, 0)), -1) for v in (arm.sh, arm.el, Q))
    way = b - a
    end = np.linalg.norm(way)
    way /= end
    s = (p - a) @ way
    s = np.minimum(s, end) + 24 * np.arcsin(np.clip((s - end) / 25, 0, 1))
    c = 27 * np.arcsin(np.clip((p - a) @ np.array([-way[1], way[0]]) / 30, -1, 1))
    p, w = 17.0, 0.8
    u, v = (s + c * 0.8) % p, (s - c * 0.8 + 5) % p
    u, v = np.minimum(u, p - u), np.minimum(v, p - v)
    return (np.minimum(u, v) < w) | (np.hypot(u, v) < 2.0), np.minimum(u, v) < w + 1.3


def shade(arm):
    """The arm seen from the table's view: its colours, its coverage and what it is made of."""
    x0, y0, x1, y1 = arm.box
    gy, gx = grid((y1 - y0) * S, (x1 - x0) * S)
    x, y = x0 + (gx + 0.5) / S - 0.5, y0 + (gy + 0.5) / S - 0.5
    P = np.stack([x, DEPTH * (y - EDGE_Y), -RISE * (y - EDGE_Y)], -1).reshape(-1, 3) + EYE * 190
    parts = arm.parts()

    def scene(p):
        return nearest(parts, p)[0]

    t, hit = march(P, -EYE, 420, scene)
    hit &= (P - EYE * t[:, None])[:, 2] > -1
    Q = (P - EYE * t[:, None])[hit]
    _, which, ds = nearest(parts, Q)
    mats = np.array([m for _, m, _ in parts])[which]
    n = normal(Q, scene)
    ao = np.zeros(len(Q))
    for r, k in ((2, 0.4), (5, 0.35), (11, 0.25)):
        ao += k * np.clip(1 - np.minimum(scene(Q + n * r), Q[:, 2] + n[:, 2] * r) / r, 0, 1)
    s = 0.10 + 0.27 * np.clip(n @ unit((0, 0.75, 0.65)), 0, 1)  # the room's dim front fill
    fire = np.zeros(len(Q))
    for T in TORCHES:
        L = T - Q
        dist = np.linalg.norm(L, axis=-1)
        L = L / dist[:, None]
        k = (np.clip((n * L).sum(-1) + 0.12, 0, 1) / 1.12) * clear(Q + n * 1.2, L, 90, scene) * np.exp(-(dist - 230) / 420)
        s += 0.42 * k
        fire += k * np.clip(1 - n @ EYE, 0, 1) ** 1.5
    s -= 0.24 * ao
    col = np.zeros((len(Q), 3))
    # Skin and hide: creases and grain.
    grain = noise(H, W, 71, 2)[np.clip(np.round(drawn(Q.T)[1]).astype(int), 0, H - 1), np.clip(np.round(Q[:, 0]).astype(int), 0, W - 1)]
    s += 0.035 * grain * np.isin(mats, (HIDE, SKIN))
    s[mats == HIDE] = np.minimum(s[mats == HIDE] + 0.05, 0.78)
    # The fingers apart: a dark line where two parts meet.
    two = np.sort(ds, axis=0)
    hand = np.isin(mats, (SKIN, GLOVE))
    s -= 0.22 * np.clip(1 - (two[1] - two[0]) / 1.5, 0, 1) * hand
    if not arm.gloved:  # the bare hand's back: a tendon to each knuckle, the knuckles catching the light
        hs, hq, hd = (v / HAND for v in arm.fist.f.of(Q))
        back = np.clip((hd + 4) / 5, 0, 1) * (mats == SKIN)
        for (ks, kq, _), *_ in arm.fist.FINGERS:
            way = kq * (0.45 + 0.55 * np.clip(hs / ks, 0, 1))
            along = np.clip((hs - 8) / 14, 0, 1) * np.clip((ks + 3 - hs) / 6, 0, 1)
            s += back * along * (0.06 * np.exp(-((hq - way) / 1.8) ** 2) - 0.10 * np.exp(-((hq - way + 5) / 2.2) ** 2))
            s += back * 0.11 * np.exp(-(((hs - ks) / 4) ** 2 + ((hq - kq) / 4) ** 2))
    if arm.gloved:  # the gauntlet's finger plates: one lapped at the bend, one at the last joint
        hs, _, hd = (v / HAND for v in arm.fist.f.of(Q))
        for i, (_, mid, last, _, _) in enumerate(arm.fist.FINGERS):
            on = (which == 3 + i) & (hd < -13)
            for at in (mid[0] - 0.5, last[0] - 0.5):
                s[on & (np.abs(hs - at) < 0.55)] -= 0.22
                s[on & (np.abs(hs - at + 1.3) < 0.7)] += 0.14
    u, lap, ang = arm.bracer.local(Q)
    br = mats == PLATE
    s[br] = np.clip(s[br] * 0.78, 0.05, 0.62)  # matte, as the pauldrons
    lapw = (arm.bracer.end - arm.bracer.start) / arm.bracer.laps
    trim = br & (lap > 1 - 2.0 / lapw)
    under = br & (lap < 2.2 / lapw) & (u > 0.05)
    s[under] -= 0.2
    s[br & (lap < 1 - 2.0 / lapw) & (lap > 1 - 3.4 / lapw)] += 0.12
    for m, cols in RAMPS.items():
        k = mats == m
        gain = {STEEL: 1.05, SKIN: 1.36, GLOVE: 0.8}.get(m, 1.0)
        col[k] = ramp(s[k] * gain, cols)
    col[trim] = ramp(s[trim] * 1.25, RAMPS[STEEL])
    rivet = br & (np.abs(lap - 0.72) * lapw < 1.3) & (np.abs((ang + 0.45) % 1.3 - 0.65) * 22 < 1.3)
    col[rivet] = ramp(s[rivet] * 1.5 + 0.1, RAMPS[STEEL])
    cord, by = net(arm, Q)
    k = (mats == HIDE) & by
    col[k] *= 0.82
    k = (mats == HIDE) & cord
    col[k] = col[k] * 0.25 + hexf('#0a0606') * 0.5
    col += (0.5 * fire)[:, None] * FIRE * np.where(np.isin(mats, (PLATE, GLOVE, STEEL)), 0.1, 0.5)[:, None]
    img = np.zeros((len(P), 3))
    img[hit] = col
    shape = x.shape
    a = shrink(hit.reshape(shape).astype(float))
    img = shrink(img.reshape(shape + (3,))) / np.maximum(a, 1e-3)
    lacquer = np.zeros(len(P))
    lacquer[hit] = br & ~trim
    return img, a[..., 0], shrink(lacquer.reshape(shape))[..., 0] > 0.9, scene


def worn(col, m, seed):
    """The bracers' plates as the pauldrons' (adv_krigare.plate): the edges towards the torches lit,
    a few scratches."""
    lit = edge(m, -1, 0) | edge(m, 1, 0) | edge(m, 0, -1)
    col[lit] = col[lit] * 0.6 + hexf(THEIRS[2]) * 0.4
    rnd = random.Random(seed)
    ys, xs = np.nonzero(m)
    for _ in range(13):
        k = rnd.randrange(len(ys))
        ang = rnd.choice((-1, 1)) * rnd.uniform(0.4, 1.1)
        for j in range(rnd.randint(4, 8)):
            qx, qy = round(xs[k] + math.cos(ang) * j), round(ys[k] + math.sin(ang) * j)
            if m[qy, qx]:
                col[qy, qx] = col[qy, qx] * 0.45 + hexf(THEIRS[2]) * 0.55
                if m[qy + 1, qx]:
                    col[qy + 1, qx] *= 0.6


def on_table(c, arm, scene, bare):
    """The arm's shadow on the table and the map: dark where it touches, soft round it."""
    x0, y0, x1, y1 = arm.box
    y, x = np.mgrid[int(EDGE_Y):328, x0 - 20:x1 + 20].astype(float)
    G = np.stack([x, (y - EDGE_Y) / DEPTH, 0 * x], -1).reshape(-1, 3)
    gap = scene(G)
    k = 0.55 * np.clip(1 - gap / 7, 0, 1) ** 1.5
    near = np.clip(1 - gap / 34, 0, 1)  # further off the shadow is lost in the room's dark
    for T in TORCHES:
        L = T - G
        L /= np.linalg.norm(L, axis=-1, keepdims=True)
        k += 0.3 * (1 - clear(G, L, 120, scene, 4.0)) * near
    k = np.clip(k, 0, 0.82).reshape(x.shape)
    win = (slice(int(EDGE_Y), 328), slice(x0 - 20, x1 + 20))
    c[win] *= 1 - (k * bare[win])[..., None]


def bare_body(c, body, locks, back):
    """The capture's arms taken out, the room and the table behind them again; its torso kept, its
    flanks drawn in to a chest's, and his belly painted again where its open hand lay. Returns the
    body's mask and the locks'."""
    y, x = grid(H, W)
    flank = 74 - 12 * np.clip((y - 215) / 65, 0, 1)
    old = body & (y > 180) & (np.abs(x - 482) > flank) & (~locks | (y > 226))
    old |= body & ((y >= EDGE_Y - 1) | (x < 398))  # and all of the raised one
    c[old] = back[old]
    body = body & ~old
    plate = (y <= 270) & (np.abs(x - 482) < 27 - 10 * (y - 210) / 60)  # his breastplate stays
    k = np.clip((y - 246) / 18, 0, 1) * (body & ~plate)
    s = 0.27 - 0.12 * np.clip(y - 262, 0, 22) / 22 - 0.12 * (np.abs(x - 482) / 72) ** 2 + 0.03 * noise(H, W, 72, 2)
    belly = ramp(s, RAMPS[HIDE])
    p = 17
    belly[(((x + y * 0.9) % p) < 1) | (((x - y * 0.9) % p) < 1)] *= 0.35
    c[:] = c * (1 - k[..., None]) + belly * k[..., None]
    return body, locks & body


def arms(c, body, pads, locks):
    """Both arms painted over the body and the table, under the pauldrons (`pads`) and the locks,
    then the claw's blades. Returns the body's new mask and the arms' and blades'."""
    limbs = np.zeros((H, W), bool)
    for arm in (REST, CLAW):
        img, a, lacquer, scene = shade(arm)
        x0, y0, x1, y1 = arm.box
        win = (slice(y0, y1), slice(x0, x1))
        full = np.zeros((H, W))
        full[win] = a
        # The locks hang behind the forearms, in front of the shoulders only.
        m = (full > 0.5) & ~pads & ~(locks & (np.arange(H)[:, None] < 256))
        on_table(c, arm, scene, ~body & ~m)
        if arm is CLAW:  # from behind the knuckles, between the fingers, the fist in front of their roots
            f = arm.fist
            r = [drawn(f.pt((44, q, 5))) for q in (11, 0, -10.5)]
            limbs |= blades(c, (round(r[1][0]), r[1][1]), (0.0, -1.0), length=r[1][1] - 4, gap=11)
        # The pauldrons' shade on the arm coming out from under them.
        near = np.zeros((H, W))
        for k in range(1, 12):
            near = np.maximum(near, np.roll(pads, k, 0) * (1 - k / 12))
        col = np.zeros((H, W, 3))
        col[win] = img
        plates = np.zeros((H, W), bool)
        plates[win] = lacquer
        worn(col, plates & m, 61 + arm.gloved)
        col *= (1 - 0.6 * near)[..., None]
        # The arm's own shade on the chest beside it.
        sh = blur(m.astype(float), 4) * (body & ~m & ~pads)
        c *= (1 - 0.5 * np.clip(sh, 0, 1))[..., None]
        c[m] = col[m]
        selout(c, m, 0.3)
        body = body | m
        limbs |= m
    return body, limbs
