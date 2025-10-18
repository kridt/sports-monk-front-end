import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  fetchLeagues,
  fetchUpcomingByLeagueBetween,
  todayISO,
  plusDaysISO,
} from "../lib/api";
import { getStarred, toggleStar, isStarred } from "../lib/star";
import { getNames } from "../utils/teams";
import { fmt } from "../utils/time";
import { motion, AnimatePresence } from "framer-motion";

export default function Leagues() {
  const [stars, setStars] = useState(getStarred());
  const { data, isLoading, error } = useQuery({
    queryKey: ["leagues"],
    queryFn: fetchLeagues,
  });

  const leagues = useMemo(
    () => (data?.data ?? []).filter((l) => l.currentseason),
    [data]
  );
  const starred = leagues.filter((l) => stars.includes(l.id));
  const others = leagues.filter((l) => !stars.includes(l.id));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Leagues</h1>

      {isLoading && <div className="card p-6">Loading leagues…</div>}
      {error && (
        <div className="card p-6 text-red-300">Failed: {String(error)}</div>
      )}

      <section>
        <h2 className="uppercase text-subtext mb-2 text-xs tracking-wide">
          Starred
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          <AnimatePresence>
            {starred.map((l) => (
              <LeagueCard
                key={l.id}
                league={l}
                onToggle={() => setStars(toggleStar(l.id))}
              />
            ))}
          </AnimatePresence>
        </div>
      </section>

      <section>
        <h2 className="uppercase text-subtext mb-2 text-xs tracking-wide">
          All
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {others.map((l) => (
            <div key={l.id} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-text">{l.name}</div>
                  <div className="text-subtext text-sm">{l.country?.name}</div>
                </div>
                <button
                  onClick={() => setStars(toggleStar(l.id))}
                  className={`px-3 py-1 rounded-full border ${
                    isStarred(l.id)
                      ? "border-accent text-accent"
                      : "border-line text-subtext"
                  } hover:border-accent hover:text-accent`}
                >
                  ★
                </button>
              </div>
              <Link
                to={`/league/${l.id}`}
                className="block mt-3 underline underline-offset-4 text-accent"
              >
                Open
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function LeagueCard({ league, onToggle }) {
  const from = todayISO();
  const to = plusDaysISO(100);

  const { data, isLoading } = useQuery({
    queryKey: ["upcomingBetween", league.id, from, to],
    queryFn: () => fetchUpcomingByLeagueBetween(league.id, from, to),
  });

  return (
    <motion.div layout className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-medium text-text">{league.name}</div>
          <div className="text-subtext text-sm">{league.country?.name}</div>
        </div>
        <button
          onClick={onToggle}
          className="px-3 py-1 rounded-full border border-accent text-accent"
        >
          ★
        </button>
      </div>

      <div className="mt-3 text-subtext text-xs uppercase tracking-wide">
        Next 10 fixtures
      </div>
      <ul className="mt-2 space-y-2">
        {isLoading && <li className="text-subtext">Loading…</li>}
        {(data?.data ?? []).map((fx) => {
          const { home, away } = getNames(fx);
          return (
            <li key={fx.id}>
              <Link
                to={`/fixture/${fx.id}`}
                className="flex items-center justify-between p-2 rounded-md hover:bg-white/5"
              >
                <span className="text-text">
                  {home}
                  <span className="text-subtext mx-2">vs</span>
                  {away}
                </span>
                <span className="text-subtext text-sm">
                  {fmt(fx.starting_at)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.div>
  );
}
