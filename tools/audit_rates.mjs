// Prints every mall/hotel/attraction carpark's estimated cost for 4 typical stays, next to the rate text used.
// Usage: node tools/audit_rates.mjs > rates_audit.csv
import fs from 'fs';
import { dayText, estimateRates } from '../rates.js';
const rows = JSON.parse(fs.readFileSync(new URL('../others.json', import.meta.url))).filter(x => x.k === 'mall');
const cases = [['Thu 10am 2h', new Date(2026, 11, 3, 10), 120], ['Thu 7pm 2h', new Date(2026, 11, 3, 19), 120],
               ['Sat 2pm 3h', new Date(2026, 11, 5, 14), 180], ['Sun 11am 2h', new Date(2026, 11, 6, 11), 120]];
const q = s => `"${String(s).replace(/"/g, '""')}"`;
console.log(['carpark', ...cases.flatMap(([n]) => [n, n + ' rate text'])].map(q).join(','));
for (const r of rows) console.log([r.addr, ...cases.flatMap(([, d, m]) => { const v = estimateRates(r.rates, d, m); return [v == null ? 'see rates' : v.toFixed(2), dayText(r.rates, d)]; })].map(q).join(','));
