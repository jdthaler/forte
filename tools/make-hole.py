#!/usr/bin/env python3
"""make-hole.py — the front page's black hole, shared/worlds/hole.webp: a thin disc of gas about a
Schwarzschild black hole, seen nearly edge on.

For every point of the picture a ray of light is followed back past the hole, and where it crosses the
disc (which can be more than once) the gas adds its light, brighter where it comes towards us. The
disc's rings are random; its inner edge is the last stable orbit, 6 GM/c².

Usage: python3 tools/make-hole.py     (it takes minutes)
Needs numpy and Pillow (with WebP). Seeded: it draws the same picture again.
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'shared' / 'worlds'


def hole():
    """Lengths in GM/c². A ray of light bends as if pulled by 3 h²/r⁴, h its angular momentum: that
    gives its path about a Schwarzschild hole exactly."""
    w, h, seen, far, tilt = 1800, 900, 44, 60, np.radians(-9)
    above = np.radians(7)  # how far over the disc's plane we are
    inner, outer = 6, 19
    j, i = np.mgrid[0:h, 0:w].astype(np.float32)
    a, b = (i - w / 2) / w * seen, -(j - h / 2) / w * seen
    a, b = a * np.cos(tilt) - b * np.sin(tilt), a * np.sin(tilt) + b * np.cos(tilt)
    turn = np.array([[np.cos(above), 0, -np.sin(above)], [0, 1, 0], [np.sin(above), 0, np.cos(above)]], np.float32)
    at = (np.stack([np.full_like(a, far), a, b], -1) @ turn.T).reshape(-1, 3).astype(np.float32)
    way = (np.stack([-np.ones_like(a), 0 * a, 0 * a], -1) @ turn.T).reshape(-1, 3).astype(np.float32)
    h2 = (np.cross(at, way) ** 2).sum(1)
    pull = lambda p: -3 * h2[:, None] * p / ((p * p).sum(1) ** 2.5)[:, None]

    rng = np.random.default_rng(3)
    along = np.linspace(0, 1, 4096)
    wide, fine = (np.interp(along, np.linspace(0, 1, n), rng.random(n)) for n in (150, 600))
    light, clear, which = np.zeros((w * h, 3), np.float32), np.ones(w * h, np.float32), np.arange(w * h)
    for _ in range(700):
        dt = np.clip(0.055 * np.sqrt((at * at).sum(1)), 0.04, 1.6)[:, None]
        k = pull(at)
        then = at + dt * way + 0.5 * dt * dt * k
        way = way + 0.5 * dt * (k + pull(then))
        crossed = np.nonzero(at[:, 2] * then[:, 2] < 0)[0]
        f = (at[crossed, 2] / (at[crossed, 2] - then[crossed, 2]))[:, None]
        p = at[crossed] * (1 - f) + then[crossed] * f
        r = np.hypot(p[:, 0], p[:, 1])
        on = (r > inner) & (r < outer)
        crossed, p, r = crossed[on], p[on], r[on]
        if len(r):
            d = way[crossed] / np.linalg.norm(way[crossed], axis=1)[:, None]
            v = np.sqrt(1 / (r - 2))  # of the gas, round its orbit
            towards = -(np.stack([-p[:, 1], p[:, 0]], 1) / r[:, None] * d[:, :2]).sum(1)
            shift = np.sqrt(1 - 2 / r) * np.sqrt(1 - v * v) / (1 - v * towards)
            u = np.clip((r - inner) / (outer - inner), 0, 1)
            n = (u * 4095).astype(int)
            bright = ((0.35 + 0.9 * wide[n]) * (0.75 + 0.5 * fine[n]) * np.clip(u / 0.03, 0, 1) * np.clip((1 - u) / 0.55, 0, 1) ** 1.5
                      * shift**3.2 * (r / inner) ** -1.15 * 2.3)
            hot = (r / inner) ** -0.75 * np.clip(1 - np.sqrt(inner / r) * 0.94, 0.05, 1) ** 0.25 * shift * 1.6
            colour = np.stack([np.ones_like(hot), np.clip(0.20 + 0.62 * hot, 0, 1.05), np.clip(-0.12 + 0.66 * hot, 0, 1.15)], 1)
            ray = which[crossed]
            light[ray] += clear[ray][:, None] * bright[:, None] * colour
            clear[ray] *= 1 - np.clip(bright * 1.2, 0, 0.92)
        at = then
        r = np.sqrt((at * at).sum(1))
        going = (r > 2.02) & ~((r > far * 1.15) & ((at * way).sum(1) > 0))  # neither fallen in nor gone
        at, way, h2, which = at[going], way[going], h2[going], which[going]
        if not len(at):
            break
    a = np.clip(1 - np.exp(-1.5 * light.reshape(h, w, 3)), 0, 1) ** (1 / 1.9)
    Image.fromarray((a * 255).astype(np.uint8)).save(OUT / 'hole.webp', quality=82, method=6)


if __name__ == '__main__':
    hole()
