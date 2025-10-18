// Returnér {home, away} robust – først via participants, ellers split af name: "A vs B"
export function getNames(fx) {
  const home = fx?.participants?.find(
    (p) => p?.meta?.location === "home"
  )?.name;
  const away = fx?.participants?.find(
    (p) => p?.meta?.location === "away"
  )?.name;
  if (home || away) return { home: home ?? "—", away: away ?? "—" };

  if (typeof fx?.name === "string") {
    const parts = fx.name.split(/ vs /i);
    if (parts.length === 2)
      return { home: parts[0].trim(), away: parts[1].trim() };
  }
  return { home: "Home", away: "Away" };
}
