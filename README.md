# SG Carpark Finder

Phone web app: pick a destination (or your location) in Singapore, see nearby HDB carparks with live free lots, estimated cost for your stay, and a "best pick" weighing walking distance (45%), price (35%) and lots left (20%).

- Live lots: data.gov.sg `transport/carpark-availability` (no key).
- Carpark list: data.gov.sg HDB Carpark Information, converted from SVY21 by `tools/build_carparks.py` into `carparks.json`.
- Costs: `cost.js`, estimates from HDB's published car rates; `node cost.test.mjs` checks them.
- Mall, hotel, office and attraction rates (no live lots): LTA OneMotoring "Parking Rates" pages (updated April 2026; saved in `tools/onemotoring_rates.json`), located with OpenStreetMap (`tools/geo_cache.json`), built by `tools/build_others.py` into `others.json`. `rates.js` turns the rate text into a rough cost; `node rates.test.mjs` checks it.
- Carparks missing from OneMotoring, with rates from the first web source found: `tools/web_rates.json` (the 7 SAFRA clubs, public rates from safra.sg, from 1 June 2026).
- Every other carpark on OpenStreetMap (`amenity=parking`, fetched through Nominatim by `tools/osm_carparks.py` into `tools/osm_carparks.json`). Ones already listed above are skipped. Most have no published rate, so the app shows a "Look up rates" web-search link; an OSM `fee=no` tag shows as free.
- URA carparks (no live lots): data.gov.sg URA parking places, same build script.
- Free parking spots: `tools/free_places.json`, collected from thesmartlocal.com and motorist.sg free-parking guides, located with `tools/geocode_free.py`.
- Place search: OpenStreetMap Nominatim (Search button) and Photon (suggestions as you type), plus the app's own carpark names.

Static files only; served by GitHub Pages (Settings > Pages > Deploy from branch `main`, folder `/`). On iPhone, open in Safari, Share, Add to Home Screen.
