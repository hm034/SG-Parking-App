"""Geocode tools/free_places.json with OpenStreetMap Nominatim into tools/free_geo.json (1 request/second)."""
import json, time, urllib.error, urllib.parse, urllib.request, os
places = json.load(open('tools/free_places.json'))
out = json.load(open('tools/free_geo.json')) if os.path.exists('tools/free_geo.json') else {}
for p in places:
    if out.get(p['name']): continue
    for q in (p['q'], p['name'] + ', Singapore'):
        url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'countrycodes': 'sg', 'format': 'jsonv2', 'limit': 1})
        for attempt in range(3):  # Nominatim sometimes answers 503 under load
            try:
                res = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'sg-carpark-finder-build/1.0'}), timeout=30)); break
            except urllib.error.HTTPError:
                time.sleep(5)
        else:
            res = []
        time.sleep(1.1)
        if res: out[p['name']] = [float(res[0]['lat']), float(res[0]['lon']), res[0]['display_name']]; break
    else: out[p['name']] = None
    json.dump(out, open('tools/free_geo.json', 'w'), indent=0)
print(sum(1 for v in out.values() if v), 'of', len(places))
