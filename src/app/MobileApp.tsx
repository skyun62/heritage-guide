import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { HeritageCategory, Lang, LatLng } from '../core/types';
import { LANGS } from '../core/types';
import { HERITAGE, HERITAGE_BY_ID } from '../core/data/heritage';
import { LOCATION_NOTIFICATIONS, TOURS, TOUR_BY_ID } from '../core/data/tours';
import { LANG_NAMES } from '../core/i18n/strings';
import type { StrKey } from '../core/i18n/strings';
import { distanceM, formatDistance, interpolateRoute, routeLengthM } from '../core/geo';
import { ProximityMonitor } from '../core/proximity';
import {
  INTEGRATIONS,
  audioLangsFor,
  browserLocation,
  createPlayer,
  getAudioGuide,
  requestSystemNotify,
  sendSystemNotify,
  systemNotifyPermission,
  type GuidePlayer,
  type LocationStatus,
  type NotifyPermission,
  type PlayerState,
} from '../core/services';
import { SourceLinks, SourceTag, SwipeRow } from '../ui/components';
import { AddToTrip, Button, FavButton, PhotoCredit, CategoryChips, Chip, Empty, FallbackNote, HeritageCard, IconButton, LangSwitcher, LiveNotices, ML, MockBadge, Modal, TranslationMeta, useToast } from '../ui/components';
import { Icon, type IconName } from '../ui/Icon';
import { MapView } from '../ui/MapView';
import { ImportPanel, SharePanel } from '../ui/qr';
import { go } from '../ui/router';
import { pick, useI18n } from '../ui/i18n';
import { useFavorites, useTrip } from '../ui/store';
import { TripList, matches } from '../web/WebApp';

// ======================= 現地導覽狀態（定位、散步模擬、鄰近提醒） =======================
interface LogEntry {
  id: string;
  at: number;
  heritageId: string;
  suppressed: boolean;
  via: 'system' | 'in-app';
}
interface FieldCtx {
  pos: LatLng | null;
  locMode: 'sim' | 'real';
  locStatus: LocationStatus;
  useReal: () => void;
  useSim: () => void;
  walkTour: string | null;
  walkProgress: number;
  startWalk: (tourId: string) => void;
  stopWalk: () => void;
  proximityOn: boolean;
  setProximityOn: (v: boolean) => void;
  cooldownMin: number;
  setCooldownMin: (n: number) => void;
  notifyPerm: NotifyPermission;
  requestNotify: () => void;
  banner: string | null;
  dismissBanner: () => void;
  log: LogEntry[];
}
const Field = createContext<FieldCtx | null>(null);
const useField = () => useContext(Field)!;

/** 模擬定位起點：大稻埕碼頭附近 */
const SIM_START: LatLng = { lat: 25.0566, lng: 121.5091 };

