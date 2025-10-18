import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  buildH2HAverages,
  normalizeStatName,
  estimateLambda,
  evForOver,
  toNum,
} from "../stats/aggregators";

export default function StatsExplorer({ fixture, h2h }) {
  const home = fixture?.participants?.find((p) => p?.meta?.location === "home");
  const away = fixture?.participants?.find((p) => p?.meta?.location === "away");

  // Index over stat -> liste med {fixture_id, team_id, value, time}
  const statIndex = useMemo(() => {
    const idx = new Map();
    for (const f of h2h || []) {
      for (const st of f.statistics || []) {
        const k = normalizeStatName(st);
        const v = toNum(st?.value);
        if (v == null) continue;
        if (!idx.has(k)) idx.set(k, []);
        idx.get(k).push({
          fixture_id: f.id,
          team_id: st.team_id,
          value: v,
          time: f.starting_at,
        });
      }
    }
    return idx;
  }, [h2h]);

  const h2hAvg = useMemo(() => buildH2HAverages(h2h || []), [h2h]);
  const keys = useMemo(() => [...statIndex.keys()].sort(), [statIndex]);

  const [openKey, setOpenKey] = useState(null);
  const [line, setLine] = useState(8.5);
  const [statKey, setStatKey] = useState(keys[0] || "corners");

  // Brug home/away hvis tilgængeligt; ellers brug all_avg
  const hAvg = h2hAvg[statKey]?.home_avg ?? h2hAvg[statKey]?.all_avg ?? 0;
  const aAllow = h2hAvg[statKey]?.away_avg ?? h2hAvg[statKey]?.all_avg ?? 0;
  const h2hAll = h2hAvg[statKey]?.all_avg ?? (hAvg + aAllow) / 2;
  const lambda = estimateLambda({
    teamHomeForm: hAvg,
    teamAwayForm: aAllow,
    h2hAvg: h2hAll,
  });
  const overResult = evForOver({ lambda, line }); // odds=null -> probability + fair

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Stats Explorer</h3>
        <div className="flex items-center gap-2 text-sm">
          <label className="text-subtext">Stat</label>
          <select
            className="bg-white/5 rounded-md px-2 py-1"
            value={statKey}
            onChange={(e) => setStatKey(e.target.value)}
          >
            {keys.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>

          <label className="text-subtext ml-3">Line</label>
          <input
            type="number"
            step="0.5"
            value={line}
            onChange={(e) => setLine(parseFloat(e.target.value))}
            className="bg-white/5 rounded-md px-2 py-1 w-24"
          />

          <div className="ml-4 px-3 py-1 rounded-full border border-accent text-accent">
            Over {line}: {(overResult.p * 100).toFixed(1)}%{" "}
            {overResult.fair_odds
              ? `• Fair ${overResult.fair_odds.toFixed(2)}`
              : ""}
          </div>
        </div>
      </div>

      <div className="mt-4 grid md:grid-cols-2 gap-3">
        {keys.map((k) => (
          <motion.div
            key={k}
            layout
            className={`p-3 rounded-xl border ${
              openKey === k
                ? "border-accent/50 bg-white/5"
                : "border-line bg-transparent"
            }`}
          >
            <button
              onClick={() => setOpenKey(openKey === k ? null : k)}
              className="w-full flex items-center justify-between"
            >
              <span className="text-text font-medium">{k}</span>
              <span className="text-subtext text-sm">
                {openKey === k ? "close" : "open"}
              </span>
            </button>
            <AnimatePresence>
              {openKey === k && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-2 overflow-hidden"
                >
                  <PerMatchList
                    entries={statIndex.get(k) || []}
                    homeId={home?.id}
                    awayId={away?.id}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function PerMatchList({ entries, homeId, awayId }) {
  const fmtDate = (s) => {
    if (!s) return "";
    const d = new Date(String(s).replace(" ", "T"));
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  };

  return (
    <ul className="text-sm divide-y divide-line">
      {entries.map((e, i) => {
        const tagHome = homeId && e.team_id === homeId;
        const tagAway = awayId && e.team_id === awayId;
        const val = Number.isFinite(e.value)
          ? Math.abs(e.value - Math.round(e.value)) < 0.0001
            ? Math.round(e.value)
            : e.value
          : e.value;

        return (
          <li key={i} className="py-2 flex items-center justify-between gap-3">
            <span className="text-subtext">Fixture {e.fixture_id}</span>
            <span
              className={`px-2 py-0.5 rounded ${
                tagHome
                  ? "bg-accent/20 text-accent"
                  : tagAway
                  ? "bg-white/10 text-text"
                  : "bg-white/10 text-text"
              }`}
            >
              {val ?? "—"}
            </span>
            <span className="text-subtext">{fmtDate(e.time)}</span>
          </li>
        );
      })}
    </ul>
  );
}
