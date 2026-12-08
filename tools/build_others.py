"""Build others.json: mall/hotel/attraction carparks (rates only) and URA carparks.
Usage: python3 tools/build_others.py malls.json geo_cache.json ura_parking_places.geojson > others.json
- malls.json: rows scraped from LTA OneMotoring parking_rates.1-8.html: [{carpark, category, wk1, wk2, sat, sun}]
- geo_cache.json: {carpark name: [lat, lng, display_name] | null} from OpenStreetMap Nominatim
- ura geojson: data.gov.sg d_9bf8620ecfdc8a5f8f77e3f02160af5c (URA parking places)"""
import json, re, sys

malls = json.load(open(sys.argv[1]))
geo = json.load(open(sys.argv[2]))
ura = json.load(open(sys.argv[3]))['features']
import os
here = os.path.dirname(os.path.abspath(__file__))
# Carparks missing from OneMotoring, with rates from the first web source found (tools/web_rates.json, e.g. safra.sg).
for r in json.load(open(os.path.join(here, 'web_rates.json'))):
    malls.append(r)
    geo[r['carpark']] = [r['lat'], r['lng']]
inside_sg = lambda la, lo: 1.15 < la < 1.48 and 103.6 < lo < 104.1
# shortcut: city centre approximated by a box around the CBD/Orchard/Bugis, swap for URA's Central Area polygon if precision matters
central = lambda la, lo: 1.270 < la < 1.310 and 103.830 < lo < 103.865

# Places whose OneMotoring entry has no rate: first web result with a rate, or dropped when it has no carpark of its own.
WEB_RATES = {'Haw Par Villa': '7.30am-10.30pm: $5.00 per entry (motorist.sg)'}
# Same meaning as the listed text, rewritten so rates.js can read it.
REWRITE = {'IMM Building': {'wk1': '$1.20 for 1st 2 hr (1st hr free, 2nd hr $1.20, first entry only); $0.40 for sub. 15min', 'wk2': '-',
                            'sat': '$1.20 for 1st hr (first entry only); $0.40 for sub. 15min', 'sun': 'Same as Saturday'}}
NO_OWN_CARPARK = {"Children's Museum Singapore (formerly Singapore Philatelic Museum)", 'Chinatown Heritage Centre', 'The Arts House (Park at New Parliament House)'}
for r in malls:
    if r['carpark'] in WEB_RATES:
        r.update(wk1=WEB_RATES[r['carpark']], wk2='-', sat='Same as weekdays', sun='Same as weekdays')
for r in malls:
    r.update(REWRITE.get(r['carpark'], {}))
malls = [r for r in malls if r['carpark'] not in NO_OWN_CARPARK]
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
# Free parking from web guides (tools/free_places.json, located into tools/free_geo.json by geocode_free.py).
# A free spot that is a mall we already list becomes a note on that mall; others are their own "free" entries.
import math
free = json.load(open(os.path.join(here, 'free_places.json')))
fgeo = json.load(open(os.path.join(here, 'free_geo.json')))
dist = lambda a, b: math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111)
key = lambda n: re.sub(r'[^a-z0-9]', '', n.lower().split('(')[0])
for f in free:
    g = fgeo.get(f['name'])
    if not g or not inside_sg(g[0], g[1]):
        continue
    mall = next((o for o in out if o['k'] == 'mall' and dist((o['lat'], o['lng']), g) < 0.4
                 and (key(o['addr'])[:6] == key(f['name'])[:6])), None)
    if mall:
        mall['freeNote'] = f['free']
        continue
    all_day = bool(re.search(r'daily,? (24 hours|all day)', f['free'], re.I)) and not re.search(r'spend|purchase|member|visitor', f['free'], re.I)
    out.append({'k': 'free', 'no': 'F%d' % len(out), 'addr': f['name'], 'lat': round(g[0], 6), 'lng': round(g[1], 6),
                'type': 'Free parking', 'free': f['free'], 'src': f['src'], 'allDay': all_day})
# Every other carpark on OpenStreetMap (tools/osm_carparks.json from osm_carparks.py), skipping ones we already list.
hdb = json.load(open(os.path.join(here, '..', 'carparks.json')))
cell = lambda la, lo: (round(la * 300), round(lo * 300))  # ~370 m buckets for the near-duplicate check
grid = {}
for la, lo in [(r[2], r[3]) for r in hdb] + [(o['lat'], o['lng']) for o in out]:
    grid.setdefault(cell(la, lo), []).append((la, lo))
def known(la, lo, r=0.07):
    i, j = cell(la, lo)
    return any(dist(p, (la, lo)) < r for di in (-1, 0, 1) for dj in (-1, 0, 1) for p in grid.get((i + di, j + dj), []))
for o in json.load(open(os.path.join(here, 'osm_carparks.json'))):
    if o.get('access') in ('private', 'no') or not inside_sg(o['lat'], o['lng']) or known(o['lat'], o['lng']):
        continue
    street = o.get('parking') in ('street_side', 'lane', 'on_kerb')
    name = o['name'] or (f"{'Roadside parking' if street else 'Carpark'}{', ' + o['place'] if o['place'] else ''}{', ' + o['road'] if o['road'] else ''}" if o['place'] or o['road'] else f"Carpark, {o['area'] or 'unnamed'}")
    out.append({'k': 'osm', 'no': 'O' + o['id'], 'addr': name, 'lat': round(o['lat'], 6), 'lng': round(o['lng'], 6), 'type': 'OpenStreetMap',
                **{k: o[k] for k in ('fee', 'charge', 'capacity') if k in o}})
    grid.setdefault(cell(o['lat'], o['lng']), []).append((o['lat'], o['lng']))
json.dump(out, sys.stdout, separators=(',', ':'))
print(f"{sum(o['k'] == 'mall' for o in out)} malls ({sum('freeNote' in o for o in out)} with free periods), {sum(o['k'] == 'ura' for o in out)} URA, {sum(o['k'] == 'free' for o in out)} free spots, {sum(o['k'] == 'osm' for o in out)} OpenStreetMap", file=sys.stderr)
