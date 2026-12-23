"""The Dictator over the opening screen: dictator_hd.py's design at nearly five times its size, sunk
into the haze."""
import numpy as np

from conquest.lost_hd import ramp
from conquest.realism import blur, edge, hexf

from . import bust as king
from .grid import COLS, CX, ROWS, U, at
from .place import HAZE

# His flat tones: the flesh in the fire's red, then his white hair in its shade.
TONES = ('#1a0a18', '#2a0f21', '#3f1527', '#5a1f2d', '#722934', '#8c3437', '#a6433c', '#c45042', '#de6a4c', '#5c3a48', '#8a5a62', '#b88486', '#e2b8ac')


def collar(b, X, Y):
    """His collar, a thick stiff cloth standing from the shoulders and flaring behind his head (the
    user's second pass approved, 2026-12-21, but for this: it read as two flat wings). Its inside
    faces us, pleated, lit red from below; its border rolls outward, its outer face in the dark; the
    fold between them and the cut along the top catch the light. (X, Y): his units, the shoulders at
    27. Returns its mask."""
    out = np.zeros(X.shape, bool)
    for s in (-1, 1):
        t = np.clip((30 - Y) / 26, 0, 1)
        inner, outer = 5 + 14 * t ** 2.8, 21 + 3 * t + 10 * t ** 2.2 + 0.5 * np.clip(4 - Y, 0, 4)
        p = (s * X - inner) / (outer - inner)  # 0 at the neck, 1 at the outer edge
        q = np.clip(p, 0, 1)
        brim = 5.5 - 5.5 * q ** 1.3 + 2.2 * np.sin(np.pi * q)  # the top, dipping, up to the point
        plates = (np.hypot((X - s * 23) / 15, (Y - 32 - s * (X - s * 23) * 0.25) / 6.5) < 1) & (Y >= 25) | (np.abs(X) < 13) & (Y >= 27)
        m = (p > 0) & (p < 1) & (Y > brim) & (Y < 30) & ~plates
        roll = 0.80 - 0.10 * t  # where it folds over
        pleat = np.sin(q / roll * np.pi * 4.5 + 0.8 * t)
        light = 0.62 - 0.34 * t + 0.17 * pleat * (0.4 + 0.6 * t)
        light *= np.clip(0.30 + q * 2.6, 0, 1)  # his head's and neck's shade
        light *= np.clip((30 - Y) / 5, 0.35, 1)  # the crease at its root, on the shoulders
        light -= 0.16 * np.exp(-((q - roll) / 0.05) ** 2) * (q < roll)
        inside = ramp(np.clip(light, 0, 1), ('#16081a', '#4e1628', '#9c3432', '#e06a44'))
        back = ramp(np.clip(0.42 - 0.35 * (q - roll) / (1 - roll) - 0.15 * t, 0, 1), ('#2a0f21', '#4a1828', '#7c2a36'))
        b[m] = np.where((q < roll)[..., None], inside, back)[m]
        fold = m & (np.abs((q - roll) * (outer - inner)) < 0.2)
        b[fold] = ramp(np.clip(0.9 - 0.4 * t, 0, 1), ('#6a2030', '#c04c38', '#ff9a66'))[fold]
        lip = m & (Y - brim < 0.9)  # the cloth's thickness along the top
        b[lip] = ramp(np.clip(0.75 - 0.5 * (Y - brim) / 0.9 - 0.1 * (q > roll), 0, 1), ('#4e1628', '#a83c34', '#e87850'))[lip]
        # One line round its free end, dimmer up in the night: it ended in detached strokes.
        rim = m & (edge(m, 0, -1) | edge(m, s, 0)) & (q > 0.3)
        b[rim] = ramp(np.clip(1.1 - t, 0, 1), ('#8c3437', '#c04c38'))[rim]
        out |= m
        under = plates & (np.abs(s * X - 20) < 9) & (Y < 28)  # its shade on the plate it stands on
        b[under] *= 0.7
    return out


