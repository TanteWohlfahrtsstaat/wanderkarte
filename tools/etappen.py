# Baut die Touren der Wanderkarte als GeoJSON (etappen.js): Etappen, Ausweichhütten und Rundwege.
# Wege kommen aus OpenStreetMap, gesucht wird der günstigste Fußweg zwischen festen Punkten (Hütten).
# Höhen kommen aus dem Copernicus-DEM (30 m).
#
# Aufruf:
#   pip install osmium numpy rasterio
#   python3 tools/etappen.py trentino_alto_adige.osm.pbf veneto.osm.pbf --dem N46_00_E011_00.tif N46_00_E012_00.tif \
#     -o data/touren/av1.geojson
# DEM-Kacheln: https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N46_00_E012_00_DEM/Copernicus_DSM_COG_10_N46_00_E012_00_DEM.tif
import argparse, heapq, json, math
import numpy as np, osmium, rasterio

# ---------- Touren ----------
RELATION = 177743                  # OSM-Relation "Alta via n. 1 delle Dolomiti"
BBOX = (11.80, 46.45, 12.25, 46.73)
PUNKTE = {                         # Mittelpunkte aus OSM
    'Pragser Wildsee': (12.08463, 46.69884), 'Rif. Biella': (12.08458, 46.66565), 'Rif. Sennes': (12.05946, 46.65364),
    'Fodara Vedla': (12.06091, 46.63565), 'Pederü': (12.0404, 46.6389), 'Rif. Fanes': (12.01421, 46.6122),
    'Rif. Lavarella': (12.00701, 46.61124), 'Capanna Alpina': (11.98197, 46.56003), 'Cortina': (12.1373, 46.5383),
    'Rif. Lagazuoi': (12.00813, 46.52774), 'Passo Falzarego': (12.0087, 46.5185), 'Rif. Scoiattoli': (12.04674, 46.50809),
    'Tadegajoch': (12.00727, 46.58451), 'Paromsee': (11.98602, 46.60002), 'Antonijoch': (11.99944, 46.62755),
    'Munt de Sennes': (12.04875, 46.65888), 'Sennesjoch': (12.03267, 46.67405), 'Seekofel': (12.07264, 46.67499),
    'Malga Ra Stua': (12.09884, 46.62572)}
KETTE = 'Kurze Steilstufe mit Stahlkette vor dem „Ofen“'
NACHT_NORD = ['Rif. Sennes', 'Rif. Biella', 'Fodara Vedla']      # erste Hütte = Empfehlung, danach Ausweichhütten
NACHT_FANES = ['Rif. Fanes', 'Rif. Lavarella']
ZIELE = ['Capanna Alpina', 'Cortina']

# Wege: (Punkte, Zusatzangaben)
WEGE = [(['Pragser Wildsee', 'Rif. Biella'], {'hinweis': KETTE}),
        (['Pragser Wildsee', 'Rif. Biella', 'Rif. Sennes'], {'hinweis': KETTE}),
        (['Pragser Wildsee', 'Rif. Biella', 'Rif. Sennes', 'Fodara Vedla'], {'hinweis': KETTE})]
for z in NACHT_FANES:
    WEGE += [(['Rif. Biella', 'Rif. Sennes', 'Pederü', z], {}), (['Rif. Sennes', 'Pederü', z], {}), (['Fodara Vedla', 'Pederü', z], {}),
             ([z, 'Capanna Alpina'], {}), ([z, 'Cortina'], {})]
# Rundwege: Hütte -> [(Stufe, Zwischenziele, Hinweis)]
fanes = [('leicht', ['Tadegajoch'], None), ('mittel', ['Paromsee'], None), ('fordernd', ['Antonijoch'], None)]
SEIL = 'Seilsicherung am Seekofel'
RUND = {'Rif. Fanes': fanes, 'Rif. Lavarella': fanes,
        'Rif. Sennes': [('leicht', ['Munt de Sennes', 'Fodara Vedla'], None), ('mittel', ['Sennesjoch'], None), ('fordernd', ['Seekofel'], SEIL)],
        'Rif. Biella': [('leicht', ['Rif. Sennes'], None), ('mittel', ['Sennesjoch'], None), ('fordernd', ['Seekofel'], SEIL)],
        'Fodara Vedla': [('leicht', ['Munt de Sennes', 'Rif. Sennes'], None), ('mittel', ['Malga Ra Stua', 'Rif. Sennes'], None), ('fordernd', ['Seekofel'], SEIL)]}
for h, rs in RUND.items():
    WEGE += [([h, *via, h], {'rund': stufe, **({'hinweis': hin} if hin else {})}) for stufe, via, hin in rs]
