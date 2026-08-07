#!/usr/bin/env python3
"""Generate public/og-image.png — the 1200x630 link-preview card for Zorbi.

Pure stdlib (zlib, struct, math). Draws a soft blue gradient background,
the white smiley-sphere mascot with a subtle shadow and halo, and a
"ZORBI" wordmark using a built-in 5x7 pixel font. Renders at 2x and
box-downsamples for smooth anti-aliased edges.

Usage: python3 scripts/generate-og-image.py
"""

import math
import struct
import zlib

W, H = 1200, 630
SS = 2  # supersample factor

# ---------------------------------------------------------------- palette
BG_TOP = (242, 247, 255)
BG_BOT = (223, 233, 251)
INK = (35, 38, 47)
RIM = (112, 137, 178)
HALO = (150, 175, 230)


def lerp(a, b, t):
    return a + (b - a) * t


def mix(c1, c2, t):
    return (lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t))


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


# ------------------------------------------------- 5x7 pixel font (subset)
FONT = {
    "A": ["..#..", ".#.#.", "#...#", "#####", "#...#", "#...#", "#...#"],
    "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    "C": [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "G": [".###.", "#...#", "#....", "#..##", "#...#", "#...#", ".###."],
    "I": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
    "L": ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    "M": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    "N": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "Y": ["#...#", "#...#", "#.#.#", ".#.#.", "..#..", "..#..", "..#.."],
    "Z": ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
    " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
}


def text_width(text, scale):
    return (len(text) * 6 - 1) * scale


def draw_text(buf, x0, y0, text, scale, color, W2):
    for ci, ch in enumerate(text.upper()):
        glyph = FONT.get(ch, FONT[" "])
        for row in range(7):
            line = glyph[row]
            for col in range(5):
                if line[col] != "#":
                    continue
                px = x0 + (ci * 6 + col) * scale
                py = y0 + row * scale
                for dy in range(scale):
                    for dx in range(scale):
                        buf[(py + dy) * W2 + (px + dx)] = color
    return buf


def sample(x, y):
    """Return the base color for one pixel (pre-downsample coordinates)."""
    # ---- background: vertical gradient
    c = mix(BG_TOP, BG_BOT, y / (H * SS))

    # ---- soft halo behind the sphere
    d_halo = math.hypot(x - 600 * SS, y - 300 * SS)
    if d_halo < 360 * SS:
        a = (1 - d_halo / (360 * SS)) ** 2 * 0.45
        c = mix(c, HALO, a)

    # ---- ground shadow
    dxs = (x - 600 * SS) / (270 * SS)
    dys = (y - 470 * SS) / (40 * SS)
    s = dxs * dxs + dys * dys
    if s < 1:
        a = (1 - s) * 0.16
        c = mix(c, (30, 41, 59), a)

    # ---- sphere body
    r = 178 * SS
    cx, cy = 600 * SS, 298 * SS
    d = math.hypot(x - cx, y - cy)
    cov = smoothstep(r + 1.2, r - 1.2, d)  # 1 inside, 0 outside (soft edge)
    if cov > 0:
        # radial shading: bright top-left -> blue-grey bottom-right
        grad = math.hypot((x - cx) / r, (y - cy) / r)
        body = mix((255, 255, 255), (247, 250, 255), min(1, grad))
        body = mix(body, (198, 212, 236), max(0.0, min(1.0, (y - cy) / r) ** 2))
        c = mix(c, body, cov)

        # rim light along the silhouette (only near the edge, fading inward)
        rim_cov = smoothstep(r - 18, r - 4, d) * cov
        c = mix(c, RIM, rim_cov * 0.4)

        # specular highlight (top-left)
        dh = math.hypot((x - (cx - 58 * SS)) / (42 * SS), (y - (cy - 58 * SS)) / (24 * SS))
        if dh < 1:
            c = mix(c, (255, 255, 255), (1 - dh) ** 2 * 0.95)

    # ---- eyes
    for ex, ey in ((530 * SS, 282 * SS), (670 * SS, 282 * SS)):
        de = math.hypot(x - ex, y - ey)
        ecov = smoothstep(17 * SS + 1, 17 * SS - 1, de)
        if ecov > 0:
            c = mix(c, INK, ecov)
        # glint
        dg = math.hypot(x - (ex - 5 * SS), y - (ey - 5 * SS))
        gc = smoothstep(5.5 * SS + 1, 5.5 * SS - 1, dg)
        if gc > 0:
            c = mix(c, (255, 255, 255), gc)

    # ---- smile (arc of a circle, lower half) with rounded caps
    s_cx, s_cy, s_r, s_t = 600 * SS, 332 * SS, 116 * SS, 13 * SS
    ds = math.hypot(x - s_cx, y - s_cy)
    if abs(ds - s_r) <= s_t and y > s_cy:
        ang = math.degrees(math.atan2(y - s_cy, x - s_cx)) % 360
        if 20 <= ang <= 160:
            c = mix(c, INK, 0.92)
    for a in (20.0, 160.0):
        rad = math.radians(a)
        cx2 = s_cx + s_r * math.cos(rad)
        cy2 = s_cy + s_r * math.sin(rad)
        if math.hypot(x - cx2, y - cy2) <= s_t:
            c = mix(c, INK, 0.92)

    return c


# ---------------------------------------------------------------- render
def render():
    W2, H2 = W * SS, H * SS
    buf = [(0, 0, 0)] * (W2 * H2)
    for y in range(H2):
        for x in range(W2):
            buf[y * W2 + x] = sample(x, y)

    # wordmark "ZORBI" + tagline
    buf = draw_text(buf, (W2 - text_width("ZORBI", 4 * SS)) // 2, 400 * SS, "ZORBI", 4 * SS, INK, W2)
    tag = "YOUR AI LEARNING COMPANION"
    buf = draw_text(buf, (W2 - text_width(tag, 2 * SS)) // 2, 512 * SS, tag, 2 * SS, (72, 84, 110), W2)

    # box downsample
    out = bytearray()
    for y in range(H):
        for x in range(W):
            r = g = b = 0
            for dy in range(SS):
                for dx in range(SS):
                    pr, pg, pb = buf[(y * SS + dy) * W2 + (x * SS + dx)]
                    r += pr
                    g += pg
                    b += pb
            n = SS * SS
            out += bytes((int(round(r / n)), int(round(g / n)), int(round(b / n))))
    return bytes(out)


def png_chunk(tag, data):
    chunk = tag + data
    return struct.pack(">I", len(data)) + chunk + struct.pack(">I", zlib.crc32(chunk) & 0xFFFFFFFF)


def encode_png(raw):
    ihdr = struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0)
    # filter type 0 per scanline
    stride = W * 3
    filtered = bytearray()
    for y in range(H):
        filtered.append(0)
        filtered += raw[y * stride : (y + 1) * stride]
    return (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr)
        + png_chunk(b"IDAT", zlib.compress(bytes(filtered), 9))
        + png_chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    png = encode_png(render())
    with open("public/og-image.png", "wb") as f:
        f.write(png)
    print(f"wrote public/og-image.png ({len(png)} bytes, {W}x{H})")
