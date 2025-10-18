export const parsePct = (s) => {
  if (s == null) return null;
  if (typeof s === "number") return s;
  const m = String(s).match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
};

export const impliedPctFromDecimal = (decimal) =>
  decimal > 0 ? 100 / decimal : null;
export const fairOddsFromPct = (pct) => (pct > 0 ? 100 / pct : null);

// 🔧 Alias så eksisterende imports virker:
export const fairOdds = fairOddsFromPct;

/** EV% = decimal * (p/100) - 1 -> i % */
export const evPercent = (decimal, pct) => {
  const p = pct / 100;
  if (!(decimal > 0) || !(p >= 0)) return null;
  return (decimal * p - 1) * 100;
};

export const fmtPct = (p) => (p == null ? "—" : `${p.toFixed(2)}%`);
export const fmtOdds = (o) => (o == null ? "—" : o.toFixed(3));
export const fmtEdge = (e) => (e == null ? "—" : `${e.toFixed(2)}%`);

/** Flad struktur: {label, p}[] fra predictions-objektet (pct som tal) */
export function flattenPredictions(obj) {
  if (!obj || typeof obj !== "object") return [];
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (k === "scores" && v && typeof v === "object") {
      for (const [score, val] of Object.entries(v)) {
        const p = parsePct(val);
        out.push({ label: `score:${score}`, p });
      }
    } else {
      const p = parsePct(v);
      out.push({ label: k, p });
    }
  }
  return out;
}

/** (valgfri) mapping for kendte type_id’er → markedsnavn */
export function probabilityTypeName(type_id) {
  const map = {
    231: "BTTS",
    232: "HT/FT",
    233: "1X2 (FT)",
    234: "Over 0.5 Goals",
    235: "Over 1.5 Goals",
    236: "Over 2.5 Goals",
    237: "Home/Draw/Away (1st Half?)",
    238: "Home/Draw/Away (2nd Half?)",
    239: "Double Chance (FT)",
    240: "Correct Score",
    331: "Home Clean Sheet",
    332: "Away Clean Sheet",
    333: "BTTS 1st Half?",
    334: "Over 3.5 Goals",
    326: "Red Card (any)",
    327: "Penalty (any)",
    328: "Own Goal (any)",
    1679: "Over 4.5 Goals",
    1683: "Home Over X? (tier)",
    1685: "Home Over X? (tier)",
    1686: "Home Over X? (tier)",
    1687: "Home Over X? (tier)",
    1689: "Home Over X? (tier)",
    1690: "Away Over X? (tier)",
  };
  return map[type_id] || `Type ${type_id}`;
}

/** Læsbart navn for odds-udfald (label + evt. name/handicap/total) */
export function outcomeName(row) {
  const parts = [];
  if (row.label) parts.push(row.label);
  if (row.name) parts.push(row.name);
  if (row.handicap) parts.push(String(row.handicap).trim());
  if (row.total && !parts.includes(row.total)) parts.push(row.total);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