# Bisheriger Plan: folgt der Tour-Relation
ALT = [['Pragser Wildsee', 'Rif. Biella', 'Rif. Sennes'], ['Rif. Sennes', 'Pederü', 'Rif. Fanes'], ['Rif. Fanes', 'Rif. Lagazuoi'],
       ['Rif. Lagazuoi', 'Passo Falzarego', 'Rif. Scoiattoli', 'Cortina']]
WEGE += [(w, {'alt': True}) for w in ALT]

# Aufbau der Touren. orte: Start, dann je Abend die Auswahl. Zweimal dieselbe Nr. = zwei Nächte (dazwischen Rundweg).
TOUREN = [
    {'id': 'fanes', 'name': 'Zwei Nächte auf Fanes', 'orte': [['Pragser Wildsee'], NACHT_NORD, NACHT_FANES, ZIELE], 'folge': [0, 1, 2, 2, 3],
     'titel': [None, '1. Nacht', '2. und 3. Nacht', 'Ziel']},
    {'id': 'sennes', 'name': 'Zwei Nächte auf Sennes', 'orte': [['Pragser Wildsee'], NACHT_NORD, NACHT_FANES, ZIELE], 'folge': [0, 1, 1, 2, 3],
     'titel': [None, '1. und 2. Nacht', '3. Nacht', 'Ziel']},
    {'id': 'lagazuoi', 'name': 'Bisheriger Plan über Lagazuoi', 'orte': [['Pragser Wildsee'], ['Rif. Sennes'], ['Rif. Fanes'], ['Rif. Lagazuoi'], ['Cortina']],
     'folge': [0, 1, 2, 3, 4], 'titel': [None] * 5, 'alt': True}]

WALK = {'path', 'footway', 'track', 'steps', 'service', 'unclassified', 'residential', 'tertiary', 'secondary',
        'living_street', 'pedestrian', 'bridleway', 'cycleway', 'road', 'primary'}
PENALTY = {'path': 2.5, 'footway': 2.5, 'steps': 2.5, 'track': 3, 'bridleway': 3}   # Straßen: 5, Tour-Wege: 1 (nur bisheriger Plan)
def faktor(w):                                     # leichte Wege bevorzugen: T3 sechsfach, schwerer oder Klettersteig 60-fach
    f = {'path': 1, 'footway': 1, 'steps': 1, 'track': 1.1, 'bridleway': 1.1}.get(w['hw'], 1.8)
    t = SAC.index(w['sac']) + 1 if w['sac'] in SAC else 0
    return f * (60 if t > 3 or w['vf'] else 6 if t == 3 else 1)
SAC = ['hiking', 'mountain_hiking', 'demanding_mountain_hiking', 'alpine_hiking', 'demanding_alpine_hiking', 'difficult_alpine_hiking']

def dist(a, b):
    x = (b[0] - a[0]) * math.cos(math.radians((a[1] + b[1]) / 2)) * 111320
    return math.hypot(x, (b[1] - a[1]) * 110540)

