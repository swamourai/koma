"""Regenerate the sRGB reference chart using only the Python standard library."""
from pathlib import Path
import struct
import zlib

def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

width, height = 320, 192
colors = [(112, 70, 53), (173, 113, 87), (225, 175, 140), (187, 39, 38),
          (48, 101, 63), (41, 79, 156), (208, 161, 52), (49, 159, 163)]
pixels = bytearray()
for y in range(height):
    pixels.append(0)
    for x in range(width):
        if y < 64:
            color = colors[x // 40]
        elif y < 128:
            color = (round(255 * x / (width - 1)),) * 3
        else:
            color = (245, 245, 245) if 120 < x < 166 else (16, 20, 23)
        pixels.extend(color)
out = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
Path(__file__).with_name('chart.png').write_bytes(out + chunk(b'IDAT', zlib.compress(pixels)) + chunk(b'IEND', b''))
