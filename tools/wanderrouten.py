# Sammelt die Wanderrouten (OSM-Relationen route=hiking/foot) und schreibt je Weg ein GeoJSON-Feature
# mit den Routennummern, die über diesen Weg laufen.
# Aufruf: python3 wanderrouten.py region.osm.pbf routen.geojson
import sys, json, osmium

src, out = sys.argv[1], sys.argv[2]
NET_RANK = {'iwn': 4, 'nwn': 3, 'rwn': 2, 'lwn': 1}

class Rels(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.ways = {}  # way_id -> {ref: rank}
    def relation(self, r):
        t = r.tags
        if t.get('type') != 'route' or t.get('route') not in ('hiking', 'foot'):
            return
        ref = (t.get('ref') or '').strip()
        if not ref or len(ref) > 12:
            return
        rank = NET_RANK.get(t.get('network', ''), 0)
        for m in r.members:
            if m.type == 'w':
                d = self.ways.setdefault(m.ref, {})
                d[ref] = max(d.get(ref, 0), rank)

rels = Rels()
rels.apply_file(src)

class Ways(osmium.SimpleHandler):
    def __init__(self, wanted, fh):
        super().__init__()
        self.wanted, self.fh, self.n = wanted, fh, 0
    def way(self, w):
        refs = self.wanted.get(w.id)
        if not refs:
            return
        try:
            coords = [[round(n.lon, 6), round(n.lat, 6)] for n in w.nodes]
        except osmium.InvalidLocationError:
            return
        if len(coords) < 2:
            return
        order = sorted(refs, key=lambda r: (-refs[r], len(r), r))
        f = {'type': 'Feature', 'geometry': {'type': 'LineString', 'coordinates': coords},
             'properties': {'refs': ' · '.join(order[:4]), 'rank': max(refs.values())}}
        self.fh.write(('' if self.n == 0 else ',\n') + json.dumps(f, ensure_ascii=False))
        self.n += 1

with open(out, 'w', encoding='utf-8') as fh:
    fh.write('{"type":"FeatureCollection","features":[\n')
    h = Ways(rels.ways, fh)
    h.apply_file(src, locations=True)
    fh.write('\n]}\n')
print(f'{len(rels.ways)} Wege in Routen, {h.n} geschrieben')
