"""Render the original Aura glass sculpture using a shaded parametric mesh."""
import math
import struct
import zlib
from pathlib import Path

W, H = 1000, 700
TAU = math.tau

def sub(a, b):
    return tuple(x-y for x, y in zip(a, b))

def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])

def unit(a):
    n = math.sqrt(sum(v*v for v in a))
    return tuple(v/n for v in a)

def rotate(v):
    x, y, z = v
    for axis, angle in ((0, .65), (1, -.55), (2, -.30)):
        c, s = math.cos(angle), math.sin(angle)
        if axis == 0: y, z = c*y-s*z, s*y+c*z
        if axis == 1: x, z = c*x+s*z, -s*x+c*z
        if axis == 2: x, y = c*x-s*y, s*x+c*y
    return x, y, z

def center(t):
    r = 1.75 + .68*math.cos(3*t)
    return (r*math.cos(2*t), r*math.sin(2*t), .75*math.sin(3*t))

def gaussian(x, width):
    return math.exp(-(x/width)**2)

def shade(n, t):
    x, y, z = n
    # Broad studio panels and thin reflected strips give the glass its edges.
    fresnel = (1-max(0, z))**2
    hue = .5 + .5*math.sin(2.3*x - 1.5*y + .65*math.sin(2*t))
    purple, aqua = (112, 66, 235), (40, 212, 220)
    base = [purple[i]*(1-hue) + aqua[i]*hue for i in range(3)]
    panel = gaussian(y + .48*x - .27, .34) * .65
    strip = gaussian(y + .48*x - .40, .048) * .95
    rim = gaussian(x - .55*y + .65, .11) * .55
    light = min(1.2, panel + strip + rim + .52*fresnel)
    return tuple(min(255, int(base[i]*(.20+.47*max(0,z)+.25*fresnel)
                              + (245, 242, 255)[i]*light)) for i in range(3))

N, M = 420, 48
vertices = []
for i in range(N):
    t = TAU*i/N
    c = center(t)
    tangent = unit(sub(center(t+.001), center(t-.001)))
    a = unit(cross(tangent, (0, 0, 1)))
    b = unit(cross(tangent, a))
    radius = .39 + .045*math.sin(3*t + .5)
    row = []
    for j in range(M):
        u = TAU*j/M
        normal = tuple(math.cos(u)*a[k]+math.sin(u)*b[k] for k in range(3))
        p = rotate(tuple(c[k]+radius*normal[k] for k in range(3)))
        n = rotate(normal)
        perspective = 8/(8-p[2])
        row.append((p[0]*perspective, p[1]*perspective, p[2], shade(n, t)))
    vertices.append(row)

all_points = [v for row in vertices for v in row]
minx, maxx = min(v[0] for v in all_points), max(v[0] for v in all_points)
miny, maxy = min(v[1] for v in all_points), max(v[1] for v in all_points)
scale = min((W-65)/(maxx-minx), (H-50)/(maxy-miny))
def project(v):
    return ((v[0]-(minx+maxx)/2)*scale+W/2,
            H/2-(v[1]-(miny+maxy)/2)*scale, v[2], v[3])
vertices = [[project(v) for v in row] for row in vertices]
pixels = bytearray(W*H*4)
depth = [-1e10]*(W*H)

def triangle(a, b, c):
    ax, ay, az, ac = a; bx, by, bz, bc = b; cx, cy, cz, cc = c
    den = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if abs(den) < 1e-7: return
    for y in range(max(0, int(min(ay,by,cy))), min(H, int(max(ay,by,cy))+1)):
        for x in range(max(0, int(min(ax,bx,cx))), min(W, int(max(ax,bx,cx))+1)):
            u = ((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den
            v = ((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den
            w = 1-u-v
            if min(u,v,w) < 0: continue
            z = u*az+v*bz+w*cz
            pos = y*W+x
            if z <= depth[pos]: continue
            depth[pos] = z
            off = pos*4
            for k in range(3): pixels[off+k] = min(255, max(0, int(u*ac[k]+v*bc[k]+w*cc[k])))
            pixels[off+3] = 255

for i in range(N):
    for j in range(M):
        a, b = vertices[i][j], vertices[(i+1)%N][j]
        c, d = vertices[(i+1)%N][(j+1)%M], vertices[i][(j+1)%M]
        triangle(a,b,c); triangle(a,c,d)

def chunk(tag, data):
    return struct.pack('!I', len(data))+tag+data+struct.pack('!I', zlib.crc32(tag+data)&0xffffffff)

raw = b''.join(b'\0'+pixels[y*W*4:(y+1)*W*4] for y in range(H))
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!2I5B', W,H,8,6,0,0,0))
png += chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
Path('public/aura-glass-sculpture.png').write_bytes(png)
