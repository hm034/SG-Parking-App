import assert from 'node:assert/strict';
import { parseRule, ruleCost, dayText, estimateRates } from './rates.js';
const c = (t, m) => ruleCost(parseRule(t), m);
assert.equal(c('6am-5pm: $2.40 for 1st hr; $1.20 for sub. ½ hr', 120), 4.8);
assert.equal(c('8am-5pm: $1.07 for 1st hr; $0.37 for sub. 10mins', 90), 2.18);
assert.equal(c('Daily: $1.20 for 1st hr or part thereof, $0.30 for sub. 15 mins or part thereof.', 120), 2.4);
assert.equal(c('8am-6pm: $2.20 per hr', 150), 6.6);
assert.equal(c('8am-6pm: $1.80 per ½ hr or part thereof.', 60), 3.6);
assert.equal(c('$0.018 /min', 100), 1.8);
assert.equal(c('7am-1am: $1 per entry', 300), 1);
assert.equal(c('1st hr: $1.20;  2nd hr: $0.70 per ½ hr; 3rd hr onwards: $1 per ½ hr', 120), 2.6);
assert.equal(c('Mon-Thu: 7am-7pm: $7 for 1st hr; $1 for sub. ½ hr or part thereof. (Max: $28 per 24 hrs)', 1200), 28);
assert.equal(parseRule('Carpark not in use'), null);
const row = { wk1: 'A', wk2: '-', sat: 'Same as wkdays', sun: 'Same as Saturday' };
assert.equal(dayText(row, 0), 'A');
assert.equal(dayText({ ...row, sat: 'S' }, 0), 'S');
console.log('rates tests ok');
assert.equal(c('7am-5pm: $1 for ½ hr', 60), 2);
assert.equal(c('Daily: 1st hr: Free; $2 for sub. hr', 120), 2);
assert.equal(c('$1.20 for 1st hr or part thereof; $0.70 for sub ½ hr or part thereof.', 120), 2.6);
assert.equal(c('7am-5pm: $2 for 1st hr; $1.50 sub. ½ hr', 90), 3.5);
assert.equal(c('Free daily', 90), 0);
console.log('more ok');
// OneMotoring phrasings
assert.equal(c('7.00am-10.30pm: 60¢ per 30min (capped at $5.00 for 10.30pm-7.00am)', 60), 1.2);
assert.equal(c('$1.64 for the first 1 hour; $0.41 for sub. 15min', 90), 1.64 + 0.82);
assert.equal(c('6.30am-10.00pm: $2.80 per 1st hr; $1.40 for sub. 30min', 120), 5.6);
assert.equal(c('8.00am-5.59pm: $3.50 for 1st hr; $1.75 for next sub.sequent 30min', 90), 5.25);
assert.equal(c('7.00am-6.00pm: $1.80 for 1st hr, sub 30min at $1.20.', 120), 4.2);
assert.equal(c('12.00am-5.59pm: $3.03 half hourly', 60), 6.06);
assert.equal(c('7.00am-5.59pm: $3.20 every 30 min', 60), 6.4);
assert.equal(c('7.00am-7.00pm: $3 for 1st hour; sub. $2/hour (capped at $10/entry)', 600), 10);
assert.equal(c('Daily 7.00am-11.00pm: free', 600), 0);
assert.equal(c('8.00am-5:59am: $1.80 every 60 min or part thereof.', 90), 3.6);
assert.equal(dayText({ wk1: 'DAY', wk2: 'EVE', sat: '-', sun: '-' }, 3), 'DAY; EVE');
console.log('onemotoring ok');
assert.equal(c('12.00am-5.59pm: $2.73 for 1st hr; $0.68 for sub. 15 minutes', 90), 2.73 + 1.36);
assert.equal(c('7.01am-5.00pm: $1.96 (with 9% GST) for every 30min or part thereof.', 60), 3.92);
assert.equal(c('7.00am-6.59am (next morning): 1st hour @ $1.60, $0.55 for subsequent 15 min or part thereof', 75), 2.15);
assert.equal(c('6.00am-6.00pm: For 1st hr or part thereof $1.40; $1.00 sub. 30min or part thereof', 90), 2.4);
assert.equal(c('7.00am -10.00pm: 1st hr at $1.60; $0.80 every sub. 30min or part thereof', 90), 2.4);
assert.equal(c('6.00am-5.00pm: $2.44 per hr; $1.22 per sub. ½ hr', 90), 3.66);
assert.equal(c('7.00am-5.00pm: $2.45 per 30 min block', 60), 4.9);
console.log('web-gap ok');
assert.equal(c('Monday to Thursday 5.00pm-11.59pm: $3.05 per entry; 12.00am-7.59am $1.09 per hr or part thereof', 120), 3.05);
console.log('entry-first ok');

