"""The one who hides in the infiltration's picture (night.py): the player's own fighter, from the game's body staged in
scripts/art/pose/night.ts, by the scene's two lights: the moon on his back, the searchlight's far glow on his front. The
Terrans' marine first, as the user approved him (2026-12-28), then the Krigare's hunter and the Hyoko's ninja, hidden the
same way and as calm. None wears a banner's colour."""
import numpy as np

from .night_men import H, POSE, W
from .night_trace import unit
from .solid import SS, Lamp, crumple, down, shade, view

HERO = (152, 336)  # where his feet's middle stands
SIZE_ = 158.0  # his pixels a metre
J_FOREARM_L, J_HAND_L, J_FOREARM_R, J_HAND_R = 7, 8, 11, 12  # src/client/rig.ts JOINT
SIDE = -112  # seen from his right, a little behind


# The moon over his shoulder, its rim round him, and the searchlight's far glow; the sky above and the ground below.
LAMPS = [Lamp((-0.78, 0.62, 0.16), (0.95, 1.18, 1.75), 0.0, True), Lamp((-0.35, 0.6, -0.75), (0.9, 1.15, 1.8)),
         Lamp((0.9, 0.12, -0.12), (0.62, 0.47, 0.25), 0.0, True)]
SKY = ((0.2, 0.26, 0.46), (0.07, 0.085, 0.15))


def marine(breath):
    """Our marine: the moon on his back and helmet, the searchlight's far glow on his face, his gun and his knee."""
    g = view(POSE + ('breath' if breath else 'hero'), SIZE_, SIDE, eye=1.25, at=0.62)
    a = np.clip(g.colour, 0, 1).copy()
    r, gr, b = a[..., 0], a[..., 1], a[..., 2]
    cloth = (r > 2.4 * gr) & (r > 2.4 * b)
    skin = ~cloth & (r > 1.25 * b) & (r > 0.18) & (g.layer > -1.5)
    worn = ~cloth & (np.abs(r - b) < 0.12) & (r > 0.55) & (g.place[..., 1] < 1.1) & (g.place[..., 0] < 0.25)
    p = g.place
    grain = 1 + 0.1 * np.sin(p[..., 1] * 60 + 3 * np.sin(p[..., 0] * 25))
    a[cloth] = (r * grain)[cloth][:, None] * np.array([0.155, 0.235, 0.56])
    a[worn] = np.array([0.155, 0.235, 0.54]) * 1.2
    black = ~cloth & ~skin & ~worn
    a[black] = a[black] * np.array([0.8, 0.95, 1.3]) + np.array([0.045, 0.055, 0.085])
    # His gloves, a lighter leather than the gun they close on (its shell is of another layer), so each fist reads.
    yy, xx = (np.mgrid[0:r.shape[0], 0:r.shape[1]] + 0.5) / SS
    for wrist, elbow in ((J_HAND_R, J_FOREARM_R), (J_HAND_L, J_FOREARM_L)):
        fist = g.joints[wrist] + unit(g.joints[wrist] - g.joints[elbow]) * 9
        near = black & (g.layer > -1.1) & (np.hypot(xx - fist[0], yy - fist[1]) < 17)
        a[near] = a[near] * 2 + np.array([0.23, 0.26, 0.3])
    a[skin] = np.clip(a[skin] * np.array([1.0, 1.12, 1.3]) + 0.05, 0, 1)
    gloss = np.where(cloth, 0.34, np.where(skin, 0.05, 0.4)), np.where(cloth, 22, np.where(skin, 8, 34))
    soft = crumple(g, 0.16)
    n = np.where((black & (g.layer == -1))[..., None], soft, g.normal)
    c = shade(g, a, gloss, LAMPS, SKY, n)
    out, cover = down(c, g.on)
    return np.clip(out, 0, 1), cover > 0.5, g


TIP, REAR = np.array([279.5, 272.0]), np.array([191.5, 211.5])  # the staged rifle's muzzle and the top of its butt


def gun(c, on, lift):
    """The rifle's parts, drawn on the staged one, whose body is one plain shell: its barrel, its rail and sight, its vents."""
    y, x = np.mgrid[0:H, 0:W].astype(float)
    way = unit(TIP - REAR)
    at = TIP - (0, lift)
    s, t = (x - at[0]) * way[0] + (y - at[1]) * way[1], -(x - at[0]) * way[1] + (y - at[1]) * way[0]
    steel, bright, dark = np.array([0.1, 0.13, 0.2]), np.array([0.36, 0.45, 0.66]), np.array([0.02, 0.024, 0.04])
    m = np.zeros((H, W), bool)

    def bar(s0, s1, t0, t1, tone=steel):
        """A straight part along the barrel, its top edge lit, its lower one dark, a line round it."""
        nonlocal m
        k = (s >= s0) & (s < s1) & (t >= t0) & (t < t1)
        ring = (s >= s0 - 1) & (s < s1 + 1) & (t >= t0 - 1) & (t < t1 + 1) & ~k
        c[ring] = dark
        c[k] = tone
        c[k & (t < t0 + 1)] = bright
        c[k & (t >= t1 - 1)] = np.array(tone) * 0.5
        m |= k | ring
    # Its shell in cold steel: the searchlight's glow had turned it to wood.
    b = c.sum(-1)
    shell = (s > -100) & (s < -6) & (t > -13) & (t < 9) & (x > REAR[0] + 3) & on & (c[..., 2] < c[..., 0] * 1.9 + 0.03)
    c[shell] = np.clip(b[shell][:, None] / 3 * np.array([0.92, 1.12, 1.55]) * 1.25, 0, 1)
    top = shell & ~np.roll(shell, 1, 0) & ~np.roll(shell, (1, -1), (0, 1))
    c[top] = (0.34, 0.43, 0.64)
    for k in (-44, -39, -34, -29):  # the vents of its fore-end
        slot = shell & (np.abs(s - k + t * 0.6) < 1.1) & (t > -3.2) & (t < 1.2)
        c[slot] = dark
        c[np.roll(slot, 1, 1) & shell & ~slot] = steel * 2.2
    cell = shell & (np.abs(s + 56) < 3) & (np.abs(t + 1) < 1)
    c[cell] = (0.22, 0.62, 0.7)  # its charge, the one small light on him
    bar(-7, 9, -2.2, 1.6)  # the barrel
    bar(9, 14, -3.0, 2.4, steel * 1.25)  # its muzzle brake
    return m

