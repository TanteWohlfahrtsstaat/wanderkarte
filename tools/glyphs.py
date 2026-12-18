#!/usr/bin/env python3
"""Erzeugt Schrift-Glyphen (SDF-PBF) für MapLibre aus einer TTF/OTF-Datei.

Aufruf: python3 tools/glyphs.py SCHRIFT.ttf "Name der Schrift" fonts/
Erzeugt fonts/<Name>/<start>-<end>.pbf für die Zeichenbereiche, die die Karte braucht
(Latein, Erweiterungen, Satzzeichen). Braucht: pip install freetype-py numpy scipy
"""
import os
import sys

import freetype
import numpy as np
from scipy.ndimage import distance_transform_edt

SIZE = 24        # MapLibre rechnet mit 24 px großen Glyphen
BUFFER = 3       # Rand um jedes Glyph
RADIUS = 8       # Reichweite des Distanzfelds
CUTOFF = 0.25
SUPER = 4        # Überabtastung für saubere Kanten
RANGES = [0, 256, 512, 7680, 8192]


def varint(n):
    out = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def field(num, wire, payload):
    key = varint((num << 3) | wire)
    if wire == 0:
        return key + varint(payload)
    return key + varint(len(payload)) + payload


def zigzag(n):
    return (n << 1) ^ (n >> 31)


def sdf(face, code, ascender):
    face.load_char(code, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_NO_HINTING)
    g = face.glyph
    bm = g.bitmap
    advance = round(g.advance.x / 64 / SUPER)
    if bm.width == 0 or bm.rows == 0:
        return None, 0, 0, 0, -ascender, advance
    img = np.array(bm.buffer, dtype=np.uint8).reshape(bm.rows, bm.pitch)[:, :bm.width] > 127
    # Position auf das 24-px-Raster runden, Bild entsprechend auffüllen
    left = int(np.floor(g.bitmap_left / SUPER))
    top = int(np.ceil(g.bitmap_top / SUPER))
    pad_l = g.bitmap_left - left * SUPER
    pad_t = top * SUPER - g.bitmap_top
    w = int(np.ceil((bm.width + pad_l) / SUPER))
    h = int(np.ceil((bm.rows + pad_t) / SUPER))
    pb = (BUFFER + RADIUS) * SUPER
    canvas = np.zeros((h * SUPER + 2 * pb, w * SUPER + 2 * pb), dtype=bool)
    canvas[pb + pad_t:pb + pad_t + bm.rows, pb + pad_l:pb + pad_l + bm.width] = img
    outside = distance_transform_edt(~canvas)
    inside = distance_transform_edt(canvas)
    dist = (outside - inside) / SUPER
    # Abtasten in der Mitte jedes 24-px-Pixels
    off = (RADIUS) * SUPER + SUPER // 2
    sample = dist[off::SUPER, off::SUPER][:h + 2 * BUFFER, :w + 2 * BUFFER]
    val = 255 - 255 * (sample / RADIUS + CUTOFF)
    bitmap = np.clip(np.round(val), 0, 255).astype(np.uint8)
    # MapLibre erwartet die Oberkante relativ zur Oberlänge der Schrift (wie node-fontnik)
    return bitmap.tobytes(), w, h, left, top - ascender, advance


def build(path, name, outdir):
    face = freetype.Face(path)
    face.set_pixel_sizes(0, SIZE * SUPER)
    ascender = round(face.size.ascender / 64 / SUPER)
    target = os.path.join(outdir, name)
    os.makedirs(target, exist_ok=True)
    for start in RANGES:
        end = start + 255
        glyphs = b''
        for code in range(start, end + 1):
            if face.get_char_index(code) == 0:
                continue
            bitmap, w, h, left, top, adv = sdf(face, code, ascender)
            msg = field(1, 0, code)
            if bitmap:
                msg += field(2, 2, bitmap)
            msg += field(3, 0, w) + field(4, 0, h)
            msg += field(5, 0, zigzag(left)) + field(6, 0, zigzag(top)) + field(7, 0, adv)
            glyphs += field(3, 2, msg)
        stack = field(1, 2, name.encode()) + field(2, 2, f'{start}-{end}'.encode()) + glyphs
        with open(os.path.join(target, f'{start}-{end}.pbf'), 'wb') as f:
            f.write(field(1, 2, stack))
    print('fertig:', target)


if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2], sys.argv[3])
