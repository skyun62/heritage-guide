// 展示用地圖（Map API 介接點）。
// 正式版可將此元件替換為 Google Maps / Leaflet / 既有 GIS 圖台，props 介面保持不變；
// 展示版自繪簡化底圖（河川、主要道路、歷史街區），所以不依賴外部圖磚與金鑰。
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { distanceM, formatDistance } from '../core/geo';
import type { LatLng } from '../core/types';
import { Icon } from './Icon';
import { useI18n } from './i18n';
import type { StrKey } from '../core/i18n/strings';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** 顯示在點位上的文字（序號）；省略則顯示圓點 */
  badge?: string;
  dim?: boolean;
  radiusM?: number;
}

const LAT0 = 25.045;
const LNG0 = 121.512;
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const KY = 110574;
const proj = (p: { lat: number; lng: number }) => ({ x: (p.lng - LNG0) * KX, y: -(p.lat - LAT0) * KY });
type LL = [number, number];
const path = (pts: LL[], close = false) =>
  pts.map(([lat, lng], i) => {
    const { x, y } = proj({ lat, lng });
    return `${i ? 'L' : 'M'}${x.toFixed(0)} ${y.toFixed(0)}`;
  }).join(' ') + (close ? 'Z' : '');

const RIVER: LL[] = [[25.092, 121.5062], [25.075, 121.508], [25.064, 121.5072], [25.057, 121.5071], [25.05, 121.5045], [25.043, 121.4975], [25.036, 121.4935], [25.028, 121.495], [25.02, 121.503], [25.013, 121.5135], [25.008, 121.525], [25.005, 121.533], [24.999, 121.541]];
const KEELUNG: LL[] = [[25.09, 121.5068], [25.086, 121.515], [25.083, 121.525], [25.079, 121.535], [25.083, 121.545], [25.077, 121.558]];
const ROADS: LL[][] = [
  [[25.0465, 121.505], [25.0465, 121.545]],
  [[25.044, 121.5225], [25.085, 121.5235], [25.106, 121.527]],
  [[25.048, 121.5112], [25.07, 121.5112]],
  [[25.048, 121.5135], [25.08, 121.5135]],
  [[25.0575, 121.5075], [25.0575, 121.524]],
  [[25.0535, 121.5075], [25.0525, 121.524]],
  [[25.049, 121.5077], [25.03, 121.5066]],
  [[25.0325, 121.5175], [25.0085, 121.5385]],
  [[25.0335, 121.497], [25.0262, 121.545]],
  [[25.0395, 121.512], [25.0385, 121.545]],
  [[25.045, 121.533], [25.016, 121.533]],
  [[25.05, 121.517], [25.09, 121.519]],
  [[25.1, 121.524], [25.105, 121.537]],
  [[25.042, 121.5015], [25.042, 121.5155]],
];
const PARKS: LL[][] = [
  [[25.0437, 121.5143], [25.0437, 121.5168], [25.0405, 121.5168], [25.0405, 121.5143]],
  [[25.0342, 121.508], [25.0342, 121.512], [25.031, 121.512], [25.031, 121.508]],
  [[25.1055, 121.5275], [25.106, 121.534], [25.1005, 121.5345], [25.1, 121.528]],
];
const DISTRICTS: { name: StrKey; pts: LL[] }[] = [
  { name: 'nav.home', pts: [[25.0625, 121.5075], [25.0625, 121.5145], [25.053, 121.5145], [25.053, 121.508]] },
  { name: 'nav.home', pts: [[25.0405, 121.4965], [25.0405, 121.5045], [25.0345, 121.5045], [25.0345, 121.4975]] },
  { name: 'nav.home', pts: [[25.0485, 121.5065], [25.0485, 121.5185], [25.0365, 121.5185], [25.0365, 121.5065]] },
  { name: 'nav.home', pts: [[25.0275, 121.517], [25.0275, 121.534], [25.017, 121.534], [25.017, 121.517]] },
];
const DISTRICT_NAMES: Record<string, string[]> = {
  // zh-TW, en, ja, ko
  dadaocheng: ['大稻埕', 'Dadaocheng', '大稲埕', '다다오청'],
  bangka: ['艋舺', 'Bangka', '艋舺', '멍자'],
  walled: ['府城城內', 'Old Walled City', '府城城内', '부성 성내'],
  chengnan: ['城南', 'Chengnan', '城南', '청난'],
  river: ['淡水河', 'Tamsui River', '淡水河', '단수이강'],
  keelung: ['基隆河', 'Keelung River', '基隆河', '지룽강'],
  shilin: ['士林', 'Shilin', '士林', '스린'],
};
const DISTRICT_KEYS = ['dadaocheng', 'bangka', 'walled', 'chengnan'];
const LABELS: { key: string; at: LL }[] = [
  { key: 'dadaocheng', at: [25.0612, 121.5128] },
  { key: 'bangka', at: [25.0412, 121.4985] },
  { key: 'walled', at: [25.0477, 121.5165] },
  { key: 'chengnan', at: [25.0283, 121.528] },
  { key: 'river', at: [25.07, 121.5048] },
  { key: 'keelung', at: [25.0875, 121.528] },
  { key: 'shilin', at: [25.097, 121.522] },
];
// 街區細部：在主要歷史街區內產生示意巷道與街廓
const STREETS: LL[][] = [];
const BLOCKS: LL[][] = [];
for (const [s0, w0, n0, e0] of [
  [25.051, 121.5065, 25.066, 121.524],
  [25.033, 121.4965, 25.0415, 121.507],
  [25.035, 121.5065, 25.0495, 121.53],
  [25.016, 121.515, 25.031, 121.537],
] as const) {
  for (let la = s0; la <= n0; la += 0.0016) STREETS.push([[la, w0], [la, e0]]);
  for (let lo = w0; lo <= e0; lo += 0.0019) STREETS.push([[s0, lo], [n0, lo]]);
  for (let la = s0; la < n0 - 0.0016; la += 0.0016)
    for (let lo = w0; lo < e0 - 0.0019; lo += 0.0019)
      if ((Math.round(la * 1e4) + Math.round(lo * 1e4)) % 3 !== 0)
        BLOCKS.push([[la + 0.0003, lo + 0.0003], [la + 0.0003, lo + 0.0016], [la + 0.0013, lo + 0.0016], [la + 0.0013, lo + 0.0003]]);
}
const WALL: LL[] = [[25.0485, 121.5065], [25.0485, 121.5185], [25.0365, 121.5185], [25.0365, 121.5065]];
const RAIL: LL[] = [[25.0478, 121.493], [25.0478, 121.517], [25.0495, 121.546]];

