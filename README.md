# SG Carpark Finder

Phone web app: pick a destination (or your location) in Singapore, see nearby HDB carparks with live free lots, estimated cost for your stay, and a "best pick" weighing walking distance (45%), price (35%) and lots left (20%).

- Live lots: data.gov.sg `transport/carpark-availability` (no key).
- Carpark list: data.gov.sg HDB Carpark Information, converted from SVY21 by `tools/build_carparks.py` into `carparks.json`.
- Costs: `cost.js`, estimates from HDB's published car rates; `node cost.test.mjs` checks them.
- Place search: OpenStreetMap Nominatim.

Static files only; served by GitHub Pages. On iPhone, open in Safari, Share, Add to Home Screen.
