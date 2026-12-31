"""Kokoro driven from inside: its own model says a line at the pitch, the energy and the lengths it is given, so a voice can be
taken where no style of its takes it (a shout: scripts/leaders.py) and keep its throat's size. The model predicts each phoneme's
length, then a pitch and an energy each 12.5 ms, and its decoder voices them; three tensors between them are cut in the ONNX graph, in
memory (the file is left alone), and made inputs."""
import os

import numpy as np
import onnxruntime

# The tensor, its type (ONNX: 7 int64, 1 float32) and its rank: each phoneme's length in FRAME, the pitch in Hz, the energy.
CUT = {
    "/encoder/Gather_output_0": (7, 1),
    "/encoder/Squeeze_output_0": (1, 2),
    "/encoder/Squeeze_1_output_0": (1, 2),
}
LENGTHS, PITCH, ENERGY = CUT
OWN = "own:"
# Samples a unit of length lasts, at 24 kHz; the pitch and the energy have two values in each.
FRAME = 600


def varint(b, i):
    r = s = 0
    while True:
        c = b[i]
        i, r, s = i + 1, r | (c & 127) << s, s + 7
        if c < 128:
            return r, i


def number(n):
    out = b""
    while n > 127:
        out, n = out + bytes([n & 127 | 128]), n >> 7
    return out + bytes([n])


def field(k, data):
    return number(k << 3 | 2) + number(len(data)) + data


def fields(b, i, end):
    """The fields of a protobuf message: number, start, start of its data, end."""
    while i < end:
        k, j = varint(b, i)
        kind = k & 7
        if kind == 2:
            n, j = varint(b, j)
            e = j + n
        else:
            e = varint(b, j)[1] if kind == 0 else j + (4 if kind == 5 else 8)
        yield k >> 3, i, j, e
        i = e


def value(name, kind, rank):
    """A ValueInfoProto: a tensor's name, type and shape (each dimension named)."""
    dims = b"".join(field(1, field(2, f"{name}{i}".encode())) for i in range(rank))
    return field(1, name.encode()) + field(2, field(1, b"\x08" + number(kind) + field(2, dims)))


def opened(path):
    """The model with the three tensors as inputs, and what it would have put in them as outputs."""
    with open(path, "rb") as f:
        b = f.read()
    out, cut = [], 0
    for k, start, data, end in fields(b, 0, len(b)):
        if k != 7:
            out.append(b[start:end])
            continue
        graph = []
        for k2, s2, d2, e2 in fields(b, data, end):
            node = b[s2:e2]
            # A node (1) whose output (2) is cut gives it another name.
            if k2 == 1 and e2 - d2 < 4096:
                parts = [(p, b[d:e], b[s:e]) for p, s, d, e in fields(b, d2, e2)]
                if any(p == 2 and x.decode() in CUT for p, x, _ in parts):
                    cut += 1
                    node = field(1, b"".join(field(2, OWN.encode() + x) if p == 2 else raw for p, x, raw in parts))
            graph.append(node)
        for name, (kind, rank) in CUT.items():
            graph += [field(11, value(name, kind, rank)), field(12, value(OWN + name, kind, rank))]
        out.append(field(7, b"".join(graph)))
    assert cut == len(CUT), "not the model this was written for"
    return b"".join(out)


class Driven:
    def __init__(self, models):
        quiet = onnxruntime.SessionOptions()
        quiet.log_severity_level = 3
        quiet.intra_op_num_threads = 4
        self.session = onnxruntime.InferenceSession(
            opened(os.path.join(models, "kokoro-v1.0.onnx")), quiet, providers=["CPUExecutionProvider"]
        )

    def run(self, wanted, tokens, style, speed, lengths, pitch, energy):
        given = {
            "tokens": np.array([tokens], np.int64),
            "style": style.astype(np.float32),
            "speed": np.array([speed], np.float32),
            LENGTHS: np.asarray(lengths, np.int64),
            PITCH: np.asarray(pitch, np.float32),
            ENERGY: np.asarray(energy, np.float32),
        }
        return self.session.run(wanted, given)

    def lengths(self, tokens, style, speed=1):
        """What each phoneme lasts of itself, in FRAME (the whole graph runs whatever is asked: the rest is fed blanks)."""
        none = np.zeros((1, 2 * len(tokens)))
        return self.run([OWN + LENGTHS], tokens, style, speed, np.ones(len(tokens)), none, none)[0]

    def melody(self, tokens, style, lengths):
        """The pitch (Hz) and the energy of itself, two a FRAME, with these lengths."""
        none = np.zeros((1, 2 * int(sum(lengths))))
        return self.run([OWN + PITCH, OWN + ENERGY], tokens, style, 1, lengths, none, none)

    def say(self, tokens, style, lengths, pitch, energy):
        return self.run(["audio"], tokens, style, 1, lengths, pitch, energy)[0].ravel().astype(float)