export interface MapLayers {
  heritage: boolean;
  districts: boolean;
  oldmap: boolean;
  route: boolean;
}

interface Props {
  markers: MapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  route?: LatLng[];
  user?: LatLng | null;
  showFences?: boolean;
  fitKey?: string;
  /** 依據 fitTo 範圍縮放；預設為所有點位 */
  fitTo?: LatLng[];
  layerControl?: boolean;
  initialLayers?: Partial<MapLayers>;
  className?: string;
  children?: ReactNode;
  /** 跟隨使用者位置 */
  follow?: boolean;
}

const LANG_IDX = { 'zh-TW': 0, en: 1, ja: 2, ko: 3 } as const;

export function MapView({ markers, selectedId, onSelect, route, user, showFences, fitKey, fitTo, layerControl, initialLayers, className = '', children, follow }: Props) {
  const { t, lang } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 400 });
  const [view, setView] = useState({ cx: 0, cy: 0, s: 0.12 });
  const [layers, setLayers] = useState<MapLayers>({ heritage: true, districts: true, oldmap: false, route: true, ...initialLayers });
  const [layerOpen, setLayerOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  const uid = useId();
  const baseS = useRef(0.12);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 600, h: el.clientHeight || 400 }));
    ro.observe(el);
    setSize({ w: el.clientWidth || 600, h: el.clientHeight || 400 });
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    const pts = (fitTo && fitTo.length ? fitTo : markers).map(proj);
    if (!pts.length) return;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const pad = 70;
    const s = Math.min((size.w - pad * 2) / Math.max(maxX - minX, 700), (size.h - pad * 2) / Math.max(maxY - minY, 700));
    baseS.current = clampS(s);
    setView({ cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, s: clampS(s) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, size.w, size.h]);

  useEffect(() => {
    fit();
  }, [fit]);

  useEffect(() => {
    if (follow && user) {
      const p = proj(user);
      setView((v) => ({ ...v, cx: p.x, cy: p.y }));
    }
  }, [follow, user]);

  const zoomPct = Math.round((view.s / baseS.current) * 100);
  const firstZoom = useRef(true);
  useEffect(() => {
    if (firstZoom.current) {
      firstZoom.current = false;
      return;
    }
    const id = window.setTimeout(() => setAnnounce(t('map.zoomed', { p: zoomPct })), 400);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomPct]);
  useEffect(() => {
    const m = markers.find((x) => x.id === selectedId);
    if (m) setAnnounce(t('map.selected', { name: m.label }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const toScreen = (p: LatLng) => {
    const q = proj(p);
    return { x: (q.x - view.cx) * view.s + size.w / 2, y: (q.y - view.cy) * view.s + size.h / 2 };
  };

  const zoomAt = (factor: number, sx = size.w / 2, sy = size.h / 2) =>
    setView((v) => {
      const s = clampS(v.s * factor);
      const wx = v.cx + (sx - size.w / 2) / v.s;
      const wy = v.cy + (sy - size.h / 2) / v.s;
      return { s, cx: wx - (sx - size.w / 2) / s, cy: wy - (sy - size.h / 2) / s };
    });
  const pan = (dx: number, dy: number) => setView((v) => ({ ...v, cx: v.cx + dx / v.s, cy: v.cy + dy / v.s }));

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, .map-overlay, .map-card')) return;
    drag.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    setView((v) => ({ ...v, cx: d.cx - dx / v.s, cy: d.cy - dy / v.s }));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) onSelect?.(null);
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const step = 80;
    const k: Record<string, () => void> = {
      ArrowLeft: () => pan(-step, 0),
      ArrowRight: () => pan(step, 0),
      ArrowUp: () => pan(0, -step),
      ArrowDown: () => pan(0, step),
      '+': () => zoomAt(1.25),
      '=': () => zoomAt(1.25),
      '-': () => zoomAt(0.8),
      '0': fit,
      '?': () => setHelpOpen((v) => !v),
      Escape: () => (helpOpen ? setHelpOpen(false) : onSelect?.(null)),
    };
    if (k[e.key]) {
      e.preventDefault();
      k[e.key]();
    }
  };

  const g = `translate(${size.w / 2 - view.cx * view.s} ${size.h / 2 - view.cy * view.s}) scale(${view.s})`;
  const li = LANG_IDX[lang];
  const routePts = useMemo(() => (route ?? []).map(proj), [route]);

  return (
    <div className={`map ${className}`}>
      <div
        ref={box}
        className="map-canvas"
        tabIndex={0}
        role="application"
        aria-roledescription="map"
        aria-label={t('map.label')}
        aria-describedby={`${uid}-sum`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => {
          const r = box.current!.getBoundingClientRect();
          zoomAt(1.6, e.clientX - r.left, e.clientY - r.top);
        }}
        onKeyDown={onKey}
      >
        <svg width={size.w} height={size.h} aria-hidden="true">
          <defs>
            <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#8c7a6b" strokeWidth="1" opacity=".35" />
            </pattern>
          </defs>
          <rect width={size.w} height={size.h} className="m-land" />
          {layers.oldmap && <rect width={size.w} height={size.h} className="m-old" />}
          <g transform={g}>
            {PARKS.map((p, i) => (
              <path key={i} d={path(p, true)} className="m-park" />
            ))}
            <path d={BLOCKS.map((b) => path(b, true)).join(' ')} className="m-block" />
            <path d={STREETS.map((r) => path(r)).join(' ')} className="m-street" vectorEffect="non-scaling-stroke" />
            <path d={path(RIVER)} className="m-river" strokeWidth={230} />
            <path d={path(KEELUNG)} className="m-river" strokeWidth={130} />
            {ROADS.map((r, i) => (
              <path key={i} d={path(r)} className="m-road" vectorEffect="non-scaling-stroke" />
            ))}
            {layers.districts &&
              DISTRICTS.map((d, i) => <path key={i} d={path(d.pts, true)} className="m-district" vectorEffect="non-scaling-stroke" />)}
            {layers.oldmap && (
              <>
                <path d={path(WALL, true)} className="m-wall" vectorEffect="non-scaling-stroke" />
                <path d={path(WALL, true)} fill="url(#hatch)" />
                <path d={path(RAIL)} className="m-rail" vectorEffect="non-scaling-stroke" />
              </>
            )}
            {showFences &&
              markers.map((m) =>
                m.radiusM ? (() => {
                  const p = proj(m);
                  return <circle key={'f' + m.id} cx={p.x} cy={p.y} r={m.radiusM} className="m-fence" vectorEffect="non-scaling-stroke" />;
                })() : null
              )}
            {layers.route && routePts.length > 1 && (
              <path d={routePts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ')} className="m-route" vectorEffect="non-scaling-stroke" />
            )}
          </g>
          {LABELS.filter((l) => layers.districts || !DISTRICT_KEYS.includes(l.key)).map((l) => {
            const p = toScreen({ lat: l.at[0], lng: l.at[1] });
            return (
              <text key={l.key} x={p.x} y={p.y} className={l.key === 'river' || l.key === 'keelung' ? 'm-label m-label-water' : 'm-label'}>
                {DISTRICT_NAMES[l.key][li]}
              </text>
            );
          })}
          {layers.oldmap && (() => {
            const p = toScreen({ lat: 25.0489, lng: 121.5068 });
            return (
              <text x={p.x} y={p.y - 6} className="m-label m-label-old">
                {['清代府城城牆位置（示意）', 'Qing city wall (illustrative)', '清代の城壁位置（イメージ）', '청대 성벽 위치 (참고)'][li]}
              </text>
            );
          })()}
        </svg>

        {layers.heritage &&
          markers.map((m) => {
            const p = toScreen(m);
            if (p.x < -40 || p.y < -40 || p.x > size.w + 40 || p.y > size.h + 40) return null;
            const sel = m.id === selectedId;
            return (
              <button
                key={m.id}
                type="button"
                className={`marker ${sel ? 'is-selected' : ''} ${m.dim ? 'is-dim' : ''} ${m.badge ? 'has-badge' : ''}`}
                style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
                aria-label={m.badge ? `${m.badge}. ${m.label}` : m.label}
                aria-pressed={sel}
                onClick={() => onSelect?.(sel ? null : m.id)}
              >
                <span className="marker-dot">{m.badge ?? ''}</span>
                {sel && <span className="marker-name">{m.label}</span>}
              </button>
            );
          })}

        {user && (() => {
          const p = toScreen(user);
          return (
            <div className="me" style={{ transform: `translate(${p.x}px, ${p.y}px)` }} role="img" aria-label={t('map.you')}>
              <span className="me-pulse" />
              <span className="me-dot" />
            </div>
          );
        })()}
      </div>

      <div className="map-overlay map-tools">
        <button type="button" className="map-tool" onClick={() => zoomAt(1.3)} aria-label={t('map.zoomIn')} title={t('map.zoomIn')}>
          <Icon name="plus" />
        </button>
        <button type="button" className="map-tool" onClick={() => zoomAt(1 / 1.3)} aria-label={t('map.zoomOut')} title={t('map.zoomOut')}>
          <Icon name="minus" />
        </button>
        <button type="button" className="map-tool" onClick={fit} aria-label={t('map.reset')} title={t('map.reset')}>
          <Icon name="compass" />
        </button>
        <button type="button" className={`map-tool ${helpOpen ? 'is-on' : ''}`} onClick={() => setHelpOpen((v) => !v)} aria-expanded={helpOpen} aria-controls={`${uid}-keys`} aria-label={t('map.keys')} title={t('map.keys')}>
          <span className="kbd-icon" aria-hidden="true">?</span>
        </button>
        {layerControl && (
          <button type="button" className={`map-tool ${layerOpen ? 'is-on' : ''}`} onClick={() => setLayerOpen((v) => !v)} aria-expanded={layerOpen} aria-label={t('map.layers')} title={t('map.layers')}>
            <Icon name="layers" />
          </button>
        )}
      </div>
      {layerControl && layerOpen && (
        <fieldset className="map-overlay map-layers">
          <legend>{t('map.layers')}</legend>
          {(['heritage', 'districts', 'oldmap', 'route'] as const).map((k) => (
            <label key={k} className="check">
              <input type="checkbox" checked={layers[k]} onChange={(e) => setLayers((l) => ({ ...l, [k]: e.target.checked }))} />
              <span>{t(`layer.${k}` as StrKey)}</span>
            </label>
          ))}
        </fieldset>
      )}
      {helpOpen && (
        <div className="map-overlay map-keys" id={`${uid}-keys`} role="region" aria-label={t('map.keys')}>
          <table className="keys">
            <tbody>
              {(
                [
                  ['← ↑ → ↓', 'map.k.move'],
                  ['+ / −', 'map.k.zoom'],
                  ['0', 'map.k.reset'],
                  ['Tab / Enter', 'map.k.tab'],
                  ['Esc', 'map.k.esc'],
                  ['?', 'map.k.help'],
                ] as [string, StrKey][]
              ).map(([k, d]) => (
                <tr key={k}>
                  <th scope="row">
                    <kbd>{k}</kbd>
                  </th>
                  <td>{t(d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <span className="map-attr">© 展示底圖・示意比例</span>
      <p id={`${uid}-sum`} className="sr-only">
        {t('map.summary', { n: markers.length })}
      </p>
      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>
      {children}
      <div className="map-alt">
        <button type="button" className="map-alt-btn" aria-expanded={listOpen} aria-controls={`${uid}-list`} onClick={() => setListOpen((v) => !v)}>
          <Icon name="list" size={16} />
          {listOpen ? t('map.listHide') : t('map.list', { n: markers.length })}
        </button>
      </div>
      {listOpen && (
        <ol className="map-list" id={`${uid}-list`} aria-label={t('map.label')}>
          {markers.map((m) => (
            <li key={m.id}>
              <button type="button" aria-pressed={m.id === selectedId} onClick={() => onSelect?.(m.id === selectedId ? null : m.id)}>
                {m.badge && <span className="map-list-n">{m.badge}</span>}
                <span>{m.label}</span>
                {user && <span className="muted small">{formatDistance(distanceM(user, m))}</span>}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function clampS(s: number) {
  return Math.min(2.5, Math.max(0.015, s));
}
