// Rough cost from free-text carpark rates (LTA OneMotoring "Parking Rates" list, a guide, may exclude GST).
// estimateRates() splits each day's text into time bands ("7.00am-5.59pm: ...", "Aft 6pm: ...") and charges each band you are parked in.
// shortcut: inside a band only the first rule is read, and a new band restarts its "1st hr" pricing; hourly vs per-entry differences are what matter most.
const unit = s => { s = s.replace('½', '0.5').trim(); const n = parseFloat(s) || 1; return /min/.test(s) ? n : n * 60; };
const U = String.raw`((?:\d+(?:\.\d+)?\s*)?(?:½\s*)?(?:hrs?|mins?))`;

export function parseRule(text) {
  const t = text.replace(/\s+/g, ' ').replace(/S\$/g, '$').replace(/(\d+)¢/g, (_, c) => '$' + (c / 100).toFixed(2))
    .replace(/ ?\(with [^)]*\)/g, '').replace(/(\$\d+\.\d{2})\.\d{2}/g, '$1').replace(/1st two (?:hours|hrs)|1st 2-hrs/gi, '1st 2 hr')
    .replace(/Per entry (\$\d+(?:\.\d+)?)/gi, '$1 per entry').replace(/(\$\d+(?:\.\d+)?) 1st/g, '$1 for 1st').replace(/\s*(?:\/|per) ?(?:entry|parking session|session)\b/gi, ' per entry')
    .replace(/(1st [^;]*?[;,]\s*\$\d+(?:\.\d+)?) ?(?:for|per|\/) ?(½ hr|30 ?min)/gi, '$1 for sub. $2')
    .replace(/\$(\d+(?:\.\d+)?) for 1st hr, \$(\d+(?:\.\d+)?) for 2nd hr/gi, (_, a, b) => `$${(+a + +b).toFixed(2)} for 1st 2 hr`).replace(/minutes/gi, 'min').replace(/30 ?min block/gi, '30 min').replace(/for every (?=\d)/g, 'per ')
    .replace(/(?<!for |\$[\d.]+ )(?:For )?1st (?:hr|hour)(?: or part thereof)? (?:@|at)? ?(\$\d+(?:\.\d+)?)/gi, '$1 for 1st hr').replace(/(\$\d+(?:\.\d+)?) per hr; (\$\d+(?:\.\d+)?) per sub\./g, '$1 for 1st hr; $2 for sub.')
    .replace(/for for/g, 'for').replace(/(\d)\s*(min|hr|hour)/g, '$1 $2').replace(/\bhours?\b/gi, 'hr').replace(/half hourly/gi, 'per ½ hr')
    .replace(/(?:the )?first (?:1 )?hr|1st 1 hr/gi, '1st hr').replace(/(\$\d+(?:\.\d+)?) (?:per )?1st hr/g, '$1 for 1st hr')
    .replace(/\b(?:next )?sub(?:\.?sequent|\b\.?)\s*/gi, 'sub. ').replace(/(\$\d+(?:\.\d+)?) (?:every )?sub\./g, '$1 for sub.')
    .replace(/sub\. \$(\d+(?:\.\d+)?) ?(?:\/|per) ?/g, '$$$1 for sub. ').replace(/sub\. (\d+ ?\w+) at (\$\d+(?:\.\d+)?)/g, '$2 for sub. $1')
    .replace(/(\$\d+(?:\.\d+)?) every (?=\d)/g, '$1 per ').replace(/per every/g, 'per')
    .replace(/Free (?:for )?1st hr\*?|1st hr:? Free/gi, '$$0 for 1st hr').replace(/(\$\d+(?:\.\d+)?) for (½ hr)/g, '$1 per $2');
  if (/^\W*(daily )?free\b|^[^$]*:\s*free\b/i.test(t)) return { entry: 0 };
  const firstEntry = t.match(/^[^$]*\$(\d+(?:\.\d+)?) per entry/i);  // the first band listed is the one for the arrival time
  if (firstEntry) return { entry: +firstEntry[1] };
  const cap = +(t.match(/(?:Max|capped at):?\s*\$(\d+(?:\.\d+)?)/i)?.[1] || Infinity);
  let m = t.match(new RegExp(String.raw`\$(\d+(?:\.\d+)?) for (?:the )?1st ${U}.*?\$(\d+(?:\.\d+)?) (?:for|per) (?:every |each )?sub\. ${U}`, 'i'));
  if (m) return { first: +m[1], firstMin: unit(m[2]), next: +m[3], nextMin: unit(m[4]), cap };
  m = t.match(/1st hr:?\s*\$(\d+(?:\.\d+)?)/i);  // "1st hr: $1.20; 2nd hr: $0.70 per ½ hr" -> treat 2nd-hr rate as subsequent
  const m2 = m && t.match(new RegExp(String.raw`\$(\d+(?:\.\d+)?) per ${U}`, 'i'));
  if (m && m2) return { first: +m[1], firstMin: 60, next: +m2[1], nextMin: unit(m2[2]), cap };
  m = t.match(new RegExp(String.raw`\$(\d+(?:\.\d+)?) ?(?:per|/) ?${U}`, 'i'));
  if (m) return { first: 0, firstMin: 0, next: +m[1], nextMin: unit(m[2]), cap };
  m = t.match(new RegExp(String.raw`\$(\d+(?:\.\d+)?) for (?:1st|sub\.) ${U}`, 'i'));  // "$0.67 for 1st 30min" with nothing after it
  if (m) return { first: 0, firstMin: 0, next: +m[1], nextMin: unit(m[2]), cap };
  m = t.match(/\$(\d+(?:\.\d+)?) per entry/i);
  if (m) return { entry: +m[1] };
  return null;
}

