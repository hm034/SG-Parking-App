"""Fetch every OpenStreetMap carpark (amenity=parking) in Singapore through Nominatim.
Usage: python3 tools/osm_carparks.py > tools/osm_carparks.json
Splits the island into boxes and quarters any box that returns a full page, 1 request a second (Nominatim policy)."""
import json, sys, time, urllib.request, urllib.parse

UA = {'User-Agent': 'sg-carpark-finder-build/1.0'}
PAGE = 40


def get(box):
    w, s, e, n = box
    q = urllib.parse.urlencode({'q': '[parking]', 'format': 'jsonv2', 'limit': PAGE, 'bounded': 1, 'addressdetails': 1,
                                'extratags': 1, 'viewbox': f'{w},{n},{e},{s}'})
    for i in range(4):
        try:
            time.sleep(1.1)
            return json.load(urllib.request.urlopen(urllib.request.Request('https://nominatim.openstreetmap.org/search?' + q, headers=UA), timeout=60))
        except Exception as ex:
            print('retry', box, ex, file=sys.stderr)
            time.sleep(5 * (i + 1))
    return []


seen, todo = {}, []
step = 0.05
la = 1.15
while la < 1.48:
    lo = 103.6
    while lo < 104.1:
        todo.append((round(lo, 5), round(la, 5), round(lo + step, 5), round(la + step, 5)))
        lo += step
    la += step
while todo:
    box = todo.pop()
    rows = [r for r in get(box) if r.get('type') == 'parking']
    for r in rows:
        seen[r['osm_type'] + str(r['osm_id'])] = r
    if len(rows) >= PAGE - 5 and box[2] - box[0] > 0.0015:  # a full page may hide more: split
        w, s, e, n = box
        mx, my = (w + e) / 2, (s + n) / 2
        todo += [(w, s, mx, my), (mx, s, e, my), (w, my, mx, n), (mx, my, e, n)]
    print(len(todo), 'boxes left,', len(seen), 'carparks', file=sys.stderr)
out = []
for r in seen.values():
    a, x = r.get('address') or {}, r.get('extratags') or {}
    out.append({'id': r['osm_type'][0] + str(r['osm_id']), 'name': r.get('name') or '', 'lat': float(r['lat']), 'lng': float(r['lon']),
                'road': a.get('road', ''), 'place': a.get('building') or a.get('amenity') or a.get('shop') or a.get('leisure') or '',
                'area': a.get('suburb') or a.get('quarter') or a.get('neighbourhood') or '',
                **{k: x[k] for k in ('fee', 'charge', 'access', 'parking', 'capacity', 'operator') if k in x}})
json.dump(out, sys.stdout, separators=(',', ':'))
