// Robust normalisering af stat-navne fra Sportmonks
// - lower-case
// - erstat alle ikke-alfanumeriske med "-"
// - map typiske aliaser til konsistente keys
const ALIASES = {
  "shots-total": "shots",
  shots_on_target: "shots_on_target",
  "shots-on-target": "shots_on_target",
  corners: "corners",
  offsides: "offsides",
  yellowcards: "yellow_cards",
  "yellow-cards": "yellow_cards",
  redcards: "red_cards",
  "red-cards": "red_cards",
  fouls: "fouls",
  throwins: "throw_ins",
  "throw-ins": "throw_ins",
  "goal-kicks": "goal_kicks",
  goalkicks: "goal_kicks",
  "free-kicks": "free_kicks",
  freekicks: "free_kicks",
  "dangerous-attacks": "dangerous_attacks",
  dangerous_attacks: "dangerous_attacks",
  "ball-possession": "ball_possession",
  ball_possession: "ball_possession",
  "total-crosses": "total_crosses",
  "successful-headers": "successful_headers",
  "successful-passes-percentage": "successful_passes_percentage",
  "shots-blocked": "shots_blocked",
  passes: "passes",
  attacks: "attacks",
};

export function normalizeStatName(st) {
  const raw =
    (st?.type?.code || st?.type?.name || `type_${st?.type_id || "x"}`) + "";
  const norm = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-"); // alt ikke-alfanumerisk -> "-"
  return ALIASES[norm] || norm;
}

// Robust talparser: henter første tal fra string (fx "55%" → 55, "12.0" → 12.0)
export function toNum(v) {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const m = v.match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }
  // fallback (nogle gange kan value være et objekt)
  try {
    const s = String(v);
    const m = s.match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  } catch {
    return null;
  }
}

// Byg H2H-aggregater.
// Hvis vi kan identificere home/away via participants → split, ellers læg i "all".
export function buildH2HAverages(fixtures) {
  const bucket = {}; // { statKey: {home:[], away:[], all:[]} }

  for (const fx of fixtures) {
    const homeId =
      fx?.participants?.find((p) => p?.meta?.location === "home")?.id || null;
    const awayId =
      fx?.participants?.find((p) => p?.meta?.location === "away")?.id || null;

    for (const st of fx.statistics || []) {
      const key = normalizeStatName(st);
      const val = toNum(st?.value);
      if (val == null || !Number.isFinite(val)) continue;

      if (!bucket[key]) bucket[key] = { home: [], away: [], all: [] };

      if (homeId && awayId) {
        const side =
          st.team_id === homeId
            ? "home"
            : st.team_id === awayId
            ? "away"
            : null;
        if (side) bucket[key][side].push(val);
        bucket[key].all.push(val); // hold samlet "all" også
      } else {
        // kan ikke afgøre side -> kun all
        bucket[key].all.push(val);
      }
    }
  }

  const out = {};
  for (const [k, v] of Object.entries(bucket)) {
    const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
    out[k] = {
      home_avg: avg(v.home),
      away_avg: avg(v.away),
      all_avg: avg(v.all),
      n_home: v.home.length,
      n_away: v.away.length,
      n_all: v.all.length,
    };
  }
  return out;
}

// Poisson værktøjer til Over/Under
export function poissonPMF(lambda, k) {
  if (!(lambda > 0) || k < 0) return 0;
  let log = -lambda;
  for (let i = 1; i <= k; i++) log += Math.log(lambda) - Math.log(i);
  return Math.exp(log);
}
export function poissonCDF(lambda, k) {
  let s = 0;
  for (let i = 0; i <= k; i++) s += poissonPMF(lambda, i);
  return s;
}
export function probOver(lambda, line) {
  if (line % 1 !== 0) return 1 - poissonCDF(lambda, Math.floor(line));
  return 1 - poissonCDF(lambda, line);
}

// Estimer λ (rate) ud fra form + H2H, med fallback til all_avg
export function estimateLambda({
  teamHomeForm,
  teamAwayForm,
  h2hAvg,
  weight = { form: 0.6, conceded: 0.2, h2h: 0.2 },
}) {
  const { form, conceded, h2h } = weight;
  const safe = (x, d = 0) => (Number.isFinite(x) ? x : d);
  return safe(
    form * safe(teamHomeForm) +
      conceded * safe(teamAwayForm) +
      h2h * safe(h2hAvg)
  );
}

export function evForOver({ lambda, line, odds = null }) {
  const p = probOver(lambda, line);
  if (!odds) return { p, ev: null, fair_odds: p > 0 ? 1 / p : null };
  return { p, ev: odds * p - 1, fair_odds: p > 0 ? 1 / p : null };
}
