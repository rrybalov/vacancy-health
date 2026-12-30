"""Builds public/map/streets.json: every named street in and around Allegheny County, with house-number anchors,
so the board can place a typed address without sending it to a geocoding company.
Run in the folder holding streets.parquet, addr.parquet and pl.parquet (see overture-download.py):
  python build-addresses.py <output file>
Format: {cities: {zip: city}, streets: [[street, zip, [house number, lat, lng, ...]], ...]}. Coordinates are degrees x 10,000. A house number of 0 marks
a street we know only by its middle."""
import collections as C, json, math, re, sys
import numpy as np, pyarrow.parquet as pq, shapely, shapely.ops

BOX = (-80.40, 40.17, -79.66, 40.70)
inside = lambda x, y: BOX[0] < x < BOX[2] and BOX[1] < y < BOX[3]
km = lambda a, b: math.hypot((a[0] - b[0]) * 84.6, (a[1] - b[1]) * 111)
SHORT = dict(street='st', avenue='ave', road='rd', boulevard='blvd', drive='dr', lane='ln', place='pl', highway='hwy', extension='ext',
             court='ct', circle='cir', terrace='ter', square='sq', parkway='pkwy', west='w', east='e', north='n', south='s', saint='st',
             first='1st', second='2nd', third='3rd', fourth='4th', fifth='5th', sixth='6th', seventh='7th', eighth='8th', ninth='9th', tenth='10th')
def norm(s):  # Keep in step with normalize() in src/lib/address.ts.
    s = re.sub(r"[.'’,]", '', (s or '').lower())
    return ' '.join(SHORT.get(w, w) for w in s.split())

points = []  # (zip, house number, street, x, y)
a = pq.read_table('addr.parquet').to_pydict()
for num, st, pc, b in zip(a['number'], a['street'], a['postcode'], a['bbox']):
    if inside(b['xmin'], b['ymin']) and re.fullmatch(r'\d+', num or ''): points.append(((pc or '')[:5], int(num), st, b['xmin'], b['ymin']))
for q in pq.read_table('pl.parquet').to_pylist():
    x, y = q['bbox']['xmin'], q['bbox']['ymin']
    if not inside(x, y): continue
    for ad in q['addresses'] or []:
        m = re.match(r'(\d+)(?:-\d+)? (.+?)(?:,| ste\b| suite\b| fl\b| unit\b| apt\b| rm\b| #|$)', ad['freeform'] or '', re.I)
        pc = (ad['postcode'] or '')[:5]
        if m and re.fullmatch(r'1[56]\d{3}', pc): points.append((pc, int(m[1]), m[2], x, y))

zipped = [p for p in points if re.fullmatch(r'1[56]\d{3}', p[0])]
tree = shapely.STRtree(shapely.points([(p[3], p[4]) for p in zipped]))
def zip_at(x, y):
    near = tree.query_nearest(shapely.Point(x, y), max_distance=0.05, all_matches=False)
    if not len(near): return ''
    return zipped[near[0]][0]

roads = pq.read_table('streets.parquet').to_pydict()
name, shape = {}, C.defaultdict(list)
for n, g, cls in zip(roads['names'], roads['geometry'], roads['class']):
    label = (n or {}).get('primary')
    if not label or cls in ('footway', 'steps', 'path', 'cycleway', 'motorway', 'track', 'bridleway'): continue
    line = shapely.from_wkb(g); mid = line.interpolate(0.5, normalized=True)
    if not inside(mid.x, mid.y): continue
    z = zip_at(mid.x, mid.y)
    if z: name.setdefault(norm(label), label); shape[norm(label), z].append(line)

numbers = C.defaultdict(list)
for z, num, st, x, y in points:
    key = norm(st); z = z or zip_at(x, y)
    if (key, z) in shape:
        # Listings are sometimes pinned to the wrong place, so a point must sit near the street it names.
        if min(l.distance(shapely.Point(x, y)) for l in shape[key, z]) < 0.0022: numbers[key, z].append((num, x, y))

def thin(pts, tol=0.09):
    """Drops anchors that a straight line between their neighbors already predicts to within 90 meters."""
    if len(pts) < 3: return pts
    (n0, *a), (n1, *b) = pts[0], pts[-1]
    guess = lambda p: [a[i] + (b[i] - a[i]) * (p[0] - n0) / max(1, n1 - n0) for i in (0, 1)]
    far, i = max((km(guess(p), p[1:]), i) for i, p in enumerate(pts[1:-1], 1))
    return [pts[0], pts[-1]] if far <= tol else thin(pts[:i + 1], tol)[:-1] + thin(pts[i:], tol)

out = []
for (key, z), lines in shape.items():
    by = C.defaultdict(list)
    for num, x, y in numbers.get((key, z), []): by[num].append((x, y))
    pts = [(num, float(np.median([p[0] for p in v])), float(np.median([p[1] for p in v]))) for num, v in sorted(by.items())]
    if not pts:
        long = max(lines, key=lambda l: l.length); whole = shapely.union_all(lines)
        c = whole.interpolate(0.5, normalized=True) if whole.geom_type == 'LineString' else shapely.ops.nearest_points(whole, whole.centroid)[0]
        pts = [(0, c.x, c.y)]
    out.append([name[key], z, [v for n, x, y in thin(pts) for v in (n, round(y * 1e4), round(x * 1e4))]])
out.sort()
# A street on a ZIP border shows up twice. Drop an unnumbered copy that sits on top of another one.
seen = C.defaultdict(list); keep = []
for r in sorted(out, key=lambda r: r[2][0] == 0):
    spots = [(r[2][i + 2] / 1e4, r[2][i + 1] / 1e4) for i in range(0, len(r[2]), 3)]
    if r[2][0] == 0 and any(km(spots[0], s) < 0.7 for s in seen[r[0]]): continue
    seen[r[0]] += spots; keep.append(r)
out = sorted(keep)
towns = C.defaultdict(C.Counter)
for q in pq.read_table('pl.parquet').to_pylist():
    for ad in q['addresses'] or []:
        if ad['locality']: towns[(ad['postcode'] or '')[:5]][ad['locality'].title()] += 1
cities = {z: towns[z].most_common(1)[0][0] for z in sorted({r[1] for r in out}) if towns[z]}
with open(sys.argv[1], 'w') as f: f.write('{"cities":' + json.dumps(cities, separators=(',', ':')) + ',\n"streets":[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in out) + '\n]}\n')
print(len(out), 'streets,', sum(r[2][0] > 0 for r in out), 'with house numbers')
