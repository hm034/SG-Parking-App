"""Build carparks.json from data.gov.sg HDB Carpark Information (SVY21 -> WGS84).
Usage: python3 tools/build_carparks.py info.json > carparks.json"""
import json, math, sys

# SVY21 projection constants (SLA)
a, f = 6378137.0, 1 / 298.257223563
oLat, oLon, oN, oE, k = 1.366666, 103.833333, 38744.572, 28001.642, 1.0
b = a * (1 - f); e2 = 2 * f - f * f; e4, e6 = e2**2, e2**3
A0 = 1 - e2/4 - 3*e4/64 - 5*e6/256; A2 = 3/8*(e2 + e4/4 + 15*e6/128)
A4 = 15/256*(e4 + 3*e6/4); A6 = 35*e6/3072

def M(lat):
    return a*(A0*lat - A2*math.sin(2*lat) + A4*math.sin(4*lat) - A6*math.sin(6*lat))

def svy21_to_wgs84(N, E):
    Nd = N - oN; Mo = M(math.radians(oLat)); Mp = Mo + Nd/k
    n = (a - b)/(a + b); G = a*(1-n)*(1-n*n)*(1 + 9*n*n/4 + 225*n**4/64)*(math.pi/180)
    s = Mp/G
    lp = math.radians(s) + (3*n/2 - 27*n**3/32)*math.sin(2*math.radians(s)) + (21*n*n/16 - 55*n**4/32)*math.sin(4*math.radians(s)) + (151*n**3/96)*math.sin(6*math.radians(s)) + (1097*n**4/512)*math.sin(8*math.radians(s))
    sl = math.sin(lp); rho = a*(1-e2)/(1-e2*sl*sl)**1.5; v = a/math.sqrt(1-e2*sl*sl)
    psi = v/rho; t = math.tan(lp); Ed = E - oE; x = Ed/(k*v)
    lat = lp - (t/(k*rho))*(x*Ed/2) + (t/(k*rho))*(Ed*x**3/24)*(-4*psi*psi + 9*psi*(1-t*t) + 12*t*t) \
        - (t/(k*rho))*(Ed*x**5/720)*(8*psi**4*(11-24*t*t) - 12*psi**3*(21-71*t*t) + 15*psi*psi*(15-98*t*t+15*t**4) + 180*psi*(5*t*t-3*t**4) + 360*t**4) \
        + (t/(k*rho))*(Ed*x**7/40320)*(1385 - 3633*t*t + 4095*t**4 + 1575*t**6)
    sec = 1/math.cos(lp)
    lon = math.radians(oLon) + x*sec - x**3*sec/6*(psi + 2*t*t) + x**5*sec/120*(-4*psi**3*(1-6*t*t) + psi*psi*(9-68*t*t) + 72*psi*t*t + 24*t**4) \
        - x**7*sec/5040*(61 + 662*t*t + 1320*t**4 + 720*t**6)
    return math.degrees(lat), math.degrees(lon)

# Known point: SLA sample — ACB (Albert Centre) should land near 1.3016, 103.8547
la, lo = svy21_to_wgs84(31490.4942, 30314.7936)
assert abs(la - 1.3016) < 0.002 and abs(lo - 103.8547) < 0.002, (la, lo)

recs = json.load(open(sys.argv[1]))['result']['records']
out = []
for r in recs:
    la, lo = svy21_to_wgs84(float(r['y_coord']), float(r['x_coord']))
    out.append([r['car_park_no'], r['address'].title(), round(la, 6), round(lo, 6),
                r['short_term_parking'], r['free_parking'], r['night_parking'], r['gantry_height'], r['car_park_type'].title()])
json.dump(out, sys.stdout, separators=(',', ':'))
