// Rough cost from free-text carpark rates (LTA OneMotoring "Parking Rates" list, a guide, may exclude GST).
// shortcut: reads only the first rule of the text for the arrival time; later bands in the same day are ignored. Good enough to rank, not to quote.
const unit = s => { s = s.replace('½', '0.5').trim(); const n = parseFloat(s) || 1; return /min/.test(s) ? n : n * 60; };
const U = String.raw`((?:\d+(?:\.\d+)?\s*)?(?:½\s*)?(?:hrs?|mins?))`;

export function parseRule(text) {
  const t = text.replace(/\s+/g, ' ').replace(/S\$/g, '$').replace(/(\d+)¢/g, (_, c) => '$' + (c / 100).toFixed(2))
    .replace(/ ?\(with [^)]*\)/g, '').replace(/minutes/gi, 'min').replace(/30 ?min block/gi, '30 min').replace(/for every (?=\d)/g, 'per ')
    .replace(/(?:For )?1st (?:hr|hour)(?: or part thereof)? (?:@|at)? ?(\$\d+(?:\.\d+)?)/gi, '$1 for 1st hr').replace(/(\$\d+(?:\.\d+)?) per hr; (\$\d+(?:\.\d+)?) per sub\./g, '$1 for 1st hr; $2 for sub.')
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

// row: {wk1 (weekday day), wk2 (weekday evening), sat, sun}; picks the text for the arrival time, following "Same as ..." references.
export function dayText(row, date) {
  const d = date.getDay(), isSame = s => !s || s === '-' || /^\s*(charges )?same as/i.test(s);
  const wk = date.getHours() >= 18 && !isSame(row.wk2) ? row.wk2 : row.wk1;
  if (d === 0) return isSame(row.sun) ? (/saturday/i.test(row.sun) && !isSame(row.sat) ? row.sat : wk) : row.sun;
  if (d === 6) return isSame(row.sat) && !/but/i.test(row.sat) ? wk : row.sat;
  return wk;
}
