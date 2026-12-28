"""The Dictator's gaze in game_scene.py. Enlarged from the throne of the Krigare intro his eyes were two white
arcs under a scowl; here he is large and must look serene and kind (the brief of 2026-12-28), so his eyes, his
silver brows and his mouth are drawn again, pixel by pixel, on the user's own face: heavy lids at rest, pale
irises fixed on us, a trace of a smile. What is wrong with him: nothing in the eyes smiles, and each pupil
holds a pinprick of the teleporter's gold."""
from .realism import hexf

INK = {'s': '#c08a54', 'h': '#e6b47c', 'H': '#f6d2a0', 'd': '#8a5a34', 'D': '#5e3820', 'k': '#24120e', 'w': '#dcd6ce', 'W': '#a89c94',
       'i': '#8ab4cc', 'I': '#3a5a74', 'p': '#0c0a14', 'g': '#ffd27a', 'b': '#eef0f6', 'B': '#a4a4b8', 'n': '#6a6478'}
# His right eye (at our left), its outer corner first; the other is its mirror. The brow's outer end hangs.
EYE = ("....bBbbbbbB.......",
       "..bbbbBbbbbbbBbb...",
       ".bBbBBBbbBbbbbbbB..",
       "bBnddsssBBBbBbbBB..",
       "BdshhHHHhhsdnBBnd..",
       ".shHHhhhhhhhssddD..",
       ".hhsdddddddddssdD..",
       "hsdkkkkkkkkkkkddDs.",
       "sdkWwIigpiIwwWkdDs.",
       "hdDwwIippiIwwwWdds.",
       "sshdWwIiiIwwwdsdds.",
       "hhsddDddddDddsssd..",
       ".hhshhhHHhhsssdd...",
       "..shHHHHhhhssdd....",
       "..ddshhhhssddd.....",
       "....dddddddd.......")
MOUTH = ("....sshhss....",
         "D..sddssdds..D",
         "dDDddddddddDDd",
         "sdDkkDDDDkkDds",
         ".ssddkkkkddss.",
         "..sshhhhhhss..",
         "...sshhhhss...",
         ".....dddd.....")


def stamp(c, rows, x, y, mirror=False):
    for v, row in enumerate(rows):
        for u, key in enumerate(row):
            if key != '.':
                c[y + v, x - u if mirror else x + u] = hexf(INK[key])


def gaze(c, cx, top):
    """His eyes and his mouth on the canvas, his head's middle at `cx`, its crown at `top`."""
    stamp(c, EYE, cx - 22, top + 37)
    stamp(c, EYE, cx + 21, top + 37, True)
    stamp(c, MOUTH, cx - 7, top + 78)
