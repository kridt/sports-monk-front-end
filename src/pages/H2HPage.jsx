import React from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchH2HStats } from "../lib/api";
import H2HStatsPanel from "../components/H2HStatsPanel.jsx";

export default function H2HPage() {
  const { a, b } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["h2h-direct", a, b],
    queryFn: () => fetchH2HStats(a, b),
    retry: 1,
  });

  return (
    <div className="space-y-6">
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="text-[18px] font-semibold">
            H2H • Team {a} vs Team {b}
          </div>
          <Link to="/" className="text-accent underline underline-offset-4">
            Til forsiden
          </Link>
        </div>
        <div className="text-subtext text-sm mt-1">
          Seneste 10 indbyrdes kampe (med statistics)
        </div>
      </div>

      {isLoading && <div className="card p-4">Indlæser H2H-stats…</div>}
      {error && (
        <div className="card p-4 text-red-300">
          Kunne ikke hente H2H: {String(error)}
        </div>
      )}

      {data?.data && (
        <H2HStatsPanel
          teamAId={Number(a)}
          teamBId={Number(b)}
          teamAName={`Team ${a}`}
          teamBName={`Team ${b}`}
          fixtures={data.data}
        />
      )}
    </div>
  );
}
