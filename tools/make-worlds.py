#!/usr/bin/env python3
"""make-worlds.py — the pictures of shared/worlds/: the ground of the six planets the instruments'
controls stand over (shared/world.js turns them), and the front page's black hole.

A ground is a strip that closes on itself: 2048 px of the page round the planet, and 2560 px from the
horizon towards you. Every one is made of smooth random fields (white noise, smoothed), lit from over
the horizon and a little from the right:
  giant          a gas giant whose bands run like the grain of wood, with a storm for its knot
  copper         copper highlands, and seas the green of verdigris
  molten         plates of basalt; molten-light is the light in the cracks between them, in grey, for
                 the page to colour as the instrument is
  ice            ice, crossed by long double ridges (as Europa is)
  dunes          long crests of sand, and ripples between them
  rings          no ground: rings of light, in grey, coloured the same way
  hole           a thin disc of gas about a Schwarzschild black hole, seen nearly edge on: for every
                 point of the picture a ray of light is followed back past the hole, and where it
                 crosses the disc (which can be more than once) the gas adds its light, brighter where
                 it comes towards us. The disc's rings are random; its inner edge is the last stable
                 orbit, 6 GM/c².

Usage: python3 tools/make-worlds.py [name ...]     (the ice and the hole take minutes)
Needs numpy and Pillow (with WebP). Seeded: it draws the same pictures again.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'shared' / 'worlds'
ROUND, DEEP = 2048, 2560  # px of the page
WIDTH, HEIGHT = 3072, 1536  # of a picture

# x round the planet, s from the horizon, of every pixel
x, s = np.meshgrid((np.arange(WIDTH) + 0.5) * ROUND / WIDTH, (np.arange(HEIGHT) + 0.5) * DEEP / HEIGHT)
x, s = x.astype(np.float32), s.astype(np.float32)


# ---- random fields, all on a square of 2048 that closes on itself ---------------------------------
def field(along, down, seed):
    """White noise smoothed over `along` px by `down` px: mean 0, deviation 1."""
    n = ROUND
    spectrum = np.fft.rfft2(np.random.default_rng(seed).standard_normal((n, n)).astype(np.float32))
    ky, kx = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]
    a = np.fft.irfft2(spectrum * np.exp(-2 * np.pi**2 * ((kx * along) ** 2 + (ky * down) ** 2)), s=(n, n))
    return ((a - a.mean()) / a.std()).astype(np.float32)


def rough(size, octaves, seed, gain=0.55):
    """Fields of half the size each, and `gain` as strong: hills, and hills on them."""
    a = sum(gain**i * field(size / 2**i, size / 2**i, seed + i) for i in range(octaves))
    return a / a.std()


def plates(cells, seed, jitter=0.95):
    """A Voronoi pattern of cells × cells: the distance to the nearest edge (in cells), and a tone for each cell."""
    n = ROUND
    rng = np.random.default_rng(seed)
    centre, tones = rng.uniform(0.5 - jitter / 2, 0.5 + jitter / 2, (cells, cells, 2)), rng.random((cells, cells))
    at = (np.arange(n) + 0.5) * cells / n
    gx, gy = np.meshgrid(at, at)
    ix, iy = gx.astype(int), gy.astype(int)

    def to(i, j):
        p = centre[(iy + j) % cells, (ix + i) % cells]
        return ix + i + p[..., 0] - gx, iy + j + p[..., 1] - gy

    nearest, vx, vy, tone = np.full((n, n), 9.0), np.zeros((n, n)), np.zeros((n, n)), np.zeros((n, n))
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            dx, dy = to(i, j)
            d = dx * dx + dy * dy
            closer = d < nearest
            nearest, vx, vy = np.where(closer, d, nearest), np.where(closer, dx, vx), np.where(closer, dy, vy)
            tone = np.where(closer, tones[(iy + j) % cells, (ix + i) % cells], tone)
    edge = np.full((n, n), 9.0)
    for j in (-2, -1, 0, 1, 2):
        for i in (-2, -1, 0, 1, 2):
            dx, dy = to(i, j)
            qx, qy = dx - vx, dy - vy
            length = np.hypot(qx, qy)
            halfway = ((dx + vx) * qx + (dy + vy) * qy) / 2 / np.maximum(length, 1e-4)
            edge = np.where(length > 1e-4, np.minimum(edge, halfway), edge)
    return edge.astype(np.float32), tone.astype(np.float32)


def between(a, u, v):
    """The field's value at (u, v), from the four pixels about it."""
    n = a.shape[0]
    i, j = np.floor(u), np.floor(v)
    f, g = u - i, v - j
    i, j = i.astype(int) % n, j.astype(int) % n
    i1, j1 = (i + 1) % n, (j + 1) % n
    return (a[j, i] * (1 - f) + a[j, i1] * f) * (1 - g) + (a[j1, i] * (1 - f) + a[j1, i1] * f) * g


