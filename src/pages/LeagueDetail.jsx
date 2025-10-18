import React from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  fetchUpcomingByLeagueBetween,
  todayISO,
  plusDaysISO,
} from "../lib/api";
import { getNames } from "../utils/teams";
import { fmt } from "../utils/time";

export default function LeagueDetail() {
  const { id } = useParams();
  const from = todayISO();
  const to = plusDaysISO(100);

  const { data, isLoading, error } = useQuery({
    queryKey: ["league-upcoming-between", id, from, to],
    queryFn: () => fetchUpcomingByLeagueBetween(id, from, to),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">League fixtures</h1>
      {isLoading && <div className="card p-6">Loading…</div>}
      {error && (
        <div className="card p-6 text-red-300">Failed: {String(error)}</div>
      )}
      <div className="grid gap-3">
        {(data?.data ?? []).map((fx) => {
          const { home, away } = getNames(fx);
          return (
            <Link
              key={fx.id}
              to={`/fixture/${fx.id}`}
              className="card p-4 hover:outline hover:outline-1 hover:outline-accent/40"
            >
              <div className="flex items-center justify-between">
                <div className="font-medium text-text">
                  {home}
                  <span className="text-subtext mx-2">vs</span>
                  {away}
                </div>
                <div className="text-subtext text-sm">
                  {fmt(fx.starting_at)}
                </div>
              </div>
              <div className="text-subtext text-sm mt-1">{fx.venue?.name}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
