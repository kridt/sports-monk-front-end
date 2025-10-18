const buildUrl = (path, params = {}) => {
  const q = new URLSearchParams(params);
  return `/api${path}${q.size ? `?${q.toString()}` : ""}`;
};

const API = (path, params = {}) => {
  const url = buildUrl(path, params);
  return fetch(url).then(async (r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
};

export const fetchLeagues = () =>
  API("/leagues", { include: "country;currentseason" });

export const fetchUpcomingByLeagueBetween = (
  leagueId,
  fromISO,
  toISO,
  page = 1
) =>
  API(`/fixtures/between/${fromISO}/${toISO}`, {
    filters: `fixtureLeagues:${leagueId}`,
    sortBy: "starting_at",
    order: "asc",
    per_page: 10,
    page,
    include: "participants;venue",
  });

/** Minimal header for current fixture (teams, league, venue) */
export const fetchFixtureHeader = (id) =>
  API(`/fixtures/${id}`, { include: "participants;league;venue" });

/** H2H last 10 incl. statistics + participants (for logo + home/away in rows) */
export const fetchH2HStats = (teamA, teamB) =>
  API(`/fixtures/head-to-head/${teamA}/${teamB}`, {
    include: "statistics;participants",
    per_page: 10,
    order: "desc",
    timezone: "Europe/Copenhagen",
  });

/** Helpers some pages use */
export function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}
export function plusDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
