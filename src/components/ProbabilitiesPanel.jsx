import React, { useMemo } from "react";
import {
  flattenPredictions,
  fairOdds,
  fmtOdds,
  fmtPct,
  probabilityTypeName,
} from "../utils/odds";

/** Viser probabilities fra Sportmonks for et fixture */
export default function ProbabilitiesPanel({ data }) {
  const rows = useMemo(() => {
    const arr = [];
    for (const item of data?.data ?? []) {
      const market = probabilityTypeName(item.type_id);
      const flat = flattenPredictions(item.predictions);
      for (const f of flat) {
        const fo = fairOdds(f.p);
        arr.push({
          key: `${item.id}-${f.label}`,
          market,
          outcome: f.label,
          p: f.p,
          fair: fo,
        });
      }
    }
    return arr.sort((a, b) => (b.p || 0) - (a.p || 0));
  }, [data]);

  if (!rows.length) {
    return (
      <div className="card p-4">
        <h3 className="font-semibold mb-2">Predicted probabilities</h3>
        <p className="text-subtext text-sm">
          Ingen predictions tilgængelige for denne kamp.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-4">
      <h3 className="font-semibold mb-3">Predicted probabilities</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-subtext">
            <tr className="border-b border-line">
              <th className="text-left py-2 pr-4">Market</th>
              <th className="text-left py-2 pr-4">Outcome</th>
              <th className="text-right py-2 pr-4">Prob.</th>
              <th className="text-right py-2">Fair Odds</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-line/60">
                <td className="py-2 pr-4">{r.market}</td>
                <td className="py-2 pr-4">{r.outcome}</td>
                <td className="py-2 pr-4 text-right">{fmtPct(r.p)}</td>
                <td className="py-2 text-right">{fmtOdds(r.fair)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-subtext text-xs mt-3">
        Procenter kommer direkte fra Sportmonks. “Fair Odds” = 100 /
        probability.
      </p>
    </div>
  );
}
