import React, { useEffect, useMemo, useState } from "react";
import { loadTypes, getTypeByIdSync } from "../lib/types";

/**
 * Forventer:
 *  - fixture: fx.data fra fetchFixtureStats
 *  - statistics: array af { team_id, type_id, value }
 */
export default function StatsPanel({ fixture }) {
  const statistics = fixture?.statistics || [];
  const participants = fixture?.participants || [];
  const home = participants.find((p) => p?.meta?.location === "home");
  const away = participants.find((p) => p?.meta?.location === "away");

  // load types.json
  const [ready, setReady] = useState(false);
  const [typesById, setTypesById] = useState(null);
  useEffect(() => {
    (async () => {
      const { byId } = await loadTypes();
      setTypesById(byId);
      setReady(true);
    })();
  }, []);

  // søg/filter
  const [q, setQ] = useState("");
  const qnorm = q.trim().toLowerCase();

  const rows = useMemo(() => {
    if (!ready) return [];
    // group per type_id ⇒ { name, code, group, homeVal, awayVal, total? }
    const grouped = new Map();
    for (const st of statistics) {
      const type =
        typesById.get(Number(st.type_id)) || getTypeByIdSync(st.type_id) || {};
      const key = Number(st.type_id);
      const current = grouped.get(key) || {
        type_id: key,
        name: type.name || type.code || `type_${key}`,
        code: type.code || "",
        stat_group: type.stat_group || null,
        homeVal: null,
        awayVal: null,
      };

      const val = parseValue(st.value);
      if (home && st.team_id === home.id) current.homeVal = val;
      else if (away && st.team_id === away.id) current.awayVal = val;

      grouped.set(key, current);
    }

    // filter + sort
    let arr = Array.from(grouped.values());
    if (qnorm) {
      arr = arr.filter(
        (r) =>
          r.name?.toLowerCase().includes(qnorm) ||
          r.code?.toLowerCase().includes(qnorm) ||
          r.stat_group?.toLowerCase().includes(qnorm)
      );
    }
    arr.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return arr;
  }, [statistics, ready, typesById, qnorm, home, away]);

  const byGroup = useMemo(() => {
    const obj = {};
    for (const r of rows) {
      const g = r.stat_group || "other";
      if (!obj[g]) obj[g] = [];
      obj[g].push(r);
    }
    return obj;
  }, [rows]);

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="font-semibold">Match statistics</h3>
        <div className="flex items-center gap-2 text-sm">
          <input
            className="bg-white/5 rounded-md px-2 py-1"
            placeholder="Søg statnavn/kode…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {!ready ? (
        <div className="text-subtext text-sm">Indlæser stat-typer…</div>
      ) : (
        <div className="space-y-6">
          {Object.entries(byGroup).map(([group, items]) => (
            <div key={group}>
              <div className="uppercase text-subtext text-xs tracking-wide mb-2">
                {labelGroup(group)}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="text-subtext">
                    <tr className="border-b border-line">
                      <th className="text-left py-2 pr-4">Stat</th>
                      <th className="text-right py-2 pr-4">
                        {home?.name || "Home"}
                      </th>
                      <th className="text-right py-2">
                        {away?.name || "Away"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((r) => (
                      <tr key={r.type_id} className="border-b border-line/60">
                        <td className="py-2 pr-4">
                          <div className="text-text">{r.name}</div>
                          <div className="text-subtext text-xs">{r.code}</div>
                        </td>
                        <td className="py-2 pr-4 text-right">
                          {fmtVal(r.homeVal)}
                        </td>
                        <td className="py-2 text-right">{fmtVal(r.awayVal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {rows.length === 0 && (
            <p className="text-subtext text-sm">
              Ingen stats at vise for denne kamp.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function parseValue(v) {
  if (v == null) return null;
  if (typeof v === "number") return v;
  const m = String(v).match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}
function fmtVal(v) {
  if (v == null) return "—";
  // vis hele tal hvis ~integer
  return Math.abs(v - Math.round(v)) < 0.0001 ? Math.round(v) : v.toFixed(2);
}
function labelGroup(g) {
  if (!g || g === "other") return "Other";
  if (g === "offensive") return "Offensive";
  if (g === "defensive") return "Defensive";
  if (g === "overall") return "Overall";
  return g;
}
