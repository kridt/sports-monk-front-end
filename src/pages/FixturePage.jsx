import React from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchFixtureHeader, fetchH2HStats } from "../lib/api";
import { motion } from "framer-motion";
import H2HStatsPanel from "../components/H2HStatsPanel.jsx";

export default function FixturePage() {
  const { id } = useParams();

  const { data: fx } = useQuery({
    queryKey: ["fx-header", id],
    queryFn: () => fetchFixtureHeader(id),
    retry: 1,
  });

  const home = fx?.data?.participants?.find(
    (p) => p?.meta?.location === "home"
  );
  const away = fx?.data?.participants?.find(
    (p) => p?.meta?.location === "away"
  );

  const {
    data: h2h,
    isLoading,
    error,
  } = useQuery({
    enabled: !!home && !!away,
    queryKey: ["h2h-stats", home?.id, away?.id],
    queryFn: () => fetchH2HStats(home.id, away.id),
    retry: 1,
  });

  return (
    <div className="space-y-6">
      {/* Top card med logoer */}
      <motion.div
        className="card p-6 md:p-8 rounded-2xl"
        initial={{ opacity: 0.6, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {home?.image_path && (
              <img
                src={home.image_path}
                alt={home?.name}
                className="w-10 h-10 rounded-full ring-1 ring-white/10"
              />
            )}
            <span className="text-lg md:text-xl font-semibold truncate">
              {home?.name}
            </span>
            <span className="text-subtext">vs</span>
            {away?.image_path && (
              <img
                src={away.image_path}
                alt={away?.name}
                className="w-10 h-10 rounded-full ring-1 ring-white/10"
              />
            )}
            <span className="text-lg md:text-xl font-semibold truncate">
              {away?.name}
            </span>
          </div>
          <div className="text-subtext text-sm">
            {fx?.data?.league?.name}
            {fx?.data?.starting_at
              ? ` • ${new Date(
                  fx.data.starting_at.replace(" ", "T")
                ).toLocaleString("da-DK", { hour12: false })}`
              : ""}
          </div>
        </div>
        <div className="text-subtext text-sm mt-2">{fx?.data?.venue?.name}</div>
      </motion.div>

      {isLoading && <div className="card p-4">Indlæser H2H-stats…</div>}
      {error && (
        <div className="card p-4 text-red-300">
          Kunne ikke hente H2H: {String(error)}
        </div>
      )}

      {h2h?.data && (
        <H2HStatsPanel
          teamAId={home?.id}
          teamBId={away?.id}
          teamAName={home?.name}
          teamBName={away?.name}
          fixtures={h2h.data}
        />
      )}
    </div>
  );
}
