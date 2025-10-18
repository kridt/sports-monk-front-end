// Stabilt "dd.MM.yyyy, HH.mm.ss" – håndterer "YYYY-MM-DD HH:mm:ss"
export const fmt = (isoOrSql) => {
  const iso =
    typeof isoOrSql === "string" ? isoOrSql.replace(" ", "T") : isoOrSql;
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(
    d.getMonth() + 1
  )}.${d.getFullYear()}, ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(
    d.getSeconds()
  )}`;
};