// Time bands (Thu 3 Dec 2026, Sat 5, Sun 6)
const at = (d, h, mi = 0) => new Date(2026, 11, d, h, mi);
const hl = { wk1: '7.00am-5.59pm: $3.00 per 30min', wk2: '6.00pm-6.59am next day: $2.00 per hr', sat: '7.00am-12.59pm: $3.00 per 30min; 1.00pm-6.59am: $2.00 per hr', sun: '7.00am-6.59am next day: $2.00 per hr' };
assert.equal(estimateRates(hl, at(3, 10), 120), 12);          // 4 x $3
assert.equal(estimateRates(hl, at(3, 17), 120), 6 + 2);       // 1h day + 1h evening
assert.equal(estimateRates(hl, at(5, 12), 120), 6 + 2);       // Sat: 1h at $3/30min, then $2/hr
assert.equal(estimateRates(hl, at(6, 14), 150), 6);           // Sun: 3 started hours
const cp = { wk1: '11.00am-5.59pm: $2.45 for 1st hr, $0.55 for sub 15 min.', wk2: '6.00pm-10.59pm: $3.45 per entry.', sat: 'Sat-Mon 11.00am-10.59am: $2.20 for 1st 2 hr, $0.55 for sub 15 min.', sun: 'Same as Saturday' };
assert.equal(estimateRates(cp, at(3, 12), 120), 2.45 + 4 * 0.55);
assert.equal(estimateRates(cp, at(3, 19), 120), 3.45);
assert.equal(estimateRates(cp, at(5, 12), 180), 2.2 + 4 * 0.55);
const tp = { wk1: '7am-6pm: $0.50 per ½ hr', wk2: '6pm-1am: $1 per entry; Aft 10.30pm: $2 per entry', sat: 'Same as wkdays', sun: '-' };
assert.equal(estimateRates(tp, at(3, 23), 60), 2);            // after 10.30pm band wins
assert.equal(estimateRates(tp, at(3, 17), 120), 1 + 1);       // 1h day ($1) + evening entry ($1)
console.log('bands ok');
assert.equal(c('12.00am-11:59pm: $6.50 for 1st hr; $1.10 for ½ hr or part thereof.', 120), 8.7);
assert.equal(c('6.01pm-12.00am: $3.27 per parking session.', 120), 3.27);
assert.equal(c('6.00pm-1.59am: $3.49/entry', 120), 3.49);
assert.equal(c('7am-6pm: $1 for ½ hr', 60), 2);
console.log('sample fixes ok');
assert.equal(c('6.00am-5.59pm: $2.50 for 1st hr; $1.60 per 30min.', 120), 5.7);
assert.equal(c('6.00am-5.59pm: $1.35 for 1st hr; $0.90/30min', 120), 3.15);
assert.equal(c('Daily: $1.80 for 1st hr, $1.80 for 2nd hr; $1.50 for sub. 30 min or part thereof', 120), 3.6);
assert.equal(estimateRates({ wk1: '6.00am-5.59pm: $3.00 per 30 min', wk2: '6.00pm-5.590am (next day): $3.50 per entry.', sat: '-', sun: '-' }, at(3, 19), 120), 3.5);
console.log('sample 2 fixes ok');
assert.equal(c('8.00am-5.00pm: $2.35 for 1st hr $1.07 for sub 30min or part thereof', 120), 4.49);
assert.equal(c('Friday to Sunday 7.00am-7.00am: $3.27.00 for 1st hr; $1.64 for sub. 30min', 120), 6.55);
assert.equal(c('$6.00 for 1st two hours and $2.00 for sub. 30min or part thereof', 180), 10);
assert.equal(c('6.00am-6.00am next day: $2.10 1st 2 hr; $1.20 per sub. hr', 180), 3.3);
const nac = { wk1: '12.01am-12.00pm & 2.01pm-5.00pm: $1.20 every 30min or part thereof; 12.01pm-2.00pm: $1.70 every 30min or part thereof; 5.01pm-7.00pm: $1.70 every 30min or part thereof; Aft 7.00pm: $4.00/entry', wk2: '-', sat: '-', sun: '-' };
assert.equal(estimateRates(nac, at(3, 10), 120), 4.8);         // 10am-12pm at $1.20 per 30min
assert.equal(estimateRates(nac, at(3, 11), 120), 2.4 + 3.4);   // 1h at $1.20/30min, 1h lunch at $1.70/30min
console.log('sample 3 fixes ok');
const pg = { wk1: '3.00am-4.59pm: $3.00 for 1st hr; $1.60 for sub. 30min; Peak Hr Surcharge of $2.10 from 11am-3pm.', wk2: '5.00pm-2.59am: $4.60 per entry', sat: 'Same as weekdays', sun: 'Same as weekdays' };
assert.equal(estimateRates(pg, at(3, 10), 120), 6.2 + 2.1);
assert.equal(estimateRates(pg, at(3, 8), 120), 6.2);
console.log('surcharge ok');
