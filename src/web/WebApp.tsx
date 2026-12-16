import { useEffect, useMemo, useRef, useState } from 'react';
import type { HeritageCategory } from '../core/types';
import { HERITAGE, HERITAGE_BY_ID } from '../core/data/heritage';
import { TOURS, TOUR_BY_ID } from '../core/data/tours';
import { audioLangsFor } from '../core/services';
import { distanceM, formatDistance, routeLengthM } from '../core/geo';
import { AddToTrip, Button, FavButton, PhotoCredit, CategoryChips, Chip, Empty, FallbackNote, HeritageCard, IconButton, LangSwitcher, LiveNotices, ML, MockBadge, Modal, NewsList, SourceLinks, SourceTag, TranslationMeta, useToast } from '../ui/components';
import { GetAppPage } from './GetAppPage';
import { A11yPage } from './A11yPage';
import { Icon, type IconName } from '../ui/Icon';
import { MapView } from '../ui/MapView';
import { ImportPanel, SharePanel } from '../ui/qr';
import { go } from '../ui/router';
import { useI18n } from '../ui/i18n';
import { H, SwipeRow } from '../ui/components';
import { qrDataUrl } from '../ui/qr';
import { publicSiteUrl } from '../core/config';
import { useFavorites, useTrip } from '../ui/store';
import { favCount } from '../core/favorites';
import { PHOTO_CREDITS } from '../core/data/photoCredits';
import type { StrKey } from '../core/i18n/strings';

// 首頁搜尋帶入地圖頁的條件（模組層保存，語言切換時不會遺失）
const searchState = { q: '', cat: 'all' as HeritageCategory | 'all' };

export function matches(hId: string, q: string, cat: HeritageCategory | 'all') {
  const h = HERITAGE_BY_ID[hId];
  if (cat !== 'all' && h.category !== cat) return false;
  if (!q.trim()) return true;
  const hay = [
    ...Object.values(h.name).map((x) => x?.text),
    ...Object.values(h.address).map((x) => x?.text),
    ...Object.values(h.summary).map((x) => x?.text),
    ...h.tags,
  ]
    .join(' ')
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function WebApp({ page, param }: { page: string; param?: string }) {
  const { t } = useI18n();
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page, param]);
  let body;
  switch (page) {
    case 'map':
      body = <MapPage />;
      break;
    case 'site':
      body = HERITAGE_BY_ID[param ?? ''] ? <SiteDetail id={param!} /> : <NotFound />;
      break;
    case 'tours':
      body = <ToursPage />;
      break;
    case 'tour':
      body = TOUR_BY_ID[param ?? ''] ? <TourDetail id={param!} /> : <NotFound />;
      break;
    case 'trip':
      body = <TripPage />;
      break;
    case 'favorites':
      body = <FavoritesPage />;
      break;
    case 'get':
      body = <GetAppPage code={param ?? ''} />;
      break;
    case 'download':
      body = <GetAppPage code="" />;
      break;
    case 'credits':
      body = <CreditsPage />;
      break;
    case 'accessibility':
      body = <A11yPage />;
      break;
    default:
      body = <Home />;
  }
  return (
    <div className="web">
      <a href="#web-main" className="skip" onClick={(e) => (e.preventDefault(), mainRef.current?.focus())}>
        {t('skip')}
      </a>
      <WebHeader page={page} />
      <main id="web-main" ref={mainRef} tabIndex={-1}>
        {body}
      </main>
      <WebFooter />
    </div>
  );
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="wrap section">
      <Empty icon="search" title="404" action={<Button onClick={() => go('web-home')}>{t('nav.home')}</Button>} />
    </div>
  );
}

function WebHeader({ page }: { page: string }) {
  const { t } = useI18n();
  const [trip] = useTrip('web');
  const [fav] = useFavorites('web');
  const nFav = favCount(fav);
  const [open, setOpen] = useState(false);
  const nav: { r: string; k: StrKey; pages: string[] }[] = [
    { r: 'web-home', k: 'nav.home', pages: ['home'] },
    { r: 'web-map', k: 'nav.map', pages: ['map', 'site'] },
    { r: 'web-tours', k: 'nav.tours', pages: ['tours', 'tour'] },
  ];
  return (
    <header className="w-header">
      <div className="w-header-in">
        <a href="#web-home" className="wordmark">
          <span className="wordmark-en">Heritage-Guide</span>
          <span className="wordmark-zh">{t('brand')}</span>
        </a>
        <button type="button" className="icon-btn w-menu" aria-expanded={open} aria-controls="w-nav" aria-label="Menu" onClick={() => setOpen((v) => !v)}>
          <Icon name={open ? 'close' : 'list'} />
        </button>
        <nav id="w-nav" className={`w-nav ${open ? 'is-open' : ''}`} aria-label="Main">
          <ul className="pill-nav">
            {nav.map((n) => (
              <li key={n.r}>
                <a href={'#' + n.r} aria-current={n.pages.includes(page) ? 'page' : undefined} onClick={() => setOpen(false)}>
                  {t(n.k)}
                </a>
              </li>
            ))}
            <li>
              <a href="#web-trip" aria-current={page === 'trip' ? 'page' : undefined} onClick={() => setOpen(false)}>
                {t('nav.trip')}
                <span className="count" aria-label={t('stopsN', { n: trip.stops.length })}>
                  {trip.stops.length}
                </span>
              </a>
            </li>
            <li>
              <a href="#web-favorites" aria-current={page === 'favorites' ? 'page' : undefined} onClick={() => setOpen(false)}>
                {t('nav.fav')}
                <span className="count" aria-label={t('fav.countN', { n: nFav })}>
                  {nFav}
                </span>
              </a>
            </li>
          </ul>
          <LangSwitcher />
          <a href="#web-download" className="btn btn-sm get-app-btn">
            {t('home.appCta')}
          </a>
        </nav>
      </div>
    </header>
  );
}