function FieldProvider({ children }: { children: ReactNode }) {
  const { lang, t, p } = useI18n();
  const [pos, setPos] = useState<LatLng | null>(SIM_START);
  const [locMode, setLocMode] = useState<'sim' | 'real'>('sim');
  const [locStatus, setLocStatus] = useState<LocationStatus>('simulated');
  const [walkTour, setWalkTour] = useState<string | null>(null);
  const [walkProgress, setWalkProgress] = useState(0);
  const [proximityOn, setProximityOn] = useState(true);
  const [cooldownMin, setCooldownMinState] = useState(30);
  const [notifyPerm, setNotifyPerm] = useState<NotifyPermission>(systemNotifyPermission());
  const [banner, setBanner] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const monitor = useRef(new ProximityMonitor(LOCATION_NOTIFICATIONS, 30 * 60 * 1000));
  const stopReal = useRef<() => void>(() => {});
  const walkTimer = useRef<number>();
  const langRef = useRef(lang);
  langRef.current = lang;

  const onPosition = useCallback(
    (pt: LatLng) => {
      setPos(pt);
      if (!proximityOn) return;
      const hits = monitor.current.update(pt);
      for (const h of hits) {
        const name = pick(h.rule.title, langRef.current).text;
        const body = pick(h.rule.body, langRef.current).text;
        let via: LogEntry['via'] = 'in-app';
        if (!h.suppressed) {
          const open = () => go('app-site-' + h.rule.heritageId);
          if (sendSystemNotify(`${t('app.notifNear')}：${name}`, body, open)) via = 'system';
          setBanner(h.rule.heritageId);
        }
        setLog((l) => [{ id: Math.random().toString(36).slice(2), at: Date.now(), heritageId: h.rule.heritageId, suppressed: h.suppressed, via }, ...l].slice(0, 30));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [proximityOn]
  );

  const stopWalk = useCallback(() => {
    window.clearInterval(walkTimer.current);
    setWalkTour(null);
  }, []);

  const startWalk = (tourId: string) => {
    stopWalk();
    stopReal.current();
    setLocMode('sim');
    setLocStatus('simulated');
    const tour = TOUR_BY_ID[tourId];
    const pts = tour.stops.map((id) => HERITAGE_BY_ID[id]);
    // 從第一站前約 150 公尺出發
    const first = pts[0];
    const route: LatLng[] = [{ lat: first.lat - 0.0012, lng: first.lng - 0.0006 }, ...pts];
    const len = routeLengthM(route);
    const stepT = 18 / len; // 每次前進約 18 公尺（模擬時間加速）
    let tt = 0;
    setWalkTour(tourId);
    setWalkProgress(0);
    onPosition(route[0]);
    walkTimer.current = window.setInterval(() => {
      tt = Math.min(1, tt + stepT);
      setWalkProgress(tt);
      onPosition(interpolateRoute(route, tt));
      if (tt >= 1) {
        window.clearInterval(walkTimer.current);
        setWalkTour(null);
      }
    }, 300);
  };

  useEffect(() => () => window.clearInterval(walkTimer.current), []);

  const useReal = () => {
    stopWalk();
    setLocMode('real');
    setLocStatus('unknown');
    stopReal.current();
    stopReal.current = browserLocation.start(onPosition, (s) => {
      setLocStatus(s);
      if (s === 'denied' || s === 'unavailable') setPos(null);
    });
  };
  const useSim = () => {
    stopReal.current();
    setLocMode('sim');
    setLocStatus('simulated');
    setPos((p0) => p0 ?? SIM_START);
  };
  const setCooldownMin = (n: number) => {
    setCooldownMinState(n);
    monitor.current.cooldownMs = n * 60 * 1000;
  };
  const requestNotify = async () => setNotifyPerm(await requestSystemNotify());

  void p;
  return (
    <Field.Provider
      value={{
        pos,
        locMode,
        locStatus,
        useReal,
        useSim,
        walkTour,
        walkProgress,
        startWalk,
        stopWalk,
        proximityOn,
        setProximityOn,
        cooldownMin,
        setCooldownMin,
        notifyPerm,
        requestNotify,
        banner,
        dismissBanner: () => setBanner(null),
        log,
      }}
    >
      {children}
    </Field.Provider>
  );
}

// ======================= App 外框 =======================
const TABS: { page: string; icon: IconName; k: StrKey }[] = [
  { page: 'nearby', icon: 'compass', k: 'nav.nearby' },
  { page: 'explore', icon: 'search', k: 'search' },
  { page: 'trip', icon: 'route', k: 'nav.trip' },
  { page: 'favorites', icon: 'heart', k: 'nav.favShort' },
  { page: 'scan', icon: 'scan', k: 'nav.scan' },
  { page: 'settings', icon: 'settings', k: 'nav.settings' },
];

export function MobileApp({ page, param }: { page: string; param?: string }) {
  return (
    <FieldProvider>
      <AppFrame page={page} param={param} />
    </FieldProvider>
  );
}

function AppFrame({ page, param }: { page: string; param?: string }) {
  const { t } = useI18n();
  const scroller = useRef<HTMLElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [page, param]);
  const tab = page === 'site' ? 'explore' : page === 'tour' ? 'explore' : page;
  let body: ReactNode;
  let title = '';
  let back: string | null = null;
  switch (page) {
    case 'site':
      body = HERITAGE_BY_ID[param ?? ''] ? <AppSite id={param!} /> : null;
      title = '';
      back = 'app-explore';
      break;
    case 'tour':
      body = TOUR_BY_ID[param ?? ''] ? <AppTour id={param!} /> : null;
      back = 'app-explore';
      break;
    case 'explore':
      body = <Explore />;
      title = t('search');
      break;
    case 'trip':
      body = <AppTrip />;
      title = t('trip.title');
      break;
    case 'favorites':
      body = <AppFavorites />;
      title = t('fav.title');
      break;
    case 'scan':
      body = <AppScan />;
      title = t('imp.title');
      break;
    case 'settings':
      body = <AppSettings />;
      title = t('app.settings');
      break;
    default:
      body = <Nearby />;
      title = t('app.nearby');
  }
  return (
    <div className="phone-screen">
      <div className="status-bar" aria-hidden="true">
        <span>9:41</span>
        <span className="status-icons">●●● 5G ▮</span>
      </div>
      <header className="a-header">
        {back ? (
          <IconButton icon="left" label={t('back')} onClick={() => (history.length > 1 ? history.back() : go(back!))} />
        ) : (
          <span className="a-brand">
            <span className="wordmark-en">VC</span>
          </span>
        )}
        <h1 className="a-title">{title || t('brand')}</h1>
        <LangSwitcher compact />
      </header>
      <NotificationBanner />
      <main className="a-body" ref={scroller} id="app-main" tabIndex={-1}>
        {body}
      </main>
      <nav className="tabbar" aria-label="App">
        {TABS.map((tb) => (
          <a key={tb.page} href={'#app-' + tb.page} className="tab" aria-current={tab === tb.page ? 'page' : undefined}>
            <Icon name={tb.icon} size={22} />
            <span>{t(tb.k)}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

function NotificationBanner() {
  const { t } = useI18n();
  const f = useField();
  if (!f.banner) return null;
  const h = HERITAGE_BY_ID[f.banner];
  return (
    <div className="push" role="alert">
      <div className="push-head">
        <span className="push-app">VOYAGE CURATOR</span>
        <span className="muted small">now</span>
      </div>
      <p className="push-title">
        {t('app.notifNear')}：<ML m={h.name} />
      </p>
      <ML m={h.summary} as="p" className="push-body" />
      <div className="row">
        <Button
          size="sm"
          icon="headphones"
          onClick={() => {
            f.dismissBanner();
            go('app-site-' + h.id);
          }}
        >
          {t('app.openGuide')}
        </Button>
        <Button size="sm" variant="ghost" onClick={f.dismissBanner}>
          {t('app.dismiss')}
        </Button>
      </div>
    </div>
  );
}

// ======================= 附近 =======================
function LocationBar() {
  const { t } = useI18n();
  const f = useField();
  const status =
    f.locMode === 'sim' ? t('app.locSim') : f.locStatus === 'granted' ? t('perm.granted') : f.locStatus === 'unknown' ? t('app.locating') : t('app.locDenied');
  return (
    <div className="locbar" aria-live="polite">
      <span className={`locdot ${f.locMode}`} aria-hidden="true" />
      <span className="locbar-text">{status}</span>
      {f.locMode === 'sim' && <MockBadge />}
      <button type="button" className="link-btn" onClick={f.locMode === 'sim' ? f.useReal : f.useSim}>
        {f.locMode === 'sim' ? t('app.useReal') : t('app.useSim')}
      </button>
    </div>
  );
}

function Nearby() {
  const { t, p } = useI18n();
  const f = useField();
  const [sel, setSel] = useState<string | null>(null);
  const [walkSel, setWalkSel] = useState(TOURS[0].id);
  const [follow, setFollow] = useState(true);
  const [trip, store] = useTrip('app');
  const ranked = useMemo(
    () =>
      HERITAGE.map((h) => ({ h, d: f.pos ? distanceM(f.pos, h) : NaN }))
        .sort((a, b) => (f.pos ? a.d - b.d : 0))
        .slice(0, 6),
    [f.pos]
  );
  const selH = sel ? HERITAGE_BY_ID[sel] : null;
  const walkRoute = f.walkTour ? TOUR_BY_ID[f.walkTour].stops.map((id) => HERITAGE_BY_ID[id]) : undefined;
  return (
    <div className="nearby">
      <LocationBar />
      {f.locMode === 'real' && (f.locStatus === 'denied' || f.locStatus === 'unavailable') && <p className="note note-warn">{t('app.locDenied')}</p>}
      <MapView
        className="map-app"
        markers={HERITAGE.map((h) => ({ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name), radiusM: LOCATION_NOTIFICATIONS.find((n) => n.heritageId === h.id)?.radiusM }))}
        selectedId={sel}
        onSelect={(id) => {
          setSel(id);
          if (id) setFollow(false);
        }}
        user={f.pos}
        follow={follow && !!f.pos}
        showFences={f.proximityOn}
        route={walkRoute}
        fitKey="nearby"
        fitTo={f.pos ? [f.pos, ...ranked.slice(0, 3).map((r) => r.h)] : HERITAGE}
      >
        {f.pos && !follow && (
          <button type="button" className="map-tool map-follow" onClick={() => setFollow(true)} aria-label={t('map.you')} title={t('map.you')}>
            <Icon name="locate" />
          </button>
        )}
        {selH && (
          <div className="map-card compact" role="dialog" aria-label={p(selH.name)}>
            <img src={selH.image.src} alt={p(selH.image.alt)} />
            <div>
              <p className="result-cat">{t(`cat.${selH.category}` as StrKey)}</p>
              <h2 className="h3">
                <ML m={selH.name} />
              </h2>
              {f.pos && <p className="muted small">{t('app.away', { d: formatDistance(distanceM(f.pos, selH)) })}</p>}
              <div className="row">
                <Button size="sm" icon="headphones" onClick={() => go('app-site-' + selH.id)}>
                  {t('viewDetail')}
                </Button>
                <AddToTrip id={selH.id} trip={trip} store={store} size="sm" />
              </div>
            </div>
            <IconButton icon="close" label={t('close')} className="map-card-x" onClick={() => setSel(null)} />
          </div>
        )}
      </MapView>

      <section className="walk card pad" aria-labelledby="walk-h">
        <div className="section-row">
          <h2 id="walk-h" className="h3">
            <Icon name="walk" size={18} /> {t('app.walk')}
          </h2>
          <MockBadge />
        </div>
        {f.walkTour ? (
          <>
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f.walkProgress * 100)} aria-label={t('app.walkTour')}>
              <span style={{ width: `${f.walkProgress * 100}%` }} />
            </div>
            <Button variant="secondary" size="sm" icon="stop" onClick={f.stopWalk}>
              {t('app.walkStop')}
            </Button>
          </>
        ) : (
          <div className="walk-row">
            <label htmlFor="walk-tour" className="sr-only">
              {t('app.walkTour')}
            </label>
            <select id="walk-tour" value={walkSel} onChange={(e) => setWalkSel(e.target.value)}>
              {TOURS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {p(tr.name)}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              icon="play"
              onClick={() => {
                setFollow(true);
                f.startWalk(walkSel);
              }}
            >
              {t('app.play')}
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="near-list-h">
        <h2 id="near-list-h" className="h3 pad-x">
          {t('app.nearby')}
        </h2>
        <ul className="near-list">
          {ranked.map(({ h, d }) => (
            <li key={h.id}>
              <a href={'#app-site-' + h.id} className="near-item">
                <img src={h.image.src} alt="" />
                <span className="near-item-body">
                  <ML m={h.name} className="strong" />
                  <span className="muted small">
                    {t(`cat.${h.category}` as StrKey)}
                    {!isNaN(d) && ` ・ ${formatDistance(d)}`}
                  </span>
                </span>
                {audioLangsFor(h.id).length > 0 && <Icon name="headphones" size={18} className="accent" />}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ======================= 探索 =======================
const exploreState = { q: '', cat: 'all' as HeritageCategory | 'all', tab: 'sites' as 'sites' | 'tours' };
function Explore() {
  const { t, p } = useI18n();
  const [q, setQ] = useState(exploreState.q);
  const [cat, setCat] = useState(exploreState.cat);
  const [tab, setTab] = useState(exploreState.tab);
  const [trip, store] = useTrip('app');
  useEffect(() => {
    Object.assign(exploreState, { q, cat, tab });
  }, [q, cat, tab]);
  const list = HERITAGE.filter((h) => matches(h.id, q, cat));
  return (
    <div className="pad">
      <div className="seg" role="tablist" aria-label={t('search')}>
        <button type="button" role="tab" aria-selected={tab === 'sites'} onClick={() => setTab('sites')}>
          {t('nav.map')}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'tours'} onClick={() => setTab('tours')}>
          {t('nav.tours')}
        </button>
      </div>
      {tab === 'sites' ? (
        <>
          <form className="search-bar small" role="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="app-q" className="sr-only">
              {t('search')}
            </label>
            <Icon name="search" />
            <input id="app-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPh')} />
          </form>
          <SwipeRow>
            <CategoryChips value={cat} onChange={setCat} />
          </SwipeRow>
          <p className="results" aria-live="polite">
            {t('map.results', { n: list.length })}
          </p>
          <div className="stack">
            {list.map((h) => (
              <HeritageCard key={h.id} h={h} compact level={2} onOpen={() => go('app-site-' + h.id)} fav={<FavButton kind="sites" id={h.id} name={p(h.name)} platform="app" />} footer={<AddToTrip id={h.id} trip={trip} store={store} size="sm" />} />
            ))}
          </div>
        </>
      ) : (
        <div className="stack">
          {TOURS.map((tour) => (
            <AppTourRow key={tour.id} id={tour.id} />
          ))}
        </div>
      )}
    </div>
  );
}

function AppTourRow({ id }: { id: string }) {
  const { t, p } = useI18n();
  const tour = TOUR_BY_ID[id];
  return (
    <div className="fav-row">
      <a href={'#app-tour-' + tour.id} className="tour-row">
        <img src={tour.cover} alt="" />
        <span>
          <span className="result-cat">{t(`theme.${tour.theme}` as StrKey)}</span>
          <span className="strong">{p(tour.name)}</span>
          <span className="muted small">
            {t('stopsN', { n: tour.stops.length })} ・ {t('min', { n: tour.durationMin })}
          </span>
        </span>
      </a>
      <FavButton kind="tours" id={tour.id} name={p(tour.name)} platform="app" />
    </div>
  );
}

function AppTour({ id }: { id: string }) {
  const { t, p } = useI18n();
  const toast = useToast();
  const f = useField();
  const tour = TOUR_BY_ID[id];
  const [trip, store] = useTrip('app');
  const stops = tour.stops.map((s) => HERITAGE_BY_ID[s]);
  return (
    <div>
      <div className="a-cover">
        <img src={tour.cover} alt={p(tour.name)} />
      </div>
      <div className="pad">
        <p className="result-cat">{t(`theme.${tour.theme}` as StrKey)}</p>
        <h2 className="h2">
          <ML m={tour.name} />
        </h2>
        <ML m={tour.intro} as="p" />
        <div className="row">
          <Button icon="plus" onClick={() => toast(t('imp.done', { n: store.add(tour.stops) }))}>
            {t('tours.addAll')}
          </Button>
          <FavButton kind="tours" id={tour.id} name={p(tour.name)} platform="app" variant="inline" />
          <Button
            variant="secondary"
            icon="walk"
            onClick={() => {
              f.startWalk(tour.id);
              go('app-nearby');
            }}
          >
            {t('app.walk')}
          </Button>
        </div>
        <MapView className="map-mini" markers={stops.map((h, i) => ({ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name), badge: String(i + 1) }))} route={stops} fitKey={tour.id} />
        <h3>{t('tours.list')}</h3>
        <ol className="stack">
          {stops.map((h, i) => (
            <li key={h.id}>
              <HeritageCard h={h} compact index={i + 1} onOpen={() => go('app-site-' + h.id)} fav={<FavButton kind="sites" id={h.id} name={p(h.name)} platform="app" />} footer={<AddToTrip id={h.id} trip={trip} store={store} size="sm" />} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// ======================= 景點與語音導覽 =======================
function AppSite({ id }: { id: string }) {
  const { t, p } = useI18n();
  const f = useField();
  const h = HERITAGE_BY_ID[id];
  const [trip, store] = useTrip('app');
  return (
    <article>
      <div className="a-cover">
        <img src={h.image.src} alt={p(h.image.alt)} />
        <PhotoCredit id={h.id} className="a-cover-credit" />
      </div>
      <div className="pad">
        <p className="result-cat">
          {t(`cat.${h.category}` as StrKey)}・{t(`grade.${h.grade}` as StrKey)}
        </p>
        <h2 className="h2">
          <ML m={h.name} />
        </h2>
        <p className="muted small">
          <Icon name="pin" size={14} /> <ML m={h.address} />
          {f.pos && ` ・ ${t('app.away', { d: formatDistance(distanceM(f.pos, h)) })}`}
        </p>
        <div className="row">
          <AddToTrip id={h.id} trip={trip} store={store} size="sm" />
          <FavButton kind="sites" id={h.id} name={p(h.name)} platform="app" variant="inline" />
        </div>
        <AudioGuidePlayer heritageId={h.id} />
        <section aria-labelledby="a-intro-h">
          <div className="section-row">
            <h3 id="a-intro-h">{t('detail.intro')}</h3>
            <TranslationMeta m={h.intro} />
          </div>
          <FallbackNote m={h.intro} />
          <ML m={h.intro} as="p" />
          <p className="cite small">
            {t('src.ref')}：<SourceTag source="nchdb" />
          </p>
        </section>
        <section aria-labelledby="a-visit-h">
          <h3 id="a-visit-h">{t('detail.visit')}</h3>
          <ML m={h.visitInfo} as="p" />
        </section>
        <LiveNotices heritageId={h.id} />
        <SourceLinks name={h.name} />
      </div>
    </article>
  );
}

function AudioGuidePlayer({ heritageId }: { heritageId: string }) {
  const { t, lang } = useI18n();
  const available = audioLangsFor(heritageId);
  const [audioLang, setAudioLang] = useState<Lang>(lang);
  useEffect(() => setAudioLang(lang), [lang]);
  const guide = getAudioGuide(heritageId, audioLang);
  const [state, setState] = useState<PlayerState>('idle');
  const [pos, setPos] = useState(0);
  const [ratio, setRatio] = useState(0);
  const [rate, setRate] = useState(1);
  const player = useRef<GuidePlayer | null>(null);
  const [showScript, setShowScript] = useState(true);

  useEffect(() => {
    player.current?.stop();
    player.current = null;
    setState('idle');
    setPos(0);
    setRatio(0);
    return () => player.current?.stop();
  }, [heritageId, audioLang, rate]);

  if (available.length === 0) {
    return (
      <section className="player card pad" aria-labelledby="ag-h">
        <h3 id="ag-h">
          <Icon name="headphones" size={18} /> {t('app.audio')}
        </h3>
        <p className="note">{t('app.audioNone')}</p>
      </section>
    );
  }

  const ensure = () => {
    if (!guide) return null;
    if (!player.current)
      player.current = createPlayer(guide, rate, {
        state: setState,
        progress: (c, r) => {
          setPos(c);
          setRatio(r);
        },
      });
    return player.current;
  };
  const elapsed = guide ? Math.round(ratio * guide.durationSec) : 0;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const tr = guide?.transcript ?? '';
  return (
    <section className="player card" aria-labelledby="ag-h">
      <div className="player-head">
        <h3 id="ag-h">
          <Icon name="headphones" size={18} /> {t('app.audio')}
        </h3>
        <MockBadge />
      </div>
      <div className="player-lang">
        <span className="sr-only">{t('lang')}</span>
        {LANGS.map((l) => (
          <Chip key={l} active={audioLang === l} onClick={() => setAudioLang(l)} aria-label={`${t('app.audio')} ${LANG_NAMES[l]}${available.includes(l) ? '' : ' (—)'}`}>
            {LANG_NAMES[l]}
            {!available.includes(l) && <span aria-hidden="true"> —</span>}
          </Chip>
        ))}
      </div>
      {!guide ? (
        <div className="note note-warn" role="note">
          <p>{t('app.audioMissing')}</p>
          <div className="row">
            {available.map((l) => (
              <Button key={l} size="sm" variant="secondary" onClick={() => setAudioLang(l)}>
                {LANG_NAMES[l]}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="player-controls">
            {state === 'playing' ? (
              <button type="button" className="play-btn" onClick={() => player.current?.pause()} aria-label={t('app.pause')}>
                <Icon name="pause" size={26} />
              </button>
            ) : state === 'paused' ? (
              <button type="button" className="play-btn" onClick={() => player.current?.resume()} aria-label={t('app.resume')}>
                <Icon name="play" size={26} />
              </button>
            ) : (
              <button type="button" className="play-btn" onClick={() => ensure()?.play()} aria-label={t('app.play')}>
                <Icon name="play" size={26} />
              </button>
            )}
            <div className="player-track">
              <div className="progress" role="progressbar" aria-label={t('app.audio')} aria-valuemin={0} aria-valuemax={guide.durationSec} aria-valuenow={elapsed} aria-valuetext={`${mmss(elapsed)} / ${mmss(guide.durationSec)}`}>
                <span style={{ width: `${ratio * 100}%` }} />
              </div>
              <p className="muted small">
                {mmss(elapsed)} / {mmss(guide.durationSec)} ・{' '}
                {state === 'playing' ? t('app.play') : state === 'paused' ? t('app.pause') : state === 'ended' ? '✓' : ''}
              </p>
            </div>
            <IconButton icon="stop" label={t('app.stop')} onClick={() => player.current?.stop()} disabled={state === 'idle'} />
          </div>
          <div className="player-opts">
            <label htmlFor="rate">{t('app.speed')}</label>
            <select id="rate" value={rate} onChange={(e) => setRate(+e.target.value)}>
              {[0.75, 1, 1.25, 1.5].map((r) => (
                <option key={r} value={r}>
                  {r}×
                </option>
              ))}
            </select>
            <button type="button" className="link-btn" aria-expanded={showScript} onClick={() => setShowScript((v) => !v)}>
              {t('app.transcript')}
            </button>
          </div>
          {showScript && (
            <div className="transcript" lang={audioLang} aria-label={t('app.transcript')}>
              <span className="said">{tr.slice(0, pos)}</span>
              {tr.slice(pos)}
            </div>
          )}
          <p className="muted small">
            <Icon name="info" size={14} /> {t('app.ttsSim')}
          </p>
        </>
      )}
    </section>
  );
}

// ======================= 行程 =======================
function AppTrip() {
  const { t, p } = useI18n();
  const [trip, store] = useTrip('app');
  const [share, setShare] = useState(false);
  const stops = trip.stops.map((s) => HERITAGE_BY_ID[s.heritageId]).filter(Boolean);
  return (
    <div className="pad">
      <div className="trip-form">
        <label htmlFor="a-trip-name">{t('trip.name')}</label>
        <input id="a-trip-name" value={trip.name} onChange={(e) => store.rename(e.target.value)} maxLength={60} />
      </div>
      <div className="row">
        <Button icon="qr" size="sm" onClick={() => setShare(true)}>
          {t('trip.share')}
        </Button>
        <Button icon="scan" size="sm" variant="secondary" onClick={() => go('app-scan')}>
          {t('trip.import')}
        </Button>
      </div>
      {stops.length === 0 ? (
        <Empty icon="route" title={t('trip.empty')} text={t('trip.emptyHint')} />
      ) : (
        <>
          <MapView className="map-mini" markers={stops.map((h, i) => ({ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name), badge: String(i + 1) }))} route={stops} fitKey={'atrip' + stops.length} />
          <TripList platform="app" />
        </>
      )}
      <p className="muted small">
        <Icon name="info" size={14} /> {t('trip.local')}
      </p>
      <Modal open={share} onClose={() => setShare(false)} title={t('trip.qrTitle')}>
        <SharePanel trip={trip} />
      </Modal>
    </div>
  );
}

// ======================= 我的收藏 =======================
function AppFavorites() {
  const { t, p } = useI18n();
  const [fav] = useFavorites('app');
  const [trip, store] = useTrip('app');
  const sites = fav.sites.map((id) => HERITAGE_BY_ID[id]).filter(Boolean);
  const tours = fav.tours.filter((id) => TOUR_BY_ID[id]);
  if (sites.length + tours.length === 0) {
    return (
      <div className="pad">
        <Empty
          icon="heart"
          title={t('fav.empty')}
          text={t('fav.emptyHint')}
          action={
            <Button size="sm" icon="search" onClick={() => go('app-explore')}>
              {t('search')}
            </Button>
          }
        />
      </div>
    );
  }
  return (
    <div className="pad">
      <p className="muted small">{t('fav.text')}</p>
      {sites.length > 0 && (
        <section className="fav-section" aria-labelledby="afav-sites-h">
          <h2 id="afav-sites-h" className="h3">
            {t('fav.sites')}（{sites.length}）
          </h2>
          <div className="stack">
            {sites.map((h) => (
              <HeritageCard key={h.id} h={h} compact level={3} onOpen={() => go('app-site-' + h.id)} fav={<FavButton kind="sites" id={h.id} name={p(h.name)} platform="app" />} footer={<AddToTrip id={h.id} trip={trip} store={store} size="sm" />} />
            ))}
          </div>
        </section>
      )}
      {tours.length > 0 && (
        <section className="fav-section" aria-labelledby="afav-tours-h">
          <h2 id="afav-tours-h" className="h3">
            {t('fav.tours')}（{tours.length}）
          </h2>
          <div className="stack">
            {tours.map((id) => (
              <AppTourRow key={id} id={id} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function AppScan() {
  const [, store] = useTrip('app');
  return (
    <div className="pad">
      <ImportPanel store={store} allowCamera fromWeb onDone={() => go('app-trip')} />
    </div>
  );
}

// ======================= 設定 =======================
function AppSettings() {
  const { t, lang, setLang } = useI18n();
  const f = useField();
  const permLabel = (s: string) => t(`perm.${s}` as StrKey);
  return (
    <div className="pad settings">
      <section className="card pad">
        <h2 className="h3">{t('lang')}</h2>
        <div className="radio-col" role="radiogroup" aria-label={t('lang')}>
          {LANGS.map((l) => (
            <label key={l} className="check">
              <input type="radio" name="app-lang" checked={lang === l} onChange={() => setLang(l)} />
              <span lang={l}>{LANG_NAMES[l]}</span>
            </label>
          ))}
        </div>
      </section>
      <section className="card pad">
        <h2 className="h3">{t('app.proximity')}</h2>
        <label className="switch">
          <input type="checkbox" role="switch" checked={f.proximityOn} onChange={(e) => f.setProximityOn(e.target.checked)} />
          <span>{t('app.proximityText')}</span>
        </label>
        <div className="field">
          <label htmlFor="cooldown">{t('app.cooldown')}</label>
          <select id="cooldown" value={f.cooldownMin} onChange={(e) => f.setCooldownMin(+e.target.value)}>
            {[0, 5, 30, 120].map((n) => (
              <option key={n} value={n}>
                {t('app.cooldownN', { n })}
              </option>
            ))}
          </select>
        </div>
        <dl className="facts">
          <dt>{t('app.locPerm')}</dt>
          <dd>
            {f.locMode === 'sim' ? permLabel('simulated') : permLabel(f.locStatus)}{' '}
            <button type="button" className="link-btn" onClick={f.locMode === 'sim' ? f.useReal : f.useSim}>
              {f.locMode === 'sim' ? t('app.useReal') : t('app.useSim')}
            </button>
          </dd>
          <dt>{t('app.notifPerm')}</dt>
          <dd>
            {permLabel(f.notifyPerm)}{' '}
            {f.notifyPerm === 'default' && (
              <button type="button" className="link-btn" onClick={f.requestNotify}>
                {t('app.request')}
              </button>
            )}
          </dd>
        </dl>
        <p className="muted small">{t('perm.inApp')}</p>
        <details>
          <summary>iOS / Android</summary>
          <p className="small">{t('app.bgNote')}</p>
        </details>
      </section>
      <section className="card pad" aria-labelledby="log-h">
        <h2 id="log-h" className="h3">
          {t('app.notifLog')}
        </h2>
        {f.log.length === 0 ? (
          <p className="muted small">{t('app.notifLogEmpty')}</p>
        ) : (
          <ul className="log">
            {f.log.map((e) => (
              <li key={e.id}>
                <span className="muted small">{new Date(e.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                <a href={'#app-site-' + e.heritageId}>
                  <ML m={HERITAGE_BY_ID[e.heritageId].name} />
                </a>
                <span className={`tag ${e.suppressed ? '' : 'tag-amber'}`}>{e.suppressed ? `${t('app.cooldown')} ✕` : e.via === 'system' ? 'System' : 'In-app'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card pad" aria-labelledby="int-h">
        <h2 id="int-h" className="h3">
          {t('int.title')}
        </h2>
        <ul className="int-list">
          {INTEGRATIONS.map((i) => (
            <li key={i.key}>
              <span>{t(`int.${i.key}` as StrKey)}</span>
              <span className={`tag ${i.mode === 'mock' ? 'tag-amber' : 'tag-ok'}`}>{t(i.mode === 'mock' ? 'int.mock' : 'int.live')}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">{t('mockNote')}</p>
      </section>
    </div>
  );
}