export function ruleCost(r, minutes) {
  if (!r) return null;
  if (r.entry != null) return r.entry;
  const rest = Math.max(0, minutes - r.firstMin);
  return Math.round(Math.min(r.cap, (minutes > 0 ? r.first : 0) + Math.ceil(rest / r.nextMin) * r.next) * 100) / 100;
}

const isSame = s => !s || s.trim() === '-' || /^\s*(charges )?same a?s\b/i.test(s);  // "Same s Saturday" typo too

// Text that applies on a given weekday (0 = Sunday), following "Same as ..." references. Weekdays join the day and evening columns.
export function dayText(row, day) {
  if (day instanceof Date) day = day.getDay();
  const wk = isSame(row.wk2) ? row.wk1 : `${row.wk1}; ${row.wk2}`;
  if (day === 0) return isSame(row.sun) ? (/saturday/i.test(row.sun) && !isSame(row.sat) ? row.sat : wk) : row.sun;
  if (day === 6) return isSame(row.sat) && !/but/i.test(row.sat) ? wk : row.sat;
  return wk;
}

const T = String.raw`(\d{1,2})(?:[.:,](\d{2}))?\s*(am|pm|noon|midnight)`;
const BAND = new RegExp(String.raw`(?:aft(?:er)?\.?\s*${T}|${T}\s*(?:-|–|to)\s*${T}|${T}\s*onwards)`, 'gi');
const toMin = (h, m, ap) => { ap = ap.toLowerCase(); let x = (+h % 12) * 60 + (+m || 0); if (ap === 'pm' || ap === 'noon') x += 720; return x; };
const startMin = (h, m, ap) => { const x = toMin(h, m, ap); return x % 30 === 1 ? x - 1 : x; };  // 6.01pm means from 6pm
const endMin = (h, m, ap) => { const x = toMin(h, m, ap); return x % 60 === 59 || x % 60 === 29 ? x + 1 : x; };  // 5.59pm means up to 6pm

