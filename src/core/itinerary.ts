// 個人行程（規格 4.5 / 5.4 / 06）：本機管理 + 一致的 JSON 交換格式
import type { Itinerary, ItineraryStop } from './types';
import { HERITAGE_BY_ID } from './data/heritage';

export const ITINERARY_FORMAT_VERSION = 1;
export const QR_PREFIX = 'HG1.';
/** 直接承載資料時的景點上限（考量 QR Code 容量） */
export const MAX_QR_STOPS = 40;

const uid = () => 'it-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export function createItinerary(name: string, now = new Date()): Itinerary {
  const t = now.toISOString();
  return { id: uid(), name, createdAt: t, updatedAt: t, formatVersion: ITINERARY_FORMAT_VERSION, stops: [] };
}

const renumber = (stops: ItineraryStop[]) => stops.map((s, i) => ({ ...s, order: i + 1 }));
const touch = (it: Itinerary, stops: ItineraryStop[]): Itinerary => ({ ...it, stops: renumber(stops), updatedAt: new Date().toISOString() });

export function hasStop(it: Itinerary, heritageId: string) {
  return it.stops.some((s) => s.heritageId === heritageId);
}

/** 加入景點，已存在則略過。回傳新增數量 */
export function addStops(it: Itinerary, ids: string[]): { itinerary: Itinerary; added: number } {
  const stops = [...it.stops];
  let added = 0;
  for (const id of ids) {
    const h = HERITAGE_BY_ID[id];
    if (!h || stops.some((s) => s.heritageId === id)) continue;
    stops.push({ heritageId: id, order: stops.length + 1, lat: h.lat, lng: h.lng });
    added++;
  }
  return { itinerary: added ? touch(it, stops) : it, added };
}

export function removeStop(it: Itinerary, heritageId: string): Itinerary {
  return touch(it, it.stops.filter((s) => s.heritageId !== heritageId));
}

export function moveStop(it: Itinerary, heritageId: string, delta: number): Itinerary {
  const i = it.stops.findIndex((s) => s.heritageId === heritageId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= it.stops.length) return it;
  const stops = [...it.stops];
  [stops[i], stops[j]] = [stops[j], stops[i]];
  return touch(it, stops);
}

export function renameItinerary(it: Itinerary, name: string): Itinerary {
  return { ...it, name, updatedAt: new Date().toISOString() };
}

// ---------- 交換格式 ----------
/** QR Code 內的精簡 JSON：v 版本、id、n 名稱、c 建立、u 更新、s [景點ID, 順序, 緯度, 經度] */
export interface SharePayload {
  v: number;
  id: string;
  n: string;
  c: string;
  u: string;
  s: [string, number, number, number][];
}

export function toPayload(it: Itinerary): SharePayload {
  return {
    v: ITINERARY_FORMAT_VERSION,
    id: it.id,
    n: it.name,
    c: it.createdAt,
    u: it.updatedAt,
    s: it.stops.map((s) => [s.heritageId, s.order, +s.lat.toFixed(5), +s.lng.toFixed(5)]),
  };
}

function b64urlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s: string): string {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '==='.slice((b.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** 行程代碼（HG1. 前綴）：供複製貼上使用。超過容量時回傳 null */
export function encodeForQR(it: Itinerary): string | null {
  if (it.stops.length > MAX_QR_STOPS) return null;
  return QR_PREFIX + b64urlEncode(JSON.stringify(toPayload(it)));
}

// ---- 分享網址：QR Code 內放網址，手機相機掃描後開啟「App 下載／開啟」頁 ----
// 只用 a-z、2-7（base32），確保網址 hash 在各種環境都能完整保留
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
export function base32Encode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let out = '';
  let bits = 0;
  let val = 0;
  for (const b of bytes) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export function base32Decode(s: string): string {
  const bytes: number[] = [];
  let bits = 0;
  let val = 0;
  for (const ch of s.toLowerCase()) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('bad base32');
    val = (val << 5) | i;
    bits += 5;
    if (bits >= 8) {
      bytes.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

/** 分享頁路由名稱：#web-get-<代碼> */
export const SHARE_ROUTE = 'web-get-';
export function encodeShareCode(it: Itinerary): string | null {
  if (it.stops.length > MAX_QR_STOPS) return null;
  return base32Encode(JSON.stringify(toPayload(it)));
}
/** 產生分享網址。base 為網站公開網址（不含 hash） */
export function buildShareUrl(it: Itinerary, base: string): string | null {
  const code = encodeShareCode(it);
  return code ? `${base.split('#')[0]}#${SHARE_ROUTE}${code}` : null;
}

export type DecodeResult =
  | { ok: true; itinerary: Itinerary; valid: ItineraryStop[]; invalidIds: string[] }
  | { ok: false; error: 'format' | 'version' | 'empty' };

/** 解析 QR Code 內容（支援 HG1. 編碼或原始 JSON），並檢查景點 ID 是否有效 */
export function decodeShared(raw: string): DecodeResult {
  let p: SharePayload;
  try {
    const text = raw.trim();
    const share = new RegExp(SHARE_ROUTE + '([a-z2-7]+)', 'i').exec(text);
    const json = share ? base32Decode(share[1]) : text.startsWith(QR_PREFIX) ? b64urlDecode(text.slice(QR_PREFIX.length)) : text;
    p = JSON.parse(json);
  } catch {
    return { ok: false, error: 'format' };
  }
  if (!p || typeof p !== 'object' || !Array.isArray(p.s) || typeof p.id !== 'string') return { ok: false, error: 'format' };
  if (p.v !== ITINERARY_FORMAT_VERSION) return { ok: false, error: 'version' };
  if (p.s.length === 0) return { ok: false, error: 'empty' };
  const sorted = [...p.s].filter((r) => Array.isArray(r) && typeof r[0] === 'string').sort((a, b) => a[1] - b[1]);
  const valid: ItineraryStop[] = [];
  const invalidIds: string[] = [];
  for (const [id] of sorted) {
    const h = HERITAGE_BY_ID[id];
    if (h) {
      if (!valid.some((v) => v.heritageId === id)) valid.push({ heritageId: id, order: valid.length + 1, lat: h.lat, lng: h.lng });
    } else invalidIds.push(id);
  }
  const itinerary: Itinerary = {
    id: p.id,
    name: String(p.n || ''),
    createdAt: p.c,
    updatedAt: p.u,
    formatVersion: p.v,
    stops: valid,
  };
  return { ok: true, itinerary, valid, invalidIds };
}

/** 匯入：與本機行程合併（附加於後）或取代 */
export function mergeImport(local: Itinerary, incoming: ItineraryStop[], mode: 'append' | 'replace'): { itinerary: Itinerary; added: number } {
  const base = mode === 'replace' ? { ...local, stops: [] } : local;
  return addStops(base, incoming.map((s) => s.heritageId));
}

// ---------- 本機儲存（Web 與 App 各自獨立） ----------
export function loadItinerary(key: string, fallbackName: string): Itinerary {
  try {
    const s = localStorage.getItem(key);
    if (s) {
      const it = JSON.parse(s) as Itinerary;
      if (it && Array.isArray(it.stops)) return it;
    }
  } catch {
    /* localStorage 不可用時以記憶體保存 */
  }
  return createItinerary(fallbackName);
}
export function saveItinerary(key: string, it: Itinerary) {
  try {
    localStorage.setItem(key, JSON.stringify(it));
  } catch {
    /* ignore */
  }
}