function WebFooter() {
  const { t } = useI18n();
  return (
    <footer className="w-footer">
      <div className="wrap w-footer-in">
        <div>
          <p className="wordmark-en light">Heritage-Guide</p>
          <p>{t('foot.copy')}</p>
        </div>
        <nav aria-label="Footer">
          <a href="#web-map">{t('nav.map')}</a>
          <a href="#web-tours">{t('nav.tours')}</a>
          <a href="#web-trip">{t('nav.trip')}</a>
          <a href="#web-favorites">{t('nav.fav')}</a>
          <a href="#app-nearby">{t('shell.app')}</a>
          <a href="#web-accessibility">{t('nav.a11y')}</a>
          <a href="#web-credits">{t('photo.credits')}</a>
        </nav>
        <div className="foot-src">
          <p className="strong light">{t('foot.sources')}</p>
          <p>
            <a href="https://nchdb.boch.gov.tw/" target="_blank" rel="noopener noreferrer">
              {t('src.nchdb')}（nchdb.boch.gov.tw）
            </a>
            <br />
            <a href="https://www.moc.gov.tw/Default.aspx" target="_blank" rel="noopener noreferrer">
              {t('src.moc')}（moc.gov.tw）
            </a>
          </p>
          <p className="small">{t('foot.sourcesText')}</p>
        </div>
        <p className="a11y-note">
          <span className="tag tag-light">WCAG 2.1 AA</span> <a href="#web-accessibility">{t('foot.a11y')}</a>
        </p>
      </div>
      <div className="wrap">
        <p className="mock-line">
          <Icon name="info" size={14} /> {t('mockNote')}
        </p>
        <figure className="a11y-badge">
          <img src="badge/a11y-demo.png" width={431} height={132} alt={t('foot.badgeAlt')} loading="lazy" />
          <figcaption>{t('foot.badgeNote')}</figcaption>
        </figure>
      </div>
    </footer>
  );
}

// ======================= 首頁 =======================
function Home() {
  const { t, p } = useI18n();
  const [trip, store] = useTrip('web');
  const featured = ['dadaocheng-xiahai-temple', 'mengjia-longshan-temple', 'north-gate', 'xin-fang-chun-tea', 'ximen-red-house', 'treasure-hill'].map((id) => HERITAGE_BY_ID[id]);
  return (
    <>
      <MapHero />

      <section className="wrap section" aria-labelledby="feat-title">
        <div className="section-row">
          <h2 id="feat-title">{t('home.featured')}</h2>
          <a className="link" href="#web-map">
            {t('home.seeAll')} <Icon name="right" size={16} />
          </a>
        </div>
        <div className="grid-3">
          {featured.map((h) => (
            <HeritageCard key={h.id} h={h} onOpen={() => go('web-site-' + h.id)} fav={<FavButton kind="sites" id={h.id} name={p(h.name)} platform="web" />} footer={<AddToTrip id={h.id} trip={trip} store={store} size="sm" />} />
          ))}
        </div>
      </section>

      <section className="band band-white" aria-labelledby="tours-title">
        <div className="wrap section">
          <div className="section-row">
            <div>
              <h2 id="tours-title">{t('home.tours')}</h2>
              <p className="muted">{t('home.toursText')}</p>
            </div>
            <a className="link" href="#web-tours">
              {t('home.seeAll')} <Icon name="right" size={16} />
            </a>
          </div>
          <div className="grid-4">
            {TOURS.map((tour) => (
              <TourCard key={tour.id} id={tour.id} />
            ))}
          </div>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="news-title">
        <div className="section-row">
          <div>
            <h2 id="news-title">{t('home.news')}</h2>
            <p className="muted">{t('home.newsText')}</p>
          </div>
        </div>
        <NewsList />
      </section>

      <section className="wrap section" aria-labelledby="app-title">
        <div className="app-promo has-demo" id="app-promo">
          <div className="app-promo-text">
            <Icon name="headphones" size={28} />
            <h2 id="app-title">{t('home.appTitle')}</h2>
            <p>{t('home.appText')}</p>
            <div className="row">
              <Button variant="light" icon="headphones" onClick={() => go('web-download')}>
                {t('home.appCta')}
              </Button>
              <Button variant="ghost" className="on-dark" icon="right" onClick={() => go('app-nearby')}>
                {t('home.openApp')}
              </Button>
            </div>
          </div>
          <AppDemo />
        </div>
      </section>
      <AppBanner />
    </>
  );
}

