// 愛心收藏：景點與主題遊程，存在本機（不需登入）。Web 與 App 各自一份。
export type FavKind = 'sites' | 'tours';
export interface Favorites {
  sites: string[];
  tours: string[];
}

export const emptyFavorites = (): Favorites => ({ sites: [], tours: [] });

export function isFav(f: Favorites, kind: FavKind, id: string): boolean {
  return f[kind].includes(id);
}

/** 切換收藏；新收藏排在最前面。 */
export function toggleFav(f: Favorites, kind: FavKind, id: string): Favorites {
  const list = f[kind];
  const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
  return { ...f, [kind]: next };
}

/** 去掉重複與已不存在的 id（例如資料下架）。 */
export function sanitizeFavorites(raw: unknown, valid: { sites: (id: string) => boolean; tours: (id: string) => boolean }): Favorites {
  const out = emptyFavorites();
  if (!raw || typeof raw !== 'object') return out;
  for (const kind of ['sites', 'tours'] as const) {
    const arr = (raw as Record<string, unknown>)[kind];
    if (!Array.isArray(arr)) continue;
    out[kind] = [...new Set(arr.filter((x): x is string => typeof x === 'string' && valid[kind](x)))];
  }
  return out;
}

export function favCount(f: Favorites): number {
  return f.sites.length + f.tours.length;
}