def dictator(c):
    """His head and shoulders sunk into the haze, lit red from below by the burning horizon: the
    crown lost in the night, the eyes two sparks in black sockets (second pass, 2026-12-21: he read
    as a floating bald head). Nothing of him above y 82, the logo's foot."""
    y, x = at()
    S, hy = 4.9, 162  # his head's scale and centre
    B, sy = 5.9, 296  # his body's, wider than life, and his shoulders' line
    fire = np.array([1.0, 0.42, 0.22])
    L = dict(king.HALO, to=(-0.25, 0.75, 0.6), rim=np.array([1.0, 0.45, 0.28]), fill=np.array([1.0, 0.5, 0.42]), rim_k=0.55)
    b = c.copy()
    X, Y = (x - CX) / B, (y - sy) / B + 27  # his own units: the shoulders at 27
    body = king.robe(b, X, Y, 0, 27, 90, L) | king.armour(b, X, Y, 0, 27, 90, L)
    # The collar's and the plates' ivory and gold, in his own shadow but where the fire reaches.
    lum = (b @ np.array([0.3, 0.59, 0.11]))[..., None]
    up = np.clip((y - 130) / 200, 0, 1)[..., None]
    b = np.where(body[..., None], (hexf('#1a0a1c') + lum * fire * (0.35 + 0.75 * up)), b)
    body &= Y >= 25 + 0.045 * np.clip(np.abs(X) - 14, 0, 99) ** 2  # sloping shoulders, no square corner;
    # dictator_hd.py's own collar goes: flat at this size
    body |= collar(b, X, Y)
    rx, ry = 11.4 * S, 12.9 * S
    hd = king.Head(x / U, y / U, CX / U, hy / U, rx / U, ry / U)
    HX, HY, F = hd.X, hd.Y, hd.F
    neck = (np.abs(HX) < 0.7) & (HY > 0.5) & (HY < 2.4)
    b[neck] = hexf('#1c0a16')
    shape = (np.hypot(HX, (HY + 0.15) / 1.12) < 1) | ((np.abs(HX) < 0.82 - np.clip(HY - 0.35, 0, 9) * 0.55) & (HY > -0.2) & (HY < 1.0))
    ears = np.zeros((ROWS, COLS), bool)
    for s in (-1, 1):
        ears |= (np.hypot((HX - s * 0.99) / 0.13, (HY - 0.08) / 0.25) < 1) & ~shape
    h = king.dome(HX, HY) + king.face(F, HY) * 1.25
    for fy in (-0.62, -0.49, -0.37):  # the forehead's lines
        h -= 0.022 * np.exp(-((HY - fy - 0.07 * np.cos(F * 4 + fy * 3)) / 0.028) ** 2) * np.clip(1.5 - np.abs(F) / 0.36, 0, 1)
    fill, _ = king.lit(h, L, 9.0 * S / U)
    side, _ = king.lit(h, dict(L, to=(-0.8, 0.1, 0.45)), 9.0 * S / U)
    ao = np.clip(1 + (h - blur(h, 6)) * 2.2, 0.45, 1.15)
    high = np.clip((HY + 1.45) / 1.35, 0.2, 1)  # the light dies towards the crown
    t = (0.10 + 0.60 * fill ** 1.4 + 0.30 * side ** 2) * ao * high
    socket = sum(np.exp(-((F - s * 0.35) / 0.21) ** 2 - ((HY - 0.0) / 0.15) ** 2) for s in (-1, 1))
    t *= 1 - 0.92 * np.clip(socket, 0, 1)
    flesh = ('#140816', '#4a1626', '#a83a34', '#f08458')
    b[shape] = ramp(np.clip(t, 0, 1), flesh)[shape]
    b[ears] = ramp(np.clip(0.16 + 0.3 * (HY - 0.0), 0, 1), flesh)[ears]
    silver = ('#2a1826', '#6a4450', '#b08088', '#f4ccc0')
    for s in (-1, 1):
        u = (s * F - 0.36) / 0.18
        r = np.hypot((F - s * 0.33) * rx, (HY - 0.045) * ry)
        b += hexf('#ff7a30') * (0.45 * np.exp(-(r / 5) ** 2))[..., None]
        b[r < 2] = hexf(king.PINPRICK)
        # The brow: white hair, low over the inner corner (he frowns), lit from under.
        by = -0.15 - 0.07 * u + 0.04 * u ** 2
        brow = (np.abs(HY - by) < 0.058 * (1.15 - 0.5 * np.abs(u))) & (np.abs(u) < 1.35)
        b[brow] = ramp(np.clip(0.52 + 0.14 * np.sin(F * 46 + s * HY * 60) * np.sin(F * 23) + 5 * (HY - by), 0, 1), silver)[brow]
        b[np.hypot((F - s * 0.10) / 0.045, (HY - 0.415) / 0.025) < 1] = hexf(flesh[0])
    beard = king.beard(b, x / U, y / U, hd, L, length=3.1)
    # The beard in its own steps of silver, dark in the middle behind the marine's head.
    lum = b @ np.array([0.3, 0.59, 0.11])
    shade = 1.0 - 0.5 * np.exp(-((x - CX - 14) / 30) ** 2) * np.clip((y - 196) / 14, 0, 1)
    lum = lum * 0.75 + 0.25 * blur(lum, 2)
    b[beard] = ramp(np.clip(0.08 + 0.9 * lum * shade, 0, 1), silver)[beard]
    lip = shape & ~beard & (HY > 0.5)
    b[lip] = b[lip] * 0.55
    fig = body | neck | shape | ears | beard
    out = edge(fig, 1, 0) | edge(fig, -1, 0) | edge(fig, 0, -1)  # the dusk behind rims him, the crown least
    a = (0.7 * np.clip((y - 84) / 90, 0.12, 1) * (y < 360))[..., None]
    b = np.where(out[..., None], b * (1 - a) + L['rim'] * a, b)
    # The air between: his contrast falls, and his chest melts into the glow.
    sunk = np.clip(0.20 + 0.66 * np.clip((y - 250) / 170, 0, 1) ** 1.2, 0, 0.92)[..., None]
    low = np.clip((y - 90) / 200, 0, 1)[..., None]
    veil = c * 0.6 + (hexf('#3a1230') * (1 - low) + HAZE * low) * 0.4
    # Past his chest nothing is left of him but the glow: his robe's straight edges showed between the
    # heroes' legs (the user's fifth pass, 2026-12-23).
    gone = np.clip((y - 290) / 70, 0, 1)[..., None]
    c[fig] = ((b * (1 - sunk) + veil * sunk) * (1 - gone) + c * gone)[fig]
    # The dusk behind the heroes' legs keeps the red it had through him.
    dim = 0.42 * np.exp(-((x - CX) / 260) ** 2) * np.clip((y - 280) / 90, 0, 1) * (y < 440)
    c[:] = c * (1 - dim[..., None]) + HAZE * dim[..., None]
    fig &= y < 358
    return fig