LACQUER = 90  # pose/stage.ts SHEATH_LAYER


def lit(g, a, gloss, n=None):
    """The body `g` in its own colours `a` by the scene's lights, as marine() ends. Low on his far side the moon came
    through the gap under his arm, a white shard on his ribs: held to what is round it."""
    c = shade(g, a, gloss, LAMPS, SKY, n)
    p = g.place
    inner = g.on & (p[..., 0] > 0.02) & (p[..., 1] > 0.5) & (p[..., 1] < 0.78) & (p[..., 2] < 0.17)
    c[inner] = np.minimum(c[inner], c[inner] * 0.35 + 0.05)
    out, cover = down(c, g.on)
    return np.clip(out, 0, 1), cover > 0.5, g


def hunter(breath):
    """The Krigare's: the light hide under its net, the dark dreads with their rings, the steel of his mask and his plates."""
    g = view(POSE + ('hunter-breath' if breath else 'hunter'), SIZE_, SIDE, eye=1.25, at=0.62)
    a = np.clip(g.colour, 0, 1).copy()
    r, gr, b = a[..., 0], a[..., 1], a[..., 2]
    ring = (r > 0.5) & (r > 2.2 * b)
    hide = ~ring & (r > 1.18 * b) & (r > 0.09)
    steel = ~ring & ~hide & (r > 0.38)
    dark = ~ring & ~hide & ~steel
    # The hide light, as the user wants him, and warm, so that the cold steel stands off it.
    a[hide] = np.clip(a[hide] * np.array([1.5, 1.48, 1.48]) + np.array([0.025, 0.03, 0.04]), 0, 1)
    a[steel] = a[steel] * np.array([0.72, 0.77, 0.87])
    a[ring] = a[ring] * np.array([0.95, 1.05, 1.1])
    a[dark] = a[dark] * np.array([0.75, 0.85, 1.05]) + 0.012
    return lit(g, a, (np.where(hide, 0.08, np.where(dark, 0.2, 0.45)), np.where(hide, 10, 30)))


def ninja(breath):
    """The Hyoko's: slate cloth, the hood and the mask with the eyes alone seen, two straight blades in their sheaths."""
    g = view(POSE + ('ninja-breath' if breath else 'ninja'), SIZE_, SIDE, eye=1.25, at=0.62)
    a = np.clip(g.colour, 0, 1).copy()
    r, gr, b = a[..., 0], a[..., 1], a[..., 2]
    sheath = g.layer >= LACQUER
    # The skin's own, not the straps' leather: only round the eyes is it seen.
    skin = ~sheath & (r > 1.25 * b) & (r > 0.4) & (gr > 0.4 * r) & (g.place[..., 1] > 0.95)
    red = ~sheath & ~skin & (r > 2 * gr) & (r > 1.9 * b)
    leather = ~sheath & ~skin & ~red & (r > 1.3 * b)
    cloth = ~sheath & ~skin & ~red & ~leather
    # Slate, lighter than the night behind him; his red marks would be the rival's here: slate too.
    a[red] = (0.2, 0.26, 0.36)
    a[cloth] = (a[cloth] @ np.array([0.3, 0.5, 0.2]))[:, None] * np.array([1.06, 1.17, 1.38]) + np.array([0.04, 0.05, 0.064])
    a[leather] = a[leather] * 1.5 + 0.02
    a[skin] = np.clip(a[skin] * np.array([1.0, 1.12, 1.3]) + 0.05, 0, 1)
    # His near glove, so that the fist reads against the rock.
    yy, xx = (np.mgrid[0:r.shape[0], 0:r.shape[1]] + 0.5) / SS
    fist = g.joints[J_HAND_R] + unit(g.joints[J_HAND_R] - g.joints[J_FOREARM_R]) * 9
    near = (cloth | leather) & (np.hypot(xx - fist[0], yy - fist[1]) < 15)
    a[near] = a[near] * 1.6 + np.array([0.14, 0.16, 0.2])
    a[g.layer == LACQUER] = (0.05, 0.055, 0.08)
    a[g.layer == LACQUER + 1] = (0.62, 0.55, 0.38)
    # The grip's cord, wound crosswise.
    wound = g.layer == LACQUER + 2
    p = g.place
    a[wound] = np.where((np.sin(p[..., 1] * 210) * np.sin(p[..., 0] * 210) > 0)[wound][:, None], (0.34, 0.38, 0.46), (0.1, 0.11, 0.15))
    soft = np.where(cloth[..., None], crumple(g, 0.14), g.normal)
    return lit(g, a, (np.where(sheath, 0.75, np.where(cloth, 0.16, 0.1)), np.where(sheath, 40, 18)), soft)


FIGHTERS = {'terran': marine, 'krigare': hunter, 'hyoko': ninja}
