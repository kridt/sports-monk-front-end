let _cache = null;

/** Normaliser gruppenavne og felt-typer fra types.json */
function normalizeType(t) {
  const statGroupRaw = t.stat_group;
  let stat_group = statGroupRaw;
  if (statGroupRaw === "NULL" || statGroupRaw === "") stat_group = null;
  if (typeof stat_group === "string") stat_group = stat_group.toLowerCase();

  // pæn titel – brug name hvis den er der, ellers afled fra code
  const name =
    t.name || (t.code ? t.code.replace(/[-_]/g, " ") : `Type ${t.id}`);

  // et par “sportsbook”-venlige display-navne
  const nice = {
    "shots-on-target": "Shots on Goal",
    "shots-off-target": "Shots off Goal",
    corners: "Corner Kicks",
    throwins: "Throw-ins",
    "goals-kicks": "Goal Kicks",
    yellowcards: "Yellow Cards",
    redcards: "Red Cards",
    offsides: "Offsides",
    "shots-total": "Total Shots",
    "ball-possession": "Ball Possession %",
  };
  const display_name = nice[t.code] || name;

  return {
    id: Number(t.id),
    code: t.code || null,
    developer_name: t.developer_name || null,
    model_type: t.model_type || null,
    stat_group,
    name: display_name,
    raw_name: t.name || null,
  };
}

/**
 * Loader /types.json fra public/, filtrerer til model_type === "statistic",
 * normaliserer felter og bygger lookup:
 *  - list: array af normaliserede typer
 *  - byId: Map<number, type>
 */
export async function loadTypes() {
  if (_cache) return _cache;

  const res = await fetch("/types.json");
  if (!res.ok) throw new Error("Failed to load /types.json");
  const json = await res.json();
  const all = Array.isArray(json?.data) ? json.data : [];

  // Kun statistik-typer – alt andet smider vi væk
  const statsOnly = all.filter((t) => t?.model_type === "statistic");
  const list = statsOnly.map(normalizeType);

  const byId = new Map(list.map((t) => [t.id, t]));
  _cache = { list, byId };
  return _cache;
}

/** Synk lookup – virker efter loadTypes har været kaldt mindst én gang */
export function getTypeByIdSync(id) {
  if (!_cache) return null;
  return _cache.byId.get(Number(id)) || null;
}
