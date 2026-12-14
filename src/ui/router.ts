// 以 hash 路由（#web-map、#app-site-<id>…），讓語言切換時保留目前頁面。
import { useSyncExternalStore } from 'react';

const sub = (f: () => void) => {
  window.addEventListener('hashchange', f);
  return () => window.removeEventListener('hashchange', f);
};
const get = () => decodeURIComponent(location.hash.replace(/^#/, ''));

export function useRoute(): string {
  return useSyncExternalStore(sub, get, () => '');
}

export function go(route: string) {
  if (get() === route) return;
  location.hash = route;
}

/** 解析 'web-site-xxx' → { platform:'web', page:'site', param:'xxx' } */
export function parseRoute(r: string): { platform: 'web' | 'app'; page: string; param?: string } {
  const m = /^(web|app)-([a-z]+)(?:-(.+))?$/.exec(r);
  if (!m) return { platform: 'web', page: 'home' };
  return { platform: m[1] as 'web' | 'app', page: m[2], param: m[3] };
}
