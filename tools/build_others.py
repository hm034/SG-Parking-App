"""Build others.json: mall/hotel/attraction carparks (rates only) and URA carparks.
Usage: python3 tools/build_others.py malls.json geo_cache.json ura_parking_places.geojson > others.json
- malls.json: rows scraped from LTA OneMotoring parking_rates.1-8.html: [{carpark, category, wk1, wk2, sat, sun}]
- geo_cache.json: {carpark name: [lat, lng, display_name] | null} from OpenStreetMap Nominatim
- ura geojson: data.gov.sg d_9bf8620ecfdc8a5f8f77e3f02160af5c (URA parking places)"""
import json, re, sys

malls = json.load(open(sys.argv[1]))
geo = json.load(open(sys.argv[2]))
ura = json.load(open(sys.argv[3]))['features']
inside_sg = lambda la, lo: 1.15 < la < 1.48 and 103.6 < lo < 104.1
# shortcut: city centre approximated by a box around the CBD/Orchard/Bugis, swap for URA's Central Area polygon if precision matters
central = lambda la, lo: 1.270 < la < 1.310 and 103.830 < lo < 103.865

out, seen = [], set()
for r in malls:
    g = geo.get(r['carpark'])
    if r['carpark'] in seen:  # hotels are listed under both their area and "Hotels"
        continue
    seen.add(r['carpark'])
    if not g or not inside_sg(g[0], g[1]) or re.search(r'not in use|currently closed|no entry', r['wk1'], re.I):
        continue
    out.append({'k': 'mall', 'no': 'M%d' % len(out), 'addr': r['carpark'], 'lat': round(g[0], 6), 'lng': round(g[1], 6),
                'type': r['category'], 'rates': {k: r[k] for k in ('wk1', 'wk2', 'sat', 'sun')}})
for f in ura:
    p = f['properties']
    if not p.get('NO_CAR'):
        continue
    lo, la = f['geometry']['coordinates'][:2]
    out.append({'k': 'ura', 'no': 'U' + p['PP_CODE'], 'addr': p['PARKING_PL'].title(), 'lat': round(la, 6), 'lng': round(lo, 6),
                'type': 'URA carpark', 'lotsTotal': p['NO_CAR'], 'central': central(la, lo)})
json.dump(out, sys.stdout, separators=(',', ':'))
print(f"{sum(o['k'] == 'mall' for o in out)} malls, {sum(o['k'] == 'ura' for o in out)} URA", file=sys.stderr)
