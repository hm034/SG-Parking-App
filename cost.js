// Estimated HDB car parking charge. Source: hdb.gov.sg electronic parking page (Dec 2026):
// $0.60/30min, Central Area $1.20/30min (Mon–Sat 7am–5pm), per-minute, 15-min grace,
// night (10:30pm–7am) capped $5, day (7am–10:30pm) capped $12 / $20 Central.
// shortcut: public holidays are treated as normal days (no PH calendar), add one if it matters.
export const CENTRAL = new Set(['ACB','BBB','BRB1','CY','DUXM','HLM','KAB','KAM','KAS','PRM','SLS','SR1','SR2','TPM','UCS','WCB']);

const mins = d => d.getHours() * 60 + d.getMinutes();

// cp: {no, free, central?} ; start: Date ; minutes: number. Returns dollars (2dp).
export function estCost(cp, start, minutes) {
  if (minutes <= 15) return 0;
  const central = cp.central ?? CENTRAL.has(cp.no);
  const freeFrom = cp.free.includes('1PM') ? 13 * 60 : cp.free.includes('7AM') ? 7 * 60 : null;
  const capDay = central ? 20 : 12;
  let total = 0, block = 0, blockKey = null, blockCap = 0;
  const t = new Date(start);
  for (let i = 0; i < minutes; i++, t.setMinutes(t.getMinutes() + 1)) {
    const m = mins(t), day = t.getDay();
    const night = m >= 22 * 60 + 30 || m < 7 * 60;
    // a "block" is one day window or one night window; charges inside a block are capped
    const nightDate = new Date(t); if (m < 7 * 60) nightDate.setDate(nightDate.getDate() - 1);
    const key = (night ? 'N' : 'D') + nightDate.toDateString();
    if (key !== blockKey) { total += Math.min(block, blockCap); block = 0; blockKey = key; blockCap = night ? 5 : capDay; }
    if (!night && day === 0 && freeFrom !== null && m >= freeFrom) continue;
    const peak = central && day !== 0 && m >= 7 * 60 && m < 17 * 60;
    block += (peak ? 1.2 : 0.6) / 30;
  }
  total += Math.min(block, blockCap);
  return Math.round(total * 100) / 100;
}
