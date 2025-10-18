import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { loadTypes, getTypeByIdSync } from "../lib/types";

const LAST_N = 10;

// ---------- utils ----------
const toNum = (v) => {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const m = String(v).match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
};
const fmt = (v) =>
  v == null
    ? "—"
    : Math.abs(v - Math.round(v)) < 1e-4
    ? Math.round(v)
    : v.toFixed(1);
const avg = (arr) =>
  arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0;
const sum = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? a + b : null);
const min = (arr) => (arr.length ? Math.min(...arr) : null);
const max = (arr) => (arr.length ? Math.max(...arr) : null);
const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const shortDate = (s) => {
  if (!s) return "";
  const d = new Date(String(s).replace(" ", "T"));
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
const cls = (...xs) => xs.filter(Boolean).join(" ");

// simple chip (nu med hover-effekt)
function StatChip({ label, value, accent = false }) {
  return (
    <div
      className={cls(
        "flex items-center gap-2 rounded-full px-3 py-1.5 border",
        "transition-transform duration-150",
        "bg-white/6 border-white/10 hover:-translate-y-[1px] hover:shadow-[0_0_0.5rem_rgba(0,255,255,.15)]",
        accent &&
          "bg-accent/10 border-accent/30 hover:shadow-[0_0_0.6rem_rgba(0,255,255,.25)]"
      )}
    >
      <span className="text-[12px] leading-5 text-subtext truncate max-w-[160px]">
        {label}
      </span>
      <span
        className={cls(
          "text-sm font-semibold",
          accent ? "text-accent" : "text-text"
        )}
      >
        {fmt(value)}
      </span>
    </div>
  );
}
function labelGroup(g) {
  if (!g || g === "other") return "Other";
  if (g === "offensive") return "Offensive";
  if (g === "defensive") return "Defensive";
  if (g === "overall") return "Overall";
  if (typeof g === "string") return g[0].toUpperCase() + g.slice(1);
  return "Other";
}

// ---------- component ----------
export default function H2HStatsPanel({
  teamAId,
  teamBId,
  teamAName,
  teamBName,
  fixtures,
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      await loadTypes();
      setReady(true);
    })();
  }, []);

  const model = useMemo(() => {
    if (!ready) return { order: [] };
    const lastN = (fixtures || []).slice(0, LAST_N);
    const perType = new Map();

    for (const fx of lastN) {
      const stats = fx.statistics || [];
      const home = fx.participants?.find((p) => p.meta?.location === "home");
      const away = fx.participants?.find((p) => p.meta?.location === "away");

      const bucket = new Map(); // type_id -> [{participant_id,value},...]
      for (const st of stats) {
        const tid = Number(st.type_id);
        const v = toNum(st?.data?.value ?? st?.value);
        if (v == null) continue;
        (bucket.get(tid) || bucket.set(tid, []).get(tid)).push({
          participant_id: st.participant_id,
          value: v,
        });
      }

      for (const [tid, entries] of bucket.entries()) {
        const t = getTypeByIdSync(tid);
        if (!t) continue;

        const item = perType.get(tid) || {
          type_id: tid,
          name: t.name || t.raw_name || t.code || `Type ${tid}`,
          code: t.code || "",
          stat_group: t.stat_group || "other",
          A: [],
          B: [],
          rows: [], // {id,date,homeName,awayName,aVal,bVal,total}
        };

        const aVal =
          entries.find((e) => e.participant_id === teamAId)?.value ?? null;
        const bVal =
          entries.find((e) => e.participant_id === teamBId)?.value ?? null;

        if (aVal != null) item.A.push(aVal);
        if (bVal != null) item.B.push(bVal);

        item.rows.push({
          id: fx.id,
          date: fx.starting_at,
          homeName: home?.name,
          awayName: away?.name,
          aVal,
          bVal,
          total: sum(aVal, bVal),
        });

        perType.set(tid, item);
      }
    }

    // prioriter niche
    const prefer = [
      "shots-on-target",
      "shots-off-target",
      "corners",
      "offsides",
      "yellowcards",
      "redcards",
      "throwins",
      "goals-kicks",
    ];
    const order = Array.from(perType.values());
    order.sort((a, b) => {
      const ia = prefer.indexOf(String(a.code));
      const ib = prefer.indexOf(String(b.code));
      if (ia !== -1 || ib !== -1)
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      return (a.name || "").localeCompare(b.name || "");
    });

    // enrich med statistik (avg/min/median/max + totals)
    for (const block of order) {
      const totals = block.rows
        .map((r) => r.total)
        .filter((x) => Number.isFinite(x));
      block.statsA = {
        avg: avg(block.A),
        min: min(block.A),
        med: median(block.A),
        max: max(block.A),
      };
      block.statsB = {
        avg: avg(block.B),
        min: min(block.B),
        med: median(block.B),
        max: max(block.B),
      };
      block.statsT = {
        avg: avg(totals),
        min: min(totals),
        med: median(totals),
        max: max(totals),
      };
    }

    return { order };
  }, [fixtures, ready, teamAId, teamBId]);

  // HOVER-styring: hvilket stat-block er åbent pga hover
  const [hoverKey, setHoverKey] = useState(null);

  if (!ready) return <div className="card p-6 md:p-8">Indlæser typer…</div>;

  return (
    <div className="card p-6 md:p-8 rounded-2xl">
      <div className="mb-5 md:mb-6">
        <h3 className="text-lg md:text-xl font-semibold leading-7">
          Avg from last {LAST_N} H2H
        </h3>
      </div>

      <div className="space-y-9">
        {model.order.map((block) => {
          const isOpen = hoverKey === block.type_id;

          return (
            <div
              key={block.type_id}
              className="space-y-4 group"
              onMouseEnter={() => setHoverKey(block.type_id)}
              onMouseLeave={() =>
                setHoverKey((k) => (k === block.type_id ? null : k))
              }
            >
              {/* Sektion header */}
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="min-w-[220px]">
                  <div className="uppercase text-subtext text-[11px] tracking-wide mb-0.5 transition-colors group-hover:text-white/80">
                    {labelGroup(block.stat_group)}
                  </div>
                  <div className="text-base md:text-[17px] font-medium leading-6 transition-[text-shadow,color] duration-200 group-hover:text-white group-hover:[text-shadow:0_0_12px_rgba(0,255,255,.25)]">
                    {block.name}
                  </div>
                </div>

                {/* Chips (avg + totals) – med lille hover-scale */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="transform transition-transform duration-150 group-hover:-translate-y-[1px]">
                    <StatChip label={teamAName} value={block.statsA.avg} />
                  </div>
                  <div className="transform transition-transform duration-150 group-hover:-translate-y-[1px]">
                    <StatChip label={teamBName} value={block.statsB.avg} />
                  </div>
                  <div className="transform transition-transform duration-150 group-hover:-translate-y-[1px]">
                    <StatChip label="Total" value={block.statsT.avg} accent />
                  </div>
                </div>
              </div>

              {/* Ekstra statistik: Min/Median/Max — altid synlig */}
              <div className="flex flex-wrap gap-3 mt-1">
                <StatChip
                  label={`${teamAName} • Min`}
                  value={block.statsA.min}
                />
                <StatChip
                  label={`${teamAName} • Median`}
                  value={block.statsA.med}
                />
                <StatChip
                  label={`${teamAName} • Max`}
                  value={block.statsA.max}
                />
                <StatChip
                  label={`${teamBName} • Min`}
                  value={block.statsB.min}
                />
                <StatChip
                  label={`${teamBName} • Median`}
                  value={block.statsB.med}
                />
                <StatChip
                  label={`${teamBName} • Max`}
                  value={block.statsB.max}
                />
                <StatChip
                  label={`Total • Min`}
                  value={block.statsT.min}
                  accent
                />
                <StatChip
                  label={`Total • Median`}
                  value={block.statsT.med}
                  accent
                />
                <StatChip
                  label={`Total • Max`}
                  value={block.statsT.max}
                  accent
                />
              </div>

              {/* Cards (kamp-kasser) — vises på hover */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="grid gap-4 md:gap-5 mt-1 [grid-auto-rows:1fr] sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                      {block.rows.map((r, idx) => (
                        <motion.div
                          key={r.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.02 }}
                          whileHover={{
                            y: -4,
                            boxShadow: "0 0 18px rgba(0,255,255,.18)",
                          }}
                          className="h-full rounded-2xl border border-line bg-white/[0.03] p-4 md:p-5 hover:border-accent/40 transition-all"
                        >
                          <div className="flex items-start justify-between gap-3 min-h-[24px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-medium truncate max-w-[200px] md:max-w-[240px]">
                                {r.homeName}
                              </span>
                              <span className="text-subtext text-xs flex-shrink-0">
                                vs
                              </span>
                              <span className="font-medium truncate max-w-[200px] md:max-w-[240px]">
                                {r.awayName}
                              </span>
                            </div>
                            <span className="text-[11px] leading-5 text-subtext whitespace-nowrap">
                              {shortDate(r.date)}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2 md:gap-3">
                            <div className="rounded-lg bg-white/[0.06] border border-white/[0.08] p-3 text-center transition-all group/card hover:bg-white/[0.08]">
                              <div className="text-[11px] text-subtext truncate">
                                {teamAName}
                              </div>
                              <div className="text-xl font-semibold leading-7">
                                {fmt(r.aVal)}
                              </div>
                            </div>
                            <div className="rounded-lg bg-white/[0.06] border border-white/[0.08] p-3 text-center transition-all hover:bg-white/[0.08]">
                              <div className="text-[11px] text-subtext truncate">
                                {teamBName}
                              </div>
                              <div className="text-xl font-semibold leading-7">
                                {fmt(r.bVal)}
                              </div>
                            </div>
                            <div className="rounded-lg bg-accent/10 border border-accent/30 p-3 text-center transition-all hover:bg-accent/15">
                              <div className="text-[11px] text-accent">
                                Total
                              </div>
                              <div className="text-xl font-semibold leading-7 text-accent">
                                {fmt(r.total)}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 text-right text-[11px] text-subtext">
                            Fixture #{r.id}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