// "7.00am-5.59pm: $X; 6pm-11.59pm: $Y" -> [{from, to, text}] in minutes after midnight; to is exclusive and may wrap past midnight.
export function bands(text) {
  text = text.replace(/(\d\.\d{2})0(am|pm)/gi, '$1$2');  // source typo: "5.590am"
  if (/^\W*(daily )?free\b/i.test(text)) return [{ from: 0, to: 0, text, rule: { entry: 0 } }];
  // "surcharge from 11am-3pm" / "between 12pm-2pm" qualify a rule, they are not bands of their own
  const all = [...text.matchAll(BAND)], qual = m => /(from|between)\s*$/i.test(text.slice(0, m.index));
  const ms = all.filter(m => !qual(m));
  // "Peak Hr Surcharge of $2.10 from 11am-3pm", "Lunch hr surcharge of additional $1.10 between 12pm-2pm": a flat add-on for that window
  const surcharges = all.filter(qual).map(m => {
    const amt = text.slice(Math.max(0, m.index - 60), m.index).match(/surcharge[^$]*\$(\d+(?:\.\d+)?)/i);
    return amt && { from: startMin(m[4], m[5], m[6]), to: endMin(m[7], m[8], m[9]) % 1440, amount: +amt[1] };
  }).filter(Boolean);
  const priced = s => /\$|free/i.test(s);
  const out = ms.map((m, i) => {
    const g = m.slice(1);
    let body = text.slice(m.index + m[0].length, ms[i + 1]?.index ?? text.length), from, to;
    if (!priced(body) && !/^\W*&/.test(body)) body = text.slice(i ? ms[i - 1].index + ms[i - 1][0].length : 0, m.index);  // "$2.50 per entry after 1pm"
    if (g[0]) { from = startMin(g[0], g[1], g[2]); to = 420; }                       // "After 6pm" runs to 7am
    else if (g[3]) { from = startMin(g[3], g[4], g[5]); to = endMin(g[6], g[7], g[8]) % 1440; }
    else { from = startMin(g[9], g[10], g[11]); to = 420; }                          // "6pm onwards"
    return { from, to, text: body };
  });
  for (let i = out.length - 1; i >= 0; i--) if (/^\W*&/.test(out[i].text) && out[i + 1]) out[i].text = out[i + 1].text;  // "12am-12pm & 2pm-5pm: $X"
  for (const b of out) b.rule = parseRule(b.text);
  if (!out.length) out.push({ from: 0, to: 0, text, rule: parseRule(text) });
  out.surcharges = surcharges;
  return out;
}
const inBand = (b, m) => b.from === b.to || (b.from < b.to ? m >= b.from && m < b.to : m >= b.from || m < b.to);

// Estimated charge for parking `minutes` from `start`. null when a band's rate can't be read.
export function estimateRates(row, start, minutes) {
  if (minutes <= 0) return 0;
  const cache = {}, sessions = [], extra = new Map();
  let cur = null;
  const t = new Date(start);
  for (let i = 0; i < minutes; i++, t.setMinutes(t.getMinutes() + 1)) {
    const day = t.getDay(), m = t.getHours() * 60 + t.getMinutes();
    const bs = cache[day] ??= bands(dayText(row, day));
    const since = x => (m - x.from + 1440) % 1440;  // overlapping bands: the one that started most recently wins
    const b = bs.filter(x => x.from !== x.to && inBand(x, m)).sort((x, y) => since(x) - since(y))[0] || bs.find(x => x.from === x.to) || (cur ? null : bs[0]);
    for (const x of bs.surcharges ?? []) if (inBand(x, m)) extra.set(t.toDateString() + x.from, x.amount);
    const key = b && b.text + b.from;
    if (b && key !== cur?.key) sessions.push(cur = { key, rule: b.rule, mins: 0 });
    cur.mins++;
  }
  if (sessions.some(s => !s.rule)) return null;
  // a per-entry band you stay in across several stretches is charged once per stretch
  const add = [...extra.values()].reduce((a, v) => a + v, 0);
  return Math.round((sessions.reduce((a, s) => a + ruleCost(s.rule, s.mins), 0) + add) * 100) / 100;
}
