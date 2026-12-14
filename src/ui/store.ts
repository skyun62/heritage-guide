// 本機行程狀態：Web 與 App 各自一份（不做帳號同步），以 QR Code 交換。
import { useSyncExternalStore } from 'react';
import type { Itinerary } from '../core/types';
import * as I from '../core/itinerary';
import * as F from '../core/favorites';
import { HERITAGE_BY_ID } from '../core/data/heritage';
import { TOUR_BY_ID } from '../core/data/tours';

export type Platform = 'web' | 'app';

function makeStore(platform: Platform) {
  const key = `hg.${platform}.itinerary.v1`;
  let state: Itinerary = I.loadItinerary(key, platform === 'web' ? '我的文化散步' : '我的現地導覽');
  const subs = new Set<() => void>();
  const set = (next: Itinerary) => {
    state = next;
    I.saveItinerary(key, state);
    subs.forEach((f) => f());
  };
  return {
    get: () => state,
    subscribe: (f: () => void) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    add: (ids: string[]) => {
      const r = I.addStops(state, ids);
      set(r.itinerary);
      return r.added;
    },
    remove: (id: string) => set(I.removeStop(state, id)),
    move: (id: string, d: number) => set(I.moveStop(state, id, d)),
    rename: (name: string) => set(I.renameItinerary(state, name)),
    importStops: (stops: Itinerary['stops'], mode: 'append' | 'replace') => {
      const r = I.mergeImport(state, stops, mode);
      set(r.itinerary);
      return r.added;
    },
  };
}

export const stores = { web: makeStore('web'), app: makeStore('app') };
export type TripStore = ReturnType<typeof makeStore>;

export function useTrip(platform: Platform): [Itinerary, TripStore] {
  const s = stores[platform];
  const it = useSyncExternalStore(s.subscribe, s.get, s.get);
  return [it, s];
}

// ---------- 愛心收藏（本機保存，Web 與 App 各一份） ----------
function makeFavStore(platform: Platform) {
  const key = `hg.${platform}.favorites.v1`;
  let state: F.Favorites = F.emptyFavorites();
  try {
    const s = localStorage.getItem(key);
    if (s) state = F.sanitizeFavorites(JSON.parse(s), { sites: (id) => !!HERITAGE_BY_ID[id], tours: (id) => !!TOUR_BY_ID[id] });
  } catch {
    /* localStorage 不可用時以記憶體保存 */
  }
  const subs = new Set<() => void>();
  return {
    get: () => state,
    subscribe: (f: () => void) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    /** 回傳切換後是否為收藏狀態 */
    toggle: (kind: F.FavKind, id: string) => {
      state = F.toggleFav(state, kind, id);
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        /* ignore */
      }
      subs.forEach((f) => f());
      return F.isFav(state, kind, id);
    },
  };
}

export const favStores = { web: makeFavStore('web'), app: makeFavStore('app') };
export type FavStore = ReturnType<typeof makeFavStore>;

export function useFavorites(platform: Platform): [F.Favorites, FavStore] {
  const s = favStores[platform];
  const f = useSyncExternalStore(s.subscribe, s.get, s.get);
  return [f, s];
}
