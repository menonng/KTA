"""Frames: a straight or curved body of a station, known both in the map's pixels and in the world.

A frame has an axis in the picture (polyline, on one floor's plane) and the cross direction there,
and the same axis in the world (polyline, local metres). A picture point is taken to (ps, pt): ps the
u pixel where the cross line through it meets the axis, pt how far along the cross line (u pixels,
signed by `t`). Two tables of anchors, S [(ps, metres along)] and T [(pt, metres across)], then give
metres, piecewise linearly: that is how a schematic drawing is laid on true places while straight walls
stay straight. t grows to the right hand of the world axis seen from above (x east, z south), that is
world normal (-dz, dx).
"""
import numpy as np


def pw(tab, v):
    tab = sorted(tab); a = [q[0] for q in tab]; b = [q[1] for q in tab]
    if len(tab) == 1: return b[0] + (v - a[0])
    i = min(max(int(np.searchsorted(a, v)) - 1, 0), len(a) - 2)
    return b[i] + (v - a[i]) * (b[i + 1] - b[i]) / (a[i + 1] - a[i])


class Frame:
    def __init__(s, d):
        s.P = np.array(d["px"], float); s.e = np.array(d["cross"], float); s.e /= abs(s.e[0])
        s.W = np.array(d["world"], float); s.s0 = d.get("s0", 0.0); s.S = d["S"]; s.T = d["T"]
        q = np.hypot(*np.diff(s.W, axis=0).T); s.L = np.r_[0, np.cumsum(q)]

    def par(s, p):
        """(ps, pt) of a picture point on the frame's own plane."""
        p = np.array(p, float); best = None; n = len(s.P) - 1
        for i in range(n):
            a, b = s.P[i], s.P[i + 1]; k, lam = np.linalg.solve(np.array([b - a, s.e]).T, p - a)
            out = max(-k if i else 0, k - 1 if i < n - 1 else 0, 0)
            if best is None or out < best[0]: best = (out, a[0] + k * (b[0] - a[0]), lam)
        return best[1], best[2]

    def m(s, p):
        a, b = s.par(p); return pw(s.S, a), pw(s.T, b)

    def world(s, q):
        l = q[0] - s.s0; i = min(max(int(np.searchsorted(s.L, l)) - 1, 0), len(s.L) - 2)
        a, b = s.W[i], s.W[i + 1]; d = (b - a) / np.hypot(*(b - a))
        def nrm(j):
            v = s.W[j + 1] - s.W[j]; return v / np.hypot(*v)
        # (the normal turns smoothly along the segments, so that offset lines have no gaps)
        f = (l - s.L[i]) / (s.L[i + 1] - s.L[i])
        d0 = nrm(i - 1) + d if i else 2 * d; d1 = nrm(i + 1) + d if i < len(s.W) - 2 else 2 * d
        n = d0 / np.hypot(*d0) * (1 - f) + d1 / np.hypot(*d1) * f if 0 <= f <= 1 else d
        n = n / np.hypot(*n); w = a + d * (l - s.L[i])
        return np.array([w[0] - n[1] * q[1], w[1] + n[0] * q[1]])

    def st(s, w):
        """Metres (s, t) of a world point (by a search along the axis)."""
        w = np.array(w, float); lo, hi = s.s0 - 300, s.s0 + s.L[-1] + 300
        f = lambda q: s.world((q, 0.0))
        g = np.arange(lo, hi, 1.0); i = int(np.argmin([np.hypot(*(f(q) - w)) for q in g])); a, b = g[i] - 1, g[i] + 1
        for _ in range(40):
            m1, m2 = a + (b - a) / 3, b - (b - a) / 3
            if np.hypot(*(f(m1) - w)) < np.hypot(*(f(m2) - w)): b = m2
            else: a = m1
        q = (a + b) / 2; e = f(q); d = s.world((q + .05, 0)) - s.world((q - .05, 0)); d /= np.hypot(*d)
        return q, float(-d[1] * (w - e)[0] + d[0] * (w - e)[1])

    def back(s, q):
        """Picture point of metres (s, t)."""
        a = pw([(b, a) for a, b in s.S], q[0]); lam = pw([(b, a) for a, b in s.T], q[1])
        i = min(max(int(np.searchsorted(s.P[:, 0], a)) - 1, 0), len(s.P) - 2)
        p, r = s.P[i], s.P[i + 1]
        return p + (r - p) * (a - p[0]) / (r[0] - p[0]) + s.e * lam
