const KEY = "starred_leagues";
export const getStarred = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};
export const isStarred = (id) => getStarred().includes(Number(id));
export const toggleStar = (id) => {
  const set = new Set(getStarred());
  set.has(Number(id)) ? set.delete(Number(id)) : set.add(Number(id));
  const arr = [...set];
  localStorage.setItem(KEY, JSON.stringify(arr));
  return arr;
};