/** App 操作示範（約 5 秒循環 GIF）。可暫停；系統設定「減少動態效果」時預設不播放（WCAG 2.2.2）。 */
function AppDemo() {
  const { t } = useI18n();
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <div className="app-demo">
      <div className="app-demo-phone">
        <img src={playing ? 'demo/app-demo.gif' : 'demo/app-demo-still.gif'} width={300} height={617} alt={t('home.demoAlt')} loading="lazy" />
      </div>
      <button type="button" className="app-demo-btn" onClick={() => setPlaying((v) => !v)}>
        <Icon name={playing ? 'pause' : 'play'} size={16} /> {t(playing ? 'home.demoPause' : 'home.demoPlay')}
      </button>
    </div>
  );
}

// ---------- 首頁主視覺：置中引導使用者選擇文化資產（不是完整圖台），可另外進入圖台 ----------
function MapHero() {
  const { t, p } = useI18n();
  const [q, setQ] = useState('');
  const matched = q.trim() ? HERITAGE.filter((h) => matches(h.id, q, 'all')).slice(0, 5) : [];
  const shortcuts: { icon: IconName; k: StrKey; to: string }[] = [
    { icon: 'locate', k: 'home.sc.nearby', to: 'app-nearby' },
    { icon: 'map', k: 'home.sc.map', to: 'web-map' },
  ];
  return (
    <section className="ghero" aria-labelledby="ghero-h">
      <img className="ghero-bg" src="img/hero.jpg" alt="" />
      <div className="ghero-in">
        <h1 id="ghero-h">{t('home.heroTitle')}</h1>
        <p className="ghero-sub">{t('home.heroSub')}</p>
        <form
          className="ghero-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            searchState.q = q;
            searchState.cat = 'all';
            go('web-map');
          }}
        >
          <label htmlFor="home-q" className="sr-only">
            {t('search')}
          </label>
          <button type="submit" className="ghero-go" aria-label={t('search')}>
            <Icon name="search" size={22} />
          </button>
          <input id="home-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPh')} autoComplete="off" aria-controls={q.trim() ? "ghero-sugg" : undefined} />
        </form>
        {q.trim() && (
          <ul className="ghero-sugg" id="ghero-sugg" aria-live="polite">
            {matched.length === 0 ? (
              <li className="muted">{t('map.none')}</li>
            ) : (
              matched.map((h) => (
                <li key={h.id}>
                  <a href={'#web-site-' + h.id}>
                    <img src={h.image.src} alt="" />
                    <span>
                      <strong>{p(h.name)}</strong>
                      <span className="muted small">{t(`cat.${h.category}` as StrKey)}・{p(h.address)}</span>
                    </span>
                  </a>
                </li>
              ))
            )}
          </ul>
        )}
        <nav className="ghero-pills" aria-label={t('home.searchTitle')}>
          {shortcuts.map((x) => (
            <a key={x.to} href={'#' + x.to} className={`ghero-pill ${x.to === 'web-map' ? 'is-main' : ''}`}>
              <Icon name={x.icon} size={20} />
              {t(x.k)}
            </a>
          ))}
        </nav>
        <p className="ghero-cats">
          {CAT_QUICK.map((c) => (
            <a
              key={c}
              href="#web-map"
              onClick={() => {
                searchState.q = '';
                searchState.cat = c;
              }}
            >
              {t(`cat.${c}` as StrKey)}
            </a>
          ))}
        </p>
      </div>
      <PhotoCredit id="hero" className="ghero-credit" />
    </section>
  );
}
const CAT_QUICK: HeritageCategory[] = ['monument', 'historic-building', 'settlement', 'landscape', 'archaeological'];

function AppBanner() {
  const { t } = useI18n();
  const [open, setOpen] = useState(true);
  // 地圖主視覺已有下載區塊；捲過主視覺後才顯示浮動下載提示，避免遮住地圖
  const [past, setPast] = useState(false);
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.7);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  if (!open || !past) return null;
  return (
    <aside className="app-banner" aria-label={t('home.appCta')}>
      <span className="app-banner-icon" aria-hidden="true">
        HG
      </span>
      <p>{t('home.banner')}</p>
      <Button size="sm" variant="light" onClick={() => go('web-download')}>
        {t('home.appCta')}
      </Button>
      <IconButton icon="close" label={t('home.closeBanner')} className="app-banner-x" onClick={() => setOpen(false)} />
    </aside>
  );
}

