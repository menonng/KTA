"""Height of the land T (m) of the game at local points: land.py x,z [x,z ...]"""
import os, struct, sys
import numpy as np
b = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../web/public/data/seoul.terrain.bin'), 'rb').read()
v, x0, z0, st, nx, nz, u, base = struct.unpack_from('<I3f2I2f', b, 4)
a = np.frombuffer(b, '<u2', nx * nz, 36).reshape(nz, nx) * u
def T(x, z):
    gx, gz = (x - x0) / st, (z - z0) / st; i, j = int(gx), int(gz); fx, fz = gx - i, gz - j
    return a[j, i] * (1 - fx) * (1 - fz) + a[j, i + 1] * fx * (1 - fz) + a[j + 1, i] * (1 - fx) * fz + a[j + 1, i + 1] * fx * fz
if __name__ == '__main__':
    for p in sys.argv[1:]:
        x, z = map(float, p.split(',')); print(p, round(float(T(x, z)), 2))