def sampler(a):
    """f(u, v): the field at (u, v), a touch softened by itself at half the size."""
    half = (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    return lambda u, v: 0.85 * between(a, u, v) + 0.15 * between(half, u / 2 - 0.25, v / 2 - 0.25)


# ---- light and colour -----------------------------------------------------------------------------
def slope(height, step, down, right):
    """How much of the light a ground of this height (a function of steps along x and s) turns to it."""
    return ((height(0, step) - height(0, -step)) * down - (height(step, 0) - height(-step, 0)) * right) / (2 * step)


def relief(a, amount):
    """A field, and how it is lit as a landscape."""
    f = sampler(a)
    height = lambda i, j: f(x + i, s + j)
    return height(0, 0), slope(height, 1.2, 0.9, 0.45) * amount


def ramp(colours, t):
    t = np.clip(t, 0, 1) * (len(colours) - 1)
    i = np.minimum(t.astype(int), len(colours) - 2)
    f, c = (t - i)[..., None], np.array(colours, float)
    return c[i] * (1 - f) + c[i + 1] * f


def grey(a):
    return np.dstack([a * 255] * 3)


def save(name, colours, quality=60):
    a = np.clip(colours + np.random.default_rng(1).uniform(-0.6, 0.6, colours.shape), 0, 255)  # (a little noise: no steps in the dark)
    Image.fromarray(a.astype(np.uint8)).save(OUT / f'{name}.webp', quality=quality, method=6)


# ---- the grounds ----------------------------------------------------------------------------------
def giant():
    # the storm: the bands wound round a point, and parted by it
    sx, ss, size = 330, 560, 150
    dx, ds = (x - sx + ROUND / 2) % ROUND - ROUND / 2, (s - ss) * 1.7
    r = np.hypot(dx, ds)
    turned = 2.6 * np.exp(-((r / size) ** 2))
    u = sx + dx * np.cos(turned) - ds * np.sin(turned)
    v = ss + (dx * np.sin(turned) + ds * np.cos(turned)) / 1.7
    v = v - 57 * np.exp(-((r / (size * 1.5)) ** 2)) * np.sign(ds) * (1 - np.exp(-((ds / 60) ** 2)))
    wide = sampler(field(400, 58, 11))(u, v)
    small = sampler(field(120, 20, 12))(u, v + 16 * wide)
    band = v + 17 * wide + 6 * small
    grain, fine = sampler(field(230, 3.4, 13))(u, band), sampler(field(120, 1.3, 14))(u, band)
    t = 0.5 + 0.17 * np.sin(2 * np.pi * band / 150 + 0.9 * wide) + 0.10 * grain + 0.055 * fine + 0.05 * small
    save('giant', ramp([(16, 8, 5), (70, 36, 20), (140, 82, 45), (205, 146, 92), (246, 214, 164)], t - 0.22 * np.exp(-((r / 26) ** 2))))


def copper():
    hills, light = relief(rough(150, 7, 21, 0.52), 15)
    rocks, more = relief(rough(31, 5, 31), 4.2)
    height = hills + 0.16 * rocks
    land = np.clip((height - 0.02) * 5 + 0.5, 0, 1)[..., None]
    shore = np.exp(-(((height + 0.03) / 0.09) ** 2))
    lit = np.clip(0.45 + (light + more) * 0.9, 0, 1.8)
    save('copper', ramp([(16, 8, 6), (112, 54, 30), (206, 118, 70), (255, 196, 148)], lit * 0.6) * land
         + ramp([(3, 16, 17), (14, 62, 58), (40, 122, 108), (150, 220, 196)], np.clip(0.3 + 0.10 * rocks + 0.12 * more + 0.5 * shore, 0, 1)) * (1 - land))


def molten():
    _, light = relief(rough(60, 6, 41, 0.55), 7)
    u, v = x + 22 * sampler(field(26, 26, 61))(x, s), s + 22 * sampler(field(26, 26, 62))(x, s)
    edge, tone = plates(16, 5)
    edge, tone, cracks = sampler(edge)(u, v), sampler(tone)(u, v), sampler(plates(52, 6)[0])(u, v)
    hot = np.clip(0.25 + 0.6 * sampler(field(240, 170, 81))(x, s), 0, 1)
    lip = np.exp(-(((edge - 0.055) / 0.03) ** 2))
    rock = np.clip(0.30 + 0.55 * light + 0.16 * (tone - 0.5) + 0.16 * lip, 0, 1.5) * (1 - 0.7 * np.exp(-((edge / 0.03) ** 2)))
    save('molten', np.dstack([rock * 165, rock * 167, rock * 180]))
    wide = np.exp(-((edge / (0.012 + 0.03 * hot)) ** 1.5)) * (0.25 + 0.9 * hot)
    fine = np.exp(-((np.maximum(cracks, 0) / 0.05) ** 1.4)) * np.exp(-((edge / 0.16) ** 1.3)) * hot
    save('molten-light', grey(wide + 0.35 * fine + 0.30 * np.exp(-edge / 0.13) * hot))


def ice():
    plain, light = relief(rough(120, 6, 91, 0.42), 9)
    _, more = relief(rough(34, 5, 77, 0.5), 3.4)
    bend, fade = sampler(field(330, 330, 100)), sampler(field(260, 260, 140))
    rng = np.random.default_rng(8)
    line, ridge = np.zeros_like(x), np.zeros_like(x)
    for i in range(64):  # a dark line, and a ridge on each side of it
        angle = np.clip(rng.normal(0, 0.42) * (1 if i % 3 else -1.5), -0.95, 0.95)
        x0, s0 = rng.uniform(0, ROUND), rng.uniform(20, 2300)
        bent = (26 + 30 * rng.random()) * bend(x + 131 * i, s + 77 * i)
        width, length = rng.uniform(1.6, 8), rng.uniform(520, 980)
        strong = np.clip(0.75 + 0.5 * fade(x + 300 * i, s + 170 * i), 0, 1) * rng.uniform(0.45, 1)
        for k in (-1, 0, 1):  # (and the same once round the planet each way)
            u = x - x0 + k * ROUND
            across = -u * np.sin(angle) + (s - s0) * np.cos(angle) + bent
            along = u * np.cos(angle) + (s - s0) * np.sin(angle)
            a = strong * np.exp(-((along / length) ** 6))
            line = np.maximum(line, a * np.exp(-((across / width) ** 2)))
            ridge = np.maximum(ridge, a * np.exp(-(((np.abs(across) - 1.9 * width) / (0.7 * width)) ** 2)))
    lit = np.clip(0.50 + light * 0.95 + more * 0.7, 0, 1.6)
    ground = ramp([(16, 28, 42), (92, 130, 158), (176, 210, 228), (250, 255, 255)], lit * 0.60 + 0.10 * plain + 0.30 * ridge)
    save('ice', ground * (1 - 0.92 * line[..., None]) + np.array([120, 64, 46]) * 0.85 * line[..., None])


def dunes():
    wide, small = sampler(field(340, 190, 3)), sampler(field(70, 50, 4))
    crests, ripples = 3 * 118 / ROUND, 108 * 9.5 / ROUND  # how far each leans: whole numbers of them go round

    def height(i, j):
        u, v = x + i, s + j
        a, b = wide(u, v), small(u, v)
        p = (v * 0.94 + u * crests) / 118 + a + 0.16 * b
        p -= np.floor(p)
        p = np.where(p < 0.72, p / 0.72 * 0.5, 0.5 + (p - 0.72) / 0.28 * 0.5)  # a long slope up, a short one down
        return 20 * (0.5 - 0.5 * np.cos(2 * np.pi * p)) + 0.42 * np.sin(2 * np.pi * ((v + u * ripples) / 9.5 + 3.2 * a + 1.1 * b))

    lit = np.clip(0.42 + 0.85 * slope(height, 1.5, 0.95, 0.5), 0, 1.6) + 0.03 * sampler(field(0.8, 0.8, 5))(x, s)
    save('dunes', ramp([(12, 8, 8), (62, 38, 26), (150, 98, 60), (232, 178, 122)], lit * 0.62) * 1.5)


def rings():
    a, b, c = sampler(field(300, 10, 161))(x, s), sampler(field(170, 2, 162))(x, s), sampler(field(330, 90, 163))(x, s)
    save('rings', grey(np.clip(0.36 + 0.17 * a + 0.08 * b + 0.20 * c, 0, 1.2) ** 1.4 * 200 / 255))


# ---- the black hole -------------------------------------------------------------------------------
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


EACH = {f.__name__: f for f in (giant, copper, molten, ice, dunes, rings, hole)}
if __name__ == '__main__':
    for name in sys.argv[1:] or EACH:
        EACH[name]()
        print(name)
