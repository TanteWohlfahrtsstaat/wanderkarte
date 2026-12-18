# Aufruf: terrarium.py merc.raw X0 Y0 NX NY ausgabe.pmtiles (siehe build-region.sh)
# Erzeugt Terrarium-DEM-Kacheln (z12 bis z6) als PMTiles aus einem Float32-Raster im Z12-Kachelraster.
import sys, io, numpy as np
from PIL import Image
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid, TileType, Compression
raw, X0, Y0, NX, NY, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
a = np.fromfile(raw, dtype=np.float32).reshape(NY*256, NX*256)
a = np.where(np.isfinite(a), a, 0)
def enc(e):
    v = e + 32768.0
    r = np.floor(v/256); g = np.floor(v % 256); b = np.floor((v % 1)*256)
    return np.dstack([r,g,b]).astype(np.uint8)
tiles = {}
z, x0, y0 = 12, X0, Y0
cur = a
while z >= 6:
    h, w = cur.shape
    for j in range(h//256):
        for i in range(w//256):
            t = cur[j*256:(j+1)*256, i*256:(i+1)*256]
            buf = io.BytesIO(); Image.fromarray(enc(t)).save(buf, 'PNG')
            tiles[zxy_to_tileid(z, x0+i, y0+j)] = buf.getvalue()
    # nächste Zoomstufe: auf gerade Kachelgrenzen auffüllen, dann 2x2 mitteln
    px, py = x0 % 2, y0 % 2
    tw, th = w//256 + px, h//256 + py
    tw += tw % 2; th += th % 2
    pad = np.zeros((th*256, tw*256), np.float32)
    pad[py*256:py*256+h, px*256:px*256+w] = cur
    cur = pad.reshape(th*128, 2, tw*128, 2).mean(axis=(1,3))
    x0 //= 2; y0 //= 2; z -= 1
with open(out, 'wb') as f:
    wr = Writer(f)
    for tid in sorted(tiles): wr.write_tile(tid, tiles[tid])
    wr.finalize({'tile_type': TileType.PNG, 'tile_compression': Compression.NONE,
                 'min_zoom': 6, 'max_zoom': 12,
                 'min_lon_e7': int(10.7e7), 'min_lat_e7': int(46.1e7), 'max_lon_e7': int(12.7e7), 'max_lat_e7': int(46.9e7),
                 'center_zoom': 10, 'center_lon_e7': int(11.8e7), 'center_lat_e7': int(46.5e7)},
                {'name': 'Dolomiten DEM (Terrarium)', 'attribution': 'Copernicus DEM GLO-30 © DLR/Airbus, ESA'})
print(len(tiles))
