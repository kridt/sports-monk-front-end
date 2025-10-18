import React, { useMemo } from "react";
import {
  impliedPctFromDecimal,
  parsePct,
  evPercent,
  fmtPct,
  fmtOdds,
  fmtEdge,
  outcomeName,
} from "../utils/odds";

/** Hjælpere til at matche odds-markeder til predictions (subset: BTTS, 1X2) */
function normalize(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}
function isBTTSMarket(name) {
  const n = normalize(name);
  return n.includes("btt") || n.includes("bothteamstoscore");
}
function is1X2Market(name) {
  const n = normalize(name);
  return (
    n.includes("matchwinner") ||
    n.includes("1x2") ||
    n.includes("fulltime") ||
    n === "win"
  );
}
function predictionLookup(probsData) {
  const map = new Map(); // key: `${type_id}:${outcome}`
  for (const item of probsData?.data ?? []) {
    const tid = item.type_id;
    const p = item.predictions || {};
    if (tid === 231) {
      // BTTS
      if (p.yes != null) map.set("231:yes", parsePct(p.yes));
      if (p.no != null) map.set("231:no", parsePct(p.no));
    } else if (tid === 233) {
      // 1X2
      if (p.home != null) map.set("233:home", parsePct(p.home));
      if (p.draw != null) map.set("233:draw", parsePct(p.draw));
      if (p.away != null) map.set("233:away", parsePct(p.away));
    }
  }
  return (typeId, outcome) => map.get(`${typeId}:${outcome}`) ?? null;
}

/**
 * props.data  = odds-response (pre-match odds for bookmaker)
 * props.probs = predictions/probabilities (fixtures endpoint) for samme kamp
 */
export default function OddsPanel({ data, probs }) {
  const getPred = useMemo(() => predictionLookup(probs), [probs]);

  const rows = useMemo(() => {
    const arr = [];
    for (const r of data?.data ?? []) {
      const dec = parseFloat(r.value);
      if (!(dec > 0)) continue;

      const marketName =
        r.market?.name || r.market_description || `Market ${r.market_id}`;
      const outName = outcomeName(r);

      const bmProb = parsePct(r.probability); // bookmakerens egen %
      const implied = impliedPctFromDecimal(dec); // 100/odds
      const bmEV = bmProb != null ? evPercent(dec, bmProb) : null;

      // Model-prob (subset: BTTS/1X2)
      let modelProb = null;
      if (isBTTSMarket(marketName)) {
        const side = /yes/i.test(outName)
          ? "yes"
          : /no/i.test(outName)
          ? "no"
          : null;
        if (side) modelProb = getPred(231, side);
      } else if (is1X2Market(marketName)) {
        let side = null;
        if (/home|1\b/i.test(outName)) side = "home";
        else if (/draw|x\b/i.test(outName)) side = "draw";
        else if (/away|2\b/i.test(outName)) side = "away";
        if (side) modelProb = getPred(233, side);
      }

      const modelEV = modelProb != null ? evPercent(dec, modelProb) : null;

      arr.push({
        id: r.id,
        market: marketName,
        outcome: outName,
        decimal: dec,
        implied,
        bmProb,
        bmEV,
        modelProb,
        modelEV,
      });
    }

    // 1) filtrér odds > 5 væk
    let filtered = arr.filter((x) => x.decimal <= 5);

    // 2) vis kun rækker hvor modelEV ≥ 4%, ellers hvis modelEV mangler: bmEV ≥ 4%
    filtered = filtered.filter((x) =>
      x.modelEV != null ? x.modelEV >= 4 : x.bmEV != null && x.bmEV >= 4
    );

    // 3) sortér på modelEV først, fallback bmEV
    filtered.sort(
      (a, b) =>
        (b.modelEV ?? -1e9) - (a.modelEV ?? -1e9) ||
        (b.bmEV ?? -1e9) - (a.bmEV ?? -1e9)
    );

    return filtered;
  }, [data, getPred]);

  const bm = data?.data?.[0]?.bookmaker?.name ?? "";

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Pre-match odds {bm ? `• ${bm}` : ""}</h3>
        <span className="text-subtext text-xs">
          EV% = odds × (p/100) − 1. Filtreret: odds ≤ 5 og EV ≥ 4%.
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="text-subtext text-sm">
          Ingen bets passer dine filtre. Typisk fordi bookmakerens probability ≈
          deres odds (med margin). For at finde værdi: sammenlign
          **model-procenter** med odds (BTTS/1X2 understøttes nu).
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-subtext">
              <tr className="border-b border-line">
                <th className="text-left py-2 pr-4">Market</th>
                <th className="text-left py-2 pr-4">Outcome</th>
                <th className="text-right py-2 pr-4">Odds</th>
                <th className="text-right py-2 pr-4">Model P</th>
                <th className="text-right py-2 pr-4">Bookie P</th>
                <th className="text-right py-2 pr-4">Implied P</th>
                <th className="text-right py-2">EV (Model)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line/60">
                  <td className="py-2 pr-4">{r.market}</td>
                  <td className="py-2 pr-4">{r.outcome}</td>
                  <td className="py-2 pr-4 text-right">{fmtOdds(r.decimal)}</td>
                  <td className="py-2 pr-4 text-right">
                    {fmtPct(r.modelProb)}
                  </td>
                  <td className="py-2 pr-4 text-right">{fmtPct(r.bmProb)}</td>
                  <td className="py-2 pr-4 text-right">{fmtPct(r.implied)}</td>
                  <td
                    className={`py-2 text-right ${
                      r.modelEV != null && r.modelEV > 0
                        ? "text-accent"
                        : "text-subtext"
                    }`}
                  >
                    {fmtEdge(r.modelEV)}
                    {r.modelEV == null && r.bmEV != null
                      ? ` (bm ${fmtEdge(r.bmEV)})`
                      : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