function TourCard({ id, level = 3 }: { id: string; level?: 2 | 3 }) {
  const { t, p } = useI18n();
  const tour = TOUR_BY_ID[id];
  return (
    <article className="tcard">
      <div className="tcard-media">
        <img src={tour.cover} alt={p(tour.name)} loading="lazy" />
        <span className="tcard-theme">{t(`theme.${tour.theme}` as StrKey)}</span>
        <FavButton kind="tours" id={tour.id} name={p(tour.name)} platform="web" />
      </div>
      <div className="tcard-body">
        <H level={level}>
          <a href={'#web-tour-' + tour.id} className="stretch">
            <ML m={tour.name} />
          </a>
        </H>
        <p className="tcard-facts">
          <span>
            <Icon name="pin" size={14} /> {t('stopsN', { n: tour.stops.length })}
          </span>
          <span>
            <Icon name="clock" size={14} /> {t('min', { n: tour.durationMin })}
          </span>
          <span>
            <Icon name="walk" size={14} /> {t('km', { n: tour.distanceKm })}
          </span>
        </p>
      </div>
    </article>
  );
}

// ======================= 地圖 =======================
function MapPage() {
  const { t, p } = useI18n();
  const [q, setQ] = useState(searchState.q);
  const [cat, setCat] = useState<HeritageCategory | 'all'>(searchState.cat);
  const [sel, setSel] = useState<string | null>(null);
  const [trip, store] = useTrip('web');
  useEffect(() => {
    searchState.q = q;
    searchState.cat = cat;
  }, [q, cat]);
  const list = HERITAGE.filter((h) => matches(h.id, q, cat));
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    HERITAGE.filter((h) => matches(h.id, q, 'all')).forEach((h) => (c[h.category] = (c[h.category] ?? 0) + 1));
    return c;
  }, [q]);
  const selH = sel ? HERITAGE_BY_ID[sel] : null;
  const tripRoute = trip.stops.map((s) => ({ lat: s.lat, lng: s.lng }));
  return (
    <div className="mappage">
      <aside className="mappage-side" aria-labelledby="map-title">
        <h1 id="map-title" className="h2">
          {t('map.title')}
        </h1>
        <form className="search-bar small" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="map-q" className="sr-only">
            {t('search')}
          </label>
          <Icon name="search" />
          <input id="map-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPh')} />
        </form>
        <CategoryChips value={cat} onChange={setCat} counts={counts} />
        <p className="results" aria-live="polite">
          {t('map.results', { n: list.length })}
        </p>
        {list.length === 0 && <p className="muted">{t('map.none')}</p>}
        <ul className="result-list">
          {list.map((h) => (
            <li key={h.id}>
              <button type="button" className={`result ${sel === h.id ? 'is-selected' : ''}`} onClick={() => setSel(h.id)} aria-pressed={sel === h.id}>
                <img src={h.image.src} alt="" />
                <span>
                  <span className="result-cat">{t(`cat.${h.category}` as StrKey)}</span>
                  <ML m={h.name} className="result-name" />
                  <ML m={h.summary} className="result-sum" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <section className="mappage-map" aria-label={t('map.title')}>
        <MapView
          className="map-full"
          markers={list.map((h) => ({ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name) }))}
          selectedId={sel}
          onSelect={setSel}
          route={tripRoute}
          fitKey={'map-' + cat + q}
          fitTo={list.length > 1 && list.some((h) => h.lat < 25.08) ? list.filter((h) => h.lat < 25.08) : list.length ? list : HERITAGE}
          layerControl
        >
          {selH && (
            <div className="map-card" role="dialog" aria-label={p(selH.name)}>
              <img src={selH.image.src} alt={p(selH.image.alt)} />
              <div>
                <p className="result-cat">
                  {t(`cat.${selH.category}` as StrKey)}・{t(`grade.${selH.grade}` as StrKey)}
                </p>
                <h2 className="h3">
                  <ML m={selH.name} />
                </h2>
                <ML m={selH.summary} as="p" />
                <div className="row">
                  <Button size="sm" variant="secondary" icon="right" onClick={() => go('web-site-' + selH.id)}>
                    {t('viewDetail')}
                  </Button>
                  <AddToTrip id={selH.id} trip={trip} store={store} size="sm" />
                  <FavButton kind="sites" id={selH.id} name={p(selH.name)} platform="web" variant="inline" />
                </div>
              </div>
              <IconButton icon="close" label={t('close')} className="map-card-x" onClick={() => setSel(null)} />
            </div>
          )}
        </MapView>
        <p className="map-legend">
          <MockBadge>{t('mockData')}</MockBadge> {t('map.hint')}
        </p>
      </section>
    </div>
  );
}

// ======================= 詳細資訊 =======================
function SiteDetail({ id }: { id: string }) {
  const { t, p } = useI18n();
  const h = HERITAGE_BY_ID[id];
  const [trip, store] = useTrip('web');
  const nearby = HERITAGE.filter((x) => x.id !== id)
    .map((x) => ({ x, d: distanceM(h, x) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3);
  const hasAudio = audioLangsFor(id).length > 0;
  return (
    <article>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <a href="#web-map">{t('nav.map')}</a> <span aria-hidden="true">/</span>{' '}
            <span aria-current="page">
              <ML m={h.name} />
            </span>
          </nav>
          <p className="pill-tag dark">
            {t(`cat.${h.category}` as StrKey)}・{t(`grade.${h.grade}` as StrKey)}
          </p>
          <h1>
            <ML m={h.name} />
          </h1>
          <p className="detail-addr">
            <Icon name="pin" size={16} /> <ML m={h.address} />
          </p>
          <div className="row">
            <AddToTrip id={h.id} trip={trip} store={store} />
            <FavButton kind="sites" id={h.id} name={p(h.name)} platform="web" variant="inline" />
            <Button variant="secondary" icon="map" onClick={() => go('web-map')}>
              {t('nav.map')}
            </Button>
          </div>
        </div>
      </div>
      <div className="wrap detail-grid">
        <div className="detail-main">
          <figure className="detail-fig">
            <img src={h.image.src} alt={p(h.image.alt)} />
            <figcaption>
              <PhotoCredit id={h.id} />
            </figcaption>
          </figure>
          <section aria-labelledby="intro-h">
            <div className="section-row">
              <h2 id="intro-h">{t('detail.intro')}</h2>
              <TranslationMeta m={h.intro} />
            </div>
            <FallbackNote m={h.intro} />
            <ML m={h.intro} as="p" className="lead" />
            <p className="cite small">
              {t('src.ref')}：<SourceTag source="nchdb" />
            </p>
          </section>
          <section aria-labelledby="visit-h">
            <h2 id="visit-h">{t('detail.visit')}</h2>
            <ML m={h.visitInfo} as="p" />
          </section>
          <LiveNotices heritageId={h.id} />
          <SourceLinks name={h.name} />
          {hasAudio && (
            <p className="note">
              <Icon name="headphones" size={16} /> {t('detail.appAudio')}{' '}
              <a href={'#app-site-' + h.id} className="link">
                {t('home.openApp')}
              </a>
            </p>
          )}
        </div>
        <aside className="detail-side">
          <section className="card pad" aria-labelledby="basic-h">
            <h2 id="basic-h" className="h3">
              {t('detail.basic')}
            </h2>
            <dl className="facts">
              <dt>{t('detail.category')}</dt>
              <dd>{t(`cat.${h.category}` as StrKey)}</dd>
              <dt>{t('detail.grade')}</dt>
              <dd>{t(`grade.${h.grade}` as StrKey)}</dd>
              <dt>{t('detail.address')}</dt>
              <dd>
                <ML m={h.address} />
              </dd>
              <dt>{t('detail.stay')}</dt>
              <dd>{t('min', { n: h.suggestedMinutes })}</dd>
              <dt>{t('detail.source')}</dt>
              <dd>
                <SourceTag source="nchdb" />
              </dd>
            </dl>
          </section>
          <MapView className="map-mini" markers={[{ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name) }]} selectedId={h.id} fitKey={h.id} fitTo={[h, ...nearby.map((n) => n.x)]} />
          <section aria-labelledby="near-h">
            <h2 id="near-h" className="h3">
              {t('detail.nearby')}
            </h2>
            <ul className="near">
              {nearby.map(({ x, d }) => (
                <li key={x.id}>
                  <a href={'#web-site-' + x.id}>
                    <ML m={x.name} />
                  </a>
                  <span className="muted">{formatDistance(d)}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </article>
  );
}

// ======================= 主題遊程 =======================
// 每頁筆數：目前只有 4 條展示遊程，設為 2 以呈現分頁效果；正式資料可改為 6 或 9。
const TOURS_PER_PAGE = 2;
const THEMES = ['monuments', 'old-street', 'architecture', 'memory'] as const;
type Theme = (typeof THEMES)[number];
// 篩選與頁碼保存在模組層，從遊程詳細頁返回或切換語言時不會遺失
const toursState = { themes: [] as Theme[], page: 1 };

function ToursPage() {
  const { t } = useI18n();
  const [themes, setThemes] = useState<Theme[]>(toursState.themes);
  const [page, setPage] = useState(toursState.page);
  const listRef = useRef<HTMLHeadingElement>(null);
  const list = TOURS.filter((x) => themes.length === 0 || themes.includes(x.theme as Theme));
  const totalPages = Math.max(1, Math.ceil(list.length / TOURS_PER_PAGE));
  const cur = Math.min(page, totalPages);
  const from = (cur - 1) * TOURS_PER_PAGE;
  const shown = list.slice(from, from + TOURS_PER_PAGE);
  useEffect(() => {
    Object.assign(toursState, { themes, page: cur });
  }, [themes, cur]);
  const toggle = (th: Theme) => {
    setThemes((v) => (v.includes(th) ? v.filter((x) => x !== th) : [...v, th]));
    setPage(1);
  };
  const goPage = (n: number) => {
    setPage(n);
    // 換頁後把焦點移到結果標題，鍵盤與螢幕報讀使用者能從新內容開始
    requestAnimationFrame(() => {
      listRef.current?.focus();
      listRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  };
  return (
    <>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t('tours.title')}</span>
          </nav>
          <h1>{t('tours.title')}</h1>
          <p className="lead">{t('tours.text')}</p>
          <div className="chips" role="group" aria-label={`${t('tours.title')}（${t('tours.filterHint')}）`}>
            <Chip
              active={themes.length === 0}
              onClick={() => {
                setThemes([]);
                setPage(1);
              }}
            >
              {t('all')}
            </Chip>
            {THEMES.map((th) => (
              <Chip key={th} active={themes.includes(th)} onClick={() => toggle(th)}>
                #{t(`theme.${th}`)}
              </Chip>
            ))}
          </div>
          <p className="muted small">{t('tours.filterHint')}</p>
        </div>
      </div>
      <div className="wrap section">
        <div className="section-row">
          <h2 ref={listRef} tabIndex={-1} className="h3 results" aria-live="polite">
            {t('tours.count', { n: list.length })}
            {list.length > 0 && <span className="muted small"> ・ {t('page.status', { p: cur, total: totalPages, from: from + 1, to: from + shown.length })}</span>}
          </h2>
          {themes.length > 0 && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setThemes([]);
                setPage(1);
              }}
            >
              {t('tours.clear')}
            </button>
          )}
        </div>
        {shown.length === 0 ? (
          <Empty icon="route" title={t('tours.none')} />
        ) : (
          <div className="grid-2">
            {shown.map((tour) => (
              <TourCard key={tour.id} id={tour.id} level={3} />
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <nav className="pager" aria-label={t('page.nav')}>
            <Button variant="secondary" size="sm" icon="left" disabled={cur === 1} onClick={() => goPage(cur - 1)}>
              {t('page.prev')}
            </Button>
            <ol>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  <button type="button" className="pager-n" aria-current={n === cur ? 'page' : undefined} aria-label={t('page.n', { n })} onClick={() => goPage(n)}>
                    {n}
                  </button>
                </li>
              ))}
            </ol>
            <Button variant="secondary" size="sm" disabled={cur === totalPages} onClick={() => goPage(cur + 1)}>
              {t('page.next')}
              <Icon name="right" size={16} />
            </Button>
          </nav>
        )}
      </div>
    </>
  );
}

function TourDetail({ id }: { id: string }) {
  const { t, p } = useI18n();
  const toast = useToast();
  const tour = TOUR_BY_ID[id];
  const [trip, store] = useTrip('web');
  const [sel, setSel] = useState<string | null>(null);
  const stops = tour.stops.map((s) => HERITAGE_BY_ID[s]);
  const allIn = tour.stops.every((s) => trip.stops.some((x) => x.heritageId === s));
  return (
    <article>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <a href="#web-tours">{t('tours.title')}</a> <span aria-hidden="true">/</span>{' '}
            <span aria-current="page">
              <ML m={tour.name} />
            </span>
          </nav>
          <p className="pill-tag dark">{t(`theme.${tour.theme}` as StrKey)}</p>
          <h1>
            <ML m={tour.name} />
          </h1>
          <ML m={tour.intro} as="p" className="lead" />
          <p className="tcard-facts big">
            <span>
              <Icon name="pin" size={16} /> {t('stopsN', { n: stops.length })}
            </span>
            <span>
              <Icon name="clock" size={16} /> {t('tours.duration')} {t('min', { n: tour.durationMin })}
            </span>
            <span>
              <Icon name="walk" size={16} /> {t('tours.distance')} {t('km', { n: tour.distanceKm })}
            </span>
          </p>
          <div className="row">
            <Button
              icon={allIn ? 'check' : 'plus'}
              variant={allIn ? 'secondary' : 'primary'}
              disabled={allIn}
              onClick={() => {
                const n = store.add(tour.stops);
                toast(t('imp.done', { n }));
              }}
            >
              {allIn ? t('inTrip') : t('tours.addAll')}
            </Button>
            <FavButton kind="tours" id={tour.id} name={p(tour.name)} platform="web" variant="inline" />
            <Button variant="secondary" icon="route" onClick={() => go('web-trip')}>
              {t('nav.trip')}
            </Button>
          </div>
        </div>
      </div>
      <div className="wrap tour-grid">
        <section className="tour-map" aria-labelledby="tm-h">
          <h2 id="tm-h" className="sr-only">
            {t('tours.map')}
          </h2>
          <MapView
            className="map-tall"
            markers={stops.map((h, i) => ({ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name), badge: String(i + 1) }))}
            route={stops}
            selectedId={sel}
            onSelect={setSel}
            fitKey={tour.id}
            layerControl
          />
        </section>
        <section aria-labelledby="tl-h">
          <h2 id="tl-h">{t('tours.list')}</h2>
          <p className="muted">{t('tours.order')}</p>
          <ol className="timeline">
            {stops.map((h, i) => (
              <li key={h.id} className={sel === h.id ? 'is-selected' : ''}>
                <span className="tl-n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <HeritageCard
                  h={h}
                  onOpen={() => go('web-site-' + h.id)}
                  fav={<FavButton kind="sites" id={h.id} name={p(h.name)} platform="web" />}
                  footer={
                    <>
                      <span className="muted">
                        <Icon name="clock" size={14} /> {t('min', { n: h.suggestedMinutes })}
                      </span>
                      <AddToTrip id={h.id} trip={trip} store={store} size="sm" />
                    </>
                  }
                />
                {i < stops.length - 1 && <p className="tl-next">→ {formatDistance(distanceM(h, stops[i + 1]))}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}

// ======================= 照片來源 =======================
function CreditsPage() {
  const { t, p } = useI18n();
  return (
    <>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t('photo.credits')}</span>
          </nav>
          <h1>{t('photo.credits')}</h1>
          <p className="lead">{t('credits.text')}</p>
        </div>
      </div>
      <div className="wrap section">
        <div className="table-scroll" tabIndex={0} role="region" aria-label={t('photo.credits')}>
          <table className="credits">
            <thead>
              <tr>
                <th scope="col">{t('credits.usedFor')}</th>
                <th scope="col">{t('credits.photo')}</th>
                <th scope="col">{t('credits.author')}</th>
                <th scope="col">{t('credits.license')}</th>
                <th scope="col">{t('credits.changes')}</th>
              </tr>
            </thead>
            <tbody>
              {PHOTO_CREDITS.map((cr) => (
                <tr key={cr.id}>
                  <th scope="row">{cr.id === 'hero' ? t('credits.hero') : HERITAGE_BY_ID[cr.id] ? p(HERITAGE_BY_ID[cr.id].name) : cr.id}</th>
                  <td>
                    <a href={cr.source} target="_blank" rel="noopener noreferrer">
                      {cr.file}
                    </a>
                  </td>
                  <td>{cr.author}</td>
                  <td>
                    <a href={cr.licenseUrl || cr.source} target="_blank" rel="noopener noreferrer license">
                      {cr.license}
                    </a>
                  </td>
                  <td>{t(cr.id === 'hero' ? 'credits.chgHero' : 'credits.chgAll')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

// ======================= 我的收藏 =======================
function FavoritesPage() {
  const { t, p } = useI18n();
  const [fav] = useFavorites('web');
  const [trip, store] = useTrip('web');
  const sites = fav.sites.map((id) => HERITAGE_BY_ID[id]).filter(Boolean);
  const tours = fav.tours.filter((id) => TOUR_BY_ID[id]);
  return (
    <>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t('fav.title')}</span>
          </nav>
          <h1>{t('fav.title')}</h1>
          <p className="lead">{t('fav.text')}</p>
          <p className="muted" aria-live="polite">
            {t('fav.countN', { n: favCount(fav) })}
          </p>
        </div>
      </div>
      <div className="wrap section">
        {sites.length + tours.length === 0 ? (
          <Empty
            icon="heart"
            title={t('fav.empty')}
            text={t('fav.emptyHint')}
            action={
              <div className="row">
                <Button icon="map" onClick={() => go('web-map')}>
                  {t('nav.map')}
                </Button>
                <Button variant="secondary" icon="route" onClick={() => go('web-tours')}>
                  {t('nav.tours')}
                </Button>
              </div>
            }
          />
        ) : (
          <>
            {sites.length > 0 && (
              <section className="fav-section" aria-labelledby="fav-sites-h">
                <h2 id="fav-sites-h">
                  {t('fav.sites')}（{sites.length}）
                </h2>
                <div className="grid-3">
                  {sites.map((h) => (
                    <HeritageCard key={h.id} h={h} level={3} onOpen={() => go('web-site-' + h.id)} fav={<FavButton kind="sites" id={h.id} name={p(h.name)} platform="web" />} footer={<AddToTrip id={h.id} trip={trip} store={store} size="sm" />} />
                  ))}
                </div>
              </section>
            )}
            {tours.length > 0 && (
              <section className="fav-section" aria-labelledby="fav-tours-h">
                <h2 id="fav-tours-h">
                  {t('fav.tours')}（{tours.length}）
                </h2>
                <div className="grid-4">
                  {tours.map((id) => (
                    <TourCard key={id} id={id} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}

// ======================= 個人行程 =======================
function TripPage() {
  const { t, p } = useI18n();
  const [trip, store] = useTrip('web');
  const [share, setShare] = useState(false);
  const [imp, setImp] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const stops = trip.stops.map((s) => HERITAGE_BY_ID[s.heritageId]).filter(Boolean);
  const total = routeLengthM(stops);
  return (
    <>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t('trip.title')}</span>
          </nav>
          <h1>{t('trip.title')}</h1>
          <div className="trip-form">
            <label htmlFor="trip-name">{t('trip.name')}</label>
            <input id="trip-name" value={trip.name} onChange={(e) => store.rename(e.target.value)} maxLength={60} />
          </div>
          <div className="row">
            <Button icon="qr" onClick={() => setShare(true)}>
              {t('trip.share')}
            </Button>
            <Button variant="secondary" icon="scan" onClick={() => setImp(true)}>
              {t('trip.import')}
            </Button>
          </div>
          <p className="muted small">
            <Icon name="info" size={14} /> {t('trip.local')}
          </p>
        </div>
      </div>
      <div className="wrap tour-grid">
        <section className="tour-map" aria-label={t('tours.map')}>
          <MapView
            className="map-tall"
            markers={stops.map((h, i) => ({ id: h.id, lat: h.lat, lng: h.lng, label: p(h.name), badge: String(i + 1) }))}
            route={stops}
            selectedId={sel}
            onSelect={setSel}
            fitKey={'trip' + stops.length}
            fitTo={stops.length ? stops : HERITAGE}
          />
        </section>
        <section aria-labelledby="trip-list-h">
          <div className="section-row">
            <h2 id="trip-list-h">{t('stopsN', { n: stops.length })}</h2>
            {stops.length > 1 && <span className="muted">{t('trip.total', { d: formatDistance(total) })}</span>}
          </div>
          {stops.length === 0 ? (
            <Empty
              icon="route"
              title={t('trip.empty')}
              text={t('trip.emptyHint')}
              action={
                <div className="row center">
                  <Button icon="map" onClick={() => go('web-map')}>
                    {t('nav.map')}
                  </Button>
                  <Button variant="secondary" icon="route" onClick={() => go('web-tours')}>
                    {t('nav.tours')}
                  </Button>
                </div>
              }
            />
          ) : (
            <TripList />
          )}
        </section>
      </div>
      <Modal open={share} onClose={() => setShare(false)} title={t('trip.qrTitle')}>
        <SharePanel trip={trip} />
      </Modal>
      <Modal open={imp} onClose={() => setImp(false)} title={t('imp.title')}>
        <ImportPanel store={store} onDone={() => setImp(false)} />
      </Modal>
    </>
  );
}

export function TripList({ platform = 'web', onOpen }: { platform?: 'web' | 'app'; onOpen?: (id: string) => void }) {
  const { t, p } = useI18n();
  const [trip, store] = useTrip(platform);
  const toast = useToast();
  const stops = trip.stops.map((s) => HERITAGE_BY_ID[s.heritageId]).filter(Boolean);
  const focusAfter = (id: string, which: 'up' | 'down') =>
    requestAnimationFrame(() => (document.querySelector(`[data-trip="${platform}-${id}"] [data-act="${which}"]`) as HTMLButtonElement | null)?.focus());
  return (
    <ol className="trip-list">
      {stops.map((h, i) => (
        <li key={h.id} data-trip={`${platform}-${h.id}`} className="trip-item">
          <span className="tl-n" aria-hidden="true">
            {i + 1}
          </span>
          <img src={h.image.src} alt="" />
          <div className="trip-item-body">
            <button type="button" className="link-btn strong" onClick={() => (onOpen ? onOpen(h.id) : go(`${platform}-site-${h.id}`))}>
              <ML m={h.name} />
            </button>
            <span className="muted small">
              {t(`cat.${h.category}` as StrKey)}・{t('min', { n: h.suggestedMinutes })}
            </span>
          </div>
          <div className="trip-item-act">
            <IconButton
              icon="up"
              data-act="up"
              label={`${t('trip.up')}：${p(h.name)}`}
              disabled={i === 0}
              onClick={() => {
                store.move(h.id, -1);
                focusAfter(h.id, i - 1 === 0 ? 'down' : 'up');
              }}
            />
            <IconButton
              icon="down"
              data-act="down"
              label={`${t('trip.down')}：${p(h.name)}`}
              disabled={i === stops.length - 1}
              onClick={() => {
                store.move(h.id, 1);
                focusAfter(h.id, i + 1 === stops.length - 1 ? 'up' : 'down');
              }}
            />
            <IconButton
              icon="trash"
              label={`${t('trip.remove')}：${p(h.name)}`}
              onClick={() => {
                store.remove(h.id);
                toast(`${t('trip.remove')}：${p(h.name)}`);
              }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
