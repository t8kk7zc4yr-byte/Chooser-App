"""Erzeugt die App-Icons (PNG) ohne Zusatzpakete.

Aufruf:  python3 tools/make_icons.py
"""
import math
import os
import struct
import zlib

BG = (7, 6, 13)
PINK = (255, 59, 107)
CYAN = (59, 209, 255)
YELLOW = (255, 210, 59)

# Kreise relativ zur Icongröße: (x, y, Radius, Ringbreite, Farbe, Deckkraft, gefüllt)
CIRCLES = [
    (0.27, 0.27, 0.105, 0.03, CYAN, 0.5, False),
    (0.76, 0.40, 0.095, 0.028, YELLOW, 0.5, False),
    (0.43, 0.66, 0.19, 0.05, PINK, 1.0, True),
]


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else hi if v > hi else v


def render(size):
    rows = []
    for py in range(size):
        row = bytearray([0])  # PNG-Filter "None"
        for px in range(size):
            x, y = (px + 0.5) / size, (py + 0.5) / size
            # Hintergrund mit leichtem Farbschimmer
            glow_bg = clamp(1 - math.hypot(x - 0.5, y - 0.6) / 0.75)
            r, g, b = (BG[i] + (40, 6, 30)[i] * glow_bg * 0.5 for i in range(3))
            for cx, cy, rad, width, col, alpha, filled in CIRCLES:
                d = math.hypot(x - cx, y - cy)
                px_d = d * size
                # Leuchten außen
                outer = rad + width / 2
                glow = (math.exp(-(d - outer) / (rad * 0.35)) * 0.45 if d > outer else 0.08) * alpha
                # Ring (kantengeglättet)
                ring_dist = abs(px_d - rad * size) - width * size / 2
                ring = clamp(0.5 - ring_dist) * alpha
                cov = max(glow, ring)
                if filled:
                    core_r = rad * 0.52 * size
                    core = clamp(0.5 - (px_d - core_r)) * alpha
                    # Glanzpunkt im Kern
                    hl = clamp(1 - math.hypot(x - (cx - rad * 0.18), y - (cy - rad * 0.2)) / (rad * 0.4))
                    if core > 0:
                        c2 = tuple(col[i] + (255 - col[i]) * hl * 0.6 for i in range(3))
                        r, g, b = (v * (1 - core) + c2[i] * core for i, v in enumerate((r, g, b)))
                r, g, b = (v * (1 - cov) + col[i] * cov for i, v in enumerate((r, g, b)))
            row += bytes((int(clamp(r, 0, 255)), int(clamp(g, 0, 255)), int(clamp(b, 0, 255))))
        rows.append(bytes(row))
    return b"".join(rows)


def write_png(path, size):
    raw = render(size)

    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    print("geschrieben:", path)


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
    os.makedirs(out, exist_ok=True)
    for name, size in (("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)):
        write_png(os.path.join(out, name), size)
