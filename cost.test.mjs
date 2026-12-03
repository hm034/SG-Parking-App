import assert from 'node:assert/strict';
import { estCost } from './cost.js';
const wed = h => new Date(2026, 11, 2, h, 0), sun = h => new Date(2026, 11, 6, h, 0);
const hdb = { no: 'ACM', free: 'SUN & PH FR 7AM-10.30PM' }, cbd = { no: 'ACB', free: 'NO' };
assert.equal(estCost(hdb, wed(10), 10), 0);          // grace period
assert.equal(estCost(hdb, wed(10), 120), 2.4);       // 4 x $0.60
assert.equal(estCost(cbd, wed(10), 120), 4.8);       // central peak
assert.equal(estCost(cbd, wed(16), 120), 3.6);       // 1h peak + 1h off-peak
assert.equal(estCost(hdb, wed(7), 15 * 60), 12);     // day cap
assert.equal(estCost(hdb, wed(0), 6 * 60), 5);       // night cap (HDB example: $5 not $7.20)
assert.equal(estCost(hdb, sun(10), 180), 0);         // Sunday free
assert.equal(estCost(cbd, sun(10), 60), 1.2);        // central, not free, Sunday off-peak rate
console.log('cost tests ok');
