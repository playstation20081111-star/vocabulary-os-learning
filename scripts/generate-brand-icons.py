"""Generate the Aura home-screen icons without external dependencies."""
import math
import struct
import zlib
from pathlib import Path

def inside(x, y, points):
    result = False
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            result = not result
    return result

left = [(105, 380), (220, 121), (276, 121), (165, 380)]
right = [(220, 121), (276, 121), (407, 380), (337, 380)]
bar = [(188, 282), (318, 282), (341, 329), (167, 329)]
edge = [(220, 121), (232, 121), (122, 380), (105, 380)]

def pixel(x, y):
    glow = math.exp(-((x-365)**2 + (y-150)**2)/22000)
    violet = math.exp(-((x-190)**2 + (y-305)**2)/25000)
    color = [8+13*violet, 11+23*glow, 21+28*violet+15*glow]
    if inside(x, y, bar):
        t = (y-282)/47
        color = [151-47*t, 123-51*t, 248-24*t]
    if inside(x, y, left):
        t = max(0, min(1, (y-121)/259))
        color = [119+64*t, 218-80*t, 235+15*t]
    if inside(x, y, right):
        t = max(0, min(1, (y-121)/259))
        color = [193-66*t, 168-89*t, 255-17*t]
    if inside(x, y, edge):
        color = [209, 225, 255]
    return tuple(int(min(255, c)) for c in color)

def chunk(tag, data):
    return struct.pack('!I', len(data))+tag+data+struct.pack('!I', zlib.crc32(tag+data)&0xffffffff)

def render(size, filename):
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            samples = [pixel((x+dx)*512/size, (y+dy)*512/size)
                       for dx, dy in ((.25,.25),(.75,.25),(.25,.75),(.75,.75))]
            rows.extend(sum(c[k] for c in samples)//4 for k in range(3))
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!2I5B', size,size,8,2,0,0,0))
    png += chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b'')
    Path('public', filename).write_bytes(png)

for size, filename in ((180, 'apple-touch-icon.png'), (192, 'pwa-192x192.png'),
                       (512, 'pwa-512x512.png'), (512, 'pwa-maskable-512x512.png')):
    render(size, filename)