def lese_osm(files):
    tour = set()
    class Rel(osmium.SimpleHandler):
        def relation(self, r):
            if r.id == RELATION: tour.update(m.ref for m in r.members if m.type == 'w')
    ways = {}
    inb = lambda lon, lat: BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]
    class Ways(osmium.SimpleHandler):
        def way(self, w):
            t = w.tags
            if t.get('highway') not in WALK or t.get('foot') == 'no': return
            if t.get('access') in ('private', 'no') and t.get('foot') not in ('yes', 'designated'): return
            try: cs = [(n.ref, n.lon, n.lat) for n in w.nodes]
            except osmium.InvalidLocationError: return
            if any(inb(c[1], c[2]) for c in cs):
                ways[w.id] = dict(hw=t.get('highway'), sac=t.get('sac_scale'), vf=t.get('via_ferrata_scale'), nodes=cs)
    for f in files:
        Rel().apply_file(f); Ways().apply_file(f, locations=True, idx='flex_mem')
    return tour, ways

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pbf', nargs='+'); ap.add_argument('--dem', nargs='+', required=True); ap.add_argument('-o', required=True)
    a = ap.parse_args()
    tour, ways = lese_osm(a.pbf)
    coord, adj = {}, {}
    for wid, w in ways.items():
        for (u, ux, uy), (v, vx, vy) in zip(w['nodes'], w['nodes'][1:]):
            coord[u], coord[v] = (ux, uy), (vx, vy)
            l = dist((ux, uy), (vx, vy))
            adj.setdefault(u, []).append((v, l, wid)); adj.setdefault(v, []).append((u, l, wid))
    kosten = {'alt': {i: 1.0 if i in tour else PENALTY.get(w['hw'], 5) for i, w in ways.items()}, 'neu': {i: faktor(w) for i, w in ways.items()}}
    snap = lambda p: min(coord, key=lambda k: dist(p, coord[k]))

    def weg(a_, b_, alt):
        f = kosten['alt' if alt else 'neu']; steil = 0 if alt else 4     # 1 Höhenmeter zählt wie 4 m Weg
        D, P, h = {a_: 0}, {}, [(0, a_)]
        while h:
            c, u = heapq.heappop(h)
            if u == b_: break
            if c > D[u]: continue
            for v, l, w in adj[u]:
                k = l * f[w] + (steil * abs(hn(v) - hn(u)) if steil else 0)
                if c + k < D.get(v, 1e18): D[v] = c + k; P[v] = (u, w); heapq.heappush(h, (c + k, v))
        out, ws = [b_], []
        while out[-1] != a_: u, w = P[out[-1]]; out.append(u); ws.append(w)
        return out[::-1], ws[::-1]

    dems = [rasterio.open(f) for f in a.dem]; arrs = [d.read(1) for d in dems]
    hcache = {}
    def hn(n):
        if n not in hcache: hcache[n] = hoehe(*coord[n])
        return hcache[n]
    def hoehe(lon, lat):
        for d, arr in zip(dems, arrs):
            l, b, r, t = d.bounds
            if l <= lon < r and b <= lat < t:
                y, x = d.index(lon, lat, op=float); y -= .5; x -= .5
                y0, x0 = int(y), int(x); fy, fx = y - y0, x - x0
                return float(arr[y0, x0] * (1 - fy) * (1 - fx) + arr[y0, x0 + 1] * (1 - fy) * fx + arr[y0 + 1, x0] * fy * (1 - fx) + arr[y0 + 1, x0 + 1] * fy * fx)
        raise ValueError('Kein DEM für %s, %s' % (lon, lat))

    feats = []
    for wps, extra in WEGE:
        nodes, wl = [], []
        for p, q in zip(wps, wps[1:]):
            n, w = weg(snap(PUNKTE[p]), snap(PUNKTE[q]), extra.get('alt')); nodes += n if not nodes else n[1:]; wl += w
        cs = [coord[n] for n in nodes]
        pts = [cs[0]]                                  # alle ~25 m ein Punkt
        for p, q in zip(cs, cs[1:]):
            k = max(1, int(dist(p, q) // 25))
            pts += [(p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k) for j in range(1, k + 1)]
        e = np.array([hoehe(*p) for p in pts])
        d = np.concatenate([[0], np.cumsum([dist(p, q) for p, q in zip(pts, pts[1:])])])
        es = np.convolve(np.pad(e, 2, mode='edge'), np.ones(5) / 5, 'valid')   # ~100 m glätten
        up = dn = 0; ref = es[0]
        for v in es[1:]:                               # Höhenmeter mit 10 m Schwelle gegen DEM-Rauschen
            if v - ref >= 10: up += v - ref; ref = v
            elif ref - v >= 10: dn += ref - v; ref = v
        km = d[-1] / 1000; hz = km / 4; vz = up / 300 + dn / 500
        zeit = max(hz, vz) + min(hz, vz) / 2           # DAV-Formel
        sacs = [ways[w]['sac'] for w in wl if ways[w].get('sac') in SAC]
        sacmax = 'T%d' % (SAC.index(max(sacs, key=SAC.index)) + 1) if sacs else None
        t3 = sum(dist(p, q) for p, q, w in zip(cs, cs[1:], wl) if ways[w]['sac'] in SAC[2:])
        idx = list(range(0, len(pts), 2))              # jeder zweite Punkt reicht für Karte und Profil
        if idx[-1] != len(pts) - 1: idx.append(len(pts) - 1)
        print(f'{" → ".join(wps)}: {km:.1f} km, ↑{up:.0f} ↓{dn:.0f} m, {zeit:.1f} h, {sacmax}, T3+ {t3:.0f} m')
        feats.append({'type': 'Feature', 'properties': {
            'start': wps[0], 'ziel': wps[-1], 'via': wps[1:-1],
            'km': round(km, 1), 'up': int(round(up, -1)), 'down': int(round(dn, -1)), 'time': round(zeit, 2), 'sac': sacmax, 't3': int(round(t3, -1)), **extra,
            'profil': [[int(round(d[i])), int(round(es[i]))] for i in idx]},
            'geometry': {'type': 'LineString', 'coordinates': [[round(pts[i][0], 5), round(pts[i][1], 5)] for i in idx]}})
    feats += [{'type': 'Feature', 'properties': {'name': k, 'punkt': True}, 'geometry': {'type': 'Point', 'coordinates': list(v)}}
              for k, v in PUNKTE.items()]
    with open(a.o, 'w', encoding='utf-8') as fh:
        json.dump({'type': 'FeatureCollection', 'touren': TOUREN, 'features': feats}, fh, ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    main()
