"""The outline of the briefings rendered in light at 960 x 360 (uprising_hd.py's). The rest of the battlefield kit
went with the drawn assault and frontier (2026-12-24): the user's own pictures replace them."""
from .realism import selout as wrapped


def selout(c, m, dark=0.3):
    """realism.selout without its wrap: a shape touching one edge of the canvas outlined the
    opposite edge too (np.roll), a dark line along the top of the picture. The canvas's border rows
    and columns keep their colours."""
    rows, cols = c[[0, -1]].copy(), c[:, [0, -1]].copy()
    ring = wrapped(c, m, dark)
    c[[0, -1]] = rows
    c[:, [0, -1]] = cols
    ring[[0, -1]] = False
    ring[:, [0, -1]] = False
    return ring
