import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { CulturalHeritage, HeritageCategory, Lang, LiveNotice, Multilingual } from '../core/types';
import { LANGS } from '../core/types';
import { LANG_NAMES } from '../core/i18n/strings';
import { latestNews, liveNoticesFor, translateService } from '../core/services';
import { SOURCE_URLS, type DataSource } from '../core/types';
import { Icon, type IconName } from './Icon';
import { pick, useI18n } from './i18n';
import { useFavorites, type Platform, type TripStore } from './store';
import type { FavKind } from '../core/favorites';
import { CREDIT_BY_ID } from '../core/data/photoCredits';

export const CATEGORIES: HeritageCategory[] = ['monument', 'historic-building', 'memorial', 'settlement', 'archaeological', 'historic-site', 'landscape'];

// ---------------- Button ----------------
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'light';
  icon?: IconName;
  size?: 'md' | 'sm';
};
export function Button({ variant = 'primary', icon, size = 'md', className = '', children, ...rest }: BtnProps) {
  return (
    <button type="button" className={`btn btn-${variant} btn-${size} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children && <span>{children}</span>}
    </button>
  );
}

export function IconButton({ icon, label, className = '', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

// ---------------- 標示 ----------------
export function MockBadge({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <span className="mock-badge">
      <Icon name="info" size={14} />
      {children ?? t('mock')}
    </span>
  );
}

export function Chip({ active, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button type="button" className={`chip ${active ? 'is-active' : ''}`} aria-pressed={active} {...rest}>
      {children}
    </button>
  );
}

export function CategoryChips({ value, onChange, counts }: { value: HeritageCategory | 'all'; onChange: (c: HeritageCategory | 'all') => void; counts?: Record<string, number> }) {
  const { t } = useI18n();
  return (
    <div className="chips" role="group" aria-label={t('detail.category')}>
      <Chip active={value === 'all'} onClick={() => onChange('all')}>
        {t('all')}
      </Chip>
      {CATEGORIES.map((c) => (
        <Chip key={c} active={value === c} onClick={() => onChange(c)}>
          {t(`cat.${c}` as const)}
          {counts && <span className="chip-n">{counts[c] ?? 0}</span>}
        </Chip>
      ))}
    </div>
  );
}

// ---------------- 橫向滑動列（含滑動提示） ----------------
/** 內容不壓縮、可左右滑動；兩側漸層與箭頭提示還有更多內容 */
export function SwipeRow({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: true });
  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdge({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const nudge = (d: number) => ref.current?.scrollBy({ left: d * 160, behavior: 'smooth' });
  return (
    <div className={`swipe ${edge.l ? 'can-l' : ''} ${edge.r ? 'can-r' : ''}`}>
      <div className="scroll-x" ref={ref} onScroll={update}>
        {children}
      </div>
      {edge.l && (
        <button type="button" className="swipe-arrow l" onClick={() => nudge(-1)} aria-label={t('chips.swipe')} tabIndex={-1}>
          <Icon name="left" size={18} />
        </button>
      )}
      {edge.r && (
        <button type="button" className="swipe-arrow r" onClick={() => nudge(1)} aria-label={t('chips.swipe')} tabIndex={-1}>
          <Icon name="right" size={18} />
        </button>
      )}
      {(edge.l || edge.r) && (
        <p className="swipe-hint" aria-hidden="true">
          <Icon name="left" size={14} /> {t('chips.swipe')} <Icon name="right" size={14} />
        </p>
      )}
    </div>
  );
}

// ---------------- 語言切換 ----------------
export function LangSwitcher({ compact }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const id = useId();
  return (
    <div className={`lang ${compact ? 'lang-compact' : ''}`}>
      <label htmlFor={id} className="lang-label">
        <Icon name="globe" size={18} />
        <span className="sr-only">{t('lang')}</span>
      </label>
      <select id={id} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
        {LANGS.map((l) => (
          <option key={l} value={l} lang={l}>
            {LANG_NAMES[l]}
          </option>
        ))}
      </select>
    </div>
  );
}

// ---------------- 多語文字 ----------------
/** 顯示多語內容；若目前語言尚未翻譯，顯示繁中並加註（並設定正確的 lang 屬性供螢幕閱讀器使用） */
export function ML({ m, as: Tag = 'span', className }: { m: Multilingual; as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div'; className?: string }) {
  const { lang } = useI18n();
  const r = pick(m, lang);
  return (
    <Tag className={className} lang={r.fallback ? r.lang : undefined}>
      {r.text}
    </Tag>
  );
}

export function FallbackNote({ m }: { m: Multilingual }) {
  const { lang, t } = useI18n();
  if (!pick(m, lang).fallback) return null;
  return (
    <p className="note note-warn" role="note">
      <Icon name="info" size={16} />
      {t('notTranslated')}
    </p>
  );
}

export function TranslationMeta({ m }: { m: Multilingual }) {
  const { lang, t } = useI18n();
  const r = pick(m, lang);
  return (
    <span className="tr-meta">
      {t(`tr.${r.meta.source}` as const)}・{t(`st.${r.meta.status}` as const)}
    </span>
  );
}

// ---------------- 第三層：即時介接資料 ----------------
export function NoticeItem({ n, hideMock }: { n: LiveNotice; hideMock?: boolean }) {
  const { lang, t } = useI18n();
  const [state, setState] = useState<{ text: string; translated: boolean; loading: boolean }>({ text: n.text, translated: false, loading: lang !== n.originalLang });
  const [showOrig, setShowOrig] = useState(false);
  useEffect(() => {
    let alive = true;
    if (lang === n.originalLang) {
      setState({ text: n.text, translated: false, loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    translateService.translate(n.text, n.originalLang, lang).then((r) => alive && setState({ ...r, loading: false }));
    return () => {
      alive = false;
    };
  }, [lang, n]);
  const needsTr = lang !== n.originalLang;
  const failed = needsTr && !state.loading && !state.translated;
  const date = new Date(n.publishedAt).toLocaleDateString(lang, { month: 'short', day: 'numeric' });
  return (
    <li className="notice">
      <div className="notice-head">
        <span className="notice-date">{date}</span>
        <SourceTag source={n.source} hideMock={hideMock} />
        {needsTr && state.translated && <span className="tag tag-amber">{t('detail.autoTr')}</span>}
      </div>
      {state.loading ? (
        <p aria-busy="true">{t('detail.translating')}</p>
      ) : (
        <>
          {failed && <p className="note note-warn">{t('detail.trFail')}</p>}
          <p lang={!state.translated || showOrig ? n.originalLang : lang}>{showOrig ? n.text : state.text}</p>
          {state.translated && (
            <button type="button" className="link-btn" onClick={() => setShowOrig((v) => !v)} aria-pressed={showOrig}>
              {showOrig ? t('detail.showTr') : t('detail.showOrig')}
            </button>
          )}
        </>
      )}
    </li>
  );
}

export function LiveNotices({ heritageId }: { heritageId: string }) {
  const { t } = useI18n();
  const [failing, setFailing] = useState(translateService.failing);
  const [k, setK] = useState(0);
  const items = liveNoticesFor(heritageId);
  return (
    <section className="live" aria-labelledby={`live-${heritageId}`}>
      <div className="section-row">
        <h3 id={`live-${heritageId}`}>{t('detail.live')}</h3>
        <MockBadge />
      </div>
      {items.length === 0 ? (
        <p className="muted">{t('detail.liveNone')}</p>
      ) : (
        <ul className="notices" key={k}>
          {items.map((n) => (
            <NoticeItem key={n.id + failing} n={n} />
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <label className="check">
          <input
            type="checkbox"
            checked={failing}
            onChange={(e) => {
              translateService.failing = e.target.checked;
              setFailing(e.target.checked);
              setK((x) => x + 1);
            }}
          />
          <span>{t('detail.trSim')}</span>
        </label>
      )}
    </section>
  );
}

/** 資料來源標籤：國家文化資產網／文化部連到官網；hideMock 供首頁最新消息使用 */
export function SourceTag({ source, hideMock }: { source: DataSource; hideMock?: boolean }) {
  const { t } = useI18n();
  const name = t(`src.${source}` as const);
  return (
    <span className="notice-src">
      {source === 'site' ? name : <a href={SOURCE_URLS[source]} target="_blank" rel="noopener noreferrer">{name}<span className="sr-only">（{t('news.more')}）</span></a>}
      {!hideMock && <span className="muted">（{t('mock')}）</span>}
    </span>
  );
}

/** 最新消息（文化部、國家文化資產網，第三層即時資料：自動翻譯並保留原文） */
export function NewsList({ limit = 4 }: { limit?: number }) {
  const { t } = useI18n();
  return (
    <div className="news">
      <ul className="notices news-list">
        {latestNews().slice(0, limit).map((n) => (
          <NoticeItem key={n.id} n={n} hideMock />
        ))}
      </ul>
      <p className="news-links">
        {(['moc', 'nchdb'] as const).map((s) => (
          <a key={s} className="btn btn-secondary btn-sm" href={SOURCE_URLS[s]} target="_blank" rel="noopener noreferrer">
            {t(`src.${s}` as const)}・{t('news.more')}
          </a>
        ))}
      </p>
    </div>
  );
}

/** 文化資產詳細頁的資料來源區塊 */
export function SourceLinks({ name }: { name?: Multilingual }) {
  const { t, p } = useI18n();
  return (
    <section className="sources" aria-labelledby="src-h">
      <div className="section-row">
        <h3 id="src-h">{t('detail.sources')}</h3>
        <MockBadge />
      </div>
      <ul>
        <li>
          <a href={SOURCE_URLS.nchdb} target="_blank" rel="noopener noreferrer">
            {t('src.nchdb')}
          </a>
          ：{t('detail.nchdbLink')}
        </li>
        <li>
          <a href={SOURCE_URLS.moc} target="_blank" rel="noopener noreferrer">
            {t('src.moc')}
          </a>
          ：{t('detail.mocLink')}
        </li>
      </ul>
      {name && (
        <p className="ref">
          <strong>{t('src.ref')}：</strong>
          {t('src.refLine', { name: p(name) })}{' '}
          <a href={SOURCE_URLS.nchdb} target="_blank" rel="noopener noreferrer">
            https://nchdb.boch.gov.tw/
          </a>
        </p>
      )}
      <p className="muted small">{t('detail.syncNote')}</p>
    </section>
  );
}

// ---------------- 加入行程 ----------------
export function AddToTrip({ id, trip, store, size = 'md', onAdded }: { id: string; trip: { stops: { heritageId: string }[] }; store: TripStore; size?: 'md' | 'sm'; onAdded?: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const inTrip = trip.stops.some((s) => s.heritageId === id);
  return (
    <Button
      size={size}
      variant={inTrip ? 'secondary' : 'primary'}
      icon={inTrip ? 'check' : 'plus'}
      aria-pressed={inTrip}
      onClick={() => {
        if (inTrip) {
          store.remove(id);
          toast(t('trip.remove') + ' ✓');
        } else {
          store.add([id]);
          toast(t('inTrip') + ' ✓');
          onAdded?.();
        }
      }}
    >
      {inTrip ? t('inTrip') : t('addToTrip')}
    </Button>
  );
}

// ---------------- 照片出處（創用 CC 標示） ----------------
export function PhotoCredit({ id, className = '' }: { id: string; className?: string }) {
  const { t } = useI18n();
  const cr = CREDIT_BY_ID[id];
  if (!cr) return null;
  return (
    <span className={`photo-credit ${className}`}>
      <a href={cr.source} target="_blank" rel="noopener noreferrer">
        {t('photo.by', { author: cr.author })}
      </a>
      {' ・ '}
      <a href={cr.licenseUrl || cr.source} target="_blank" rel="noopener noreferrer license">
        {cr.license}
      </a>
    </span>
  );
}

// ---------------- 愛心收藏 ----------------
/** 收藏切換鈕：aria-pressed 表示狀態，名稱帶景點／遊程名稱，切換後以 toast（role=status）播報。 */
export function FavButton({ kind, id, name, platform, variant = 'overlay' }: { kind: FavKind; id: string; name: string; platform: Platform; variant?: 'overlay' | 'inline' }) {
  const { t } = useI18n();
  const toast = useToast();
  const [fav, store] = useFavorites(platform);
  const on = fav[kind].includes(id);
  // 名稱固定，狀態只由 aria-pressed 表達，避免讀成「取消收藏，已按下」
  const label = t('fav.label', { name });
  const hint = t(on ? 'fav.remove' : 'fav.add', { name });
  return (
    <button
      type="button"
      className={`fav-btn fav-${variant} ${on ? 'is-on' : ''}`}
      aria-pressed={on}
      aria-label={variant === 'overlay' ? label : undefined}
      title={hint}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        toast(store.toggle(kind, id) ? t('fav.added') : t('fav.removed'));
      }}
    >
      <Icon name="heart" size={variant === 'overlay' ? 20 : 18} solid={on} />
      {/* 文字固定不變，狀態由 aria-pressed 與實心愛心表示 */}
      {variant === 'inline' && <span>{t('nav.favShort')}</span>}
    </button>
  );
}

// ---------------- 景點卡片 ----------------
export function H({ level, className, children }: { level: 2 | 3; className?: string; children: ReactNode }) {
  return level === 2 ? <h2 className={className}>{children}</h2> : <h3 className={className}>{children}</h3>;
}

export function HeritageCard({ h, onOpen, footer, index, compact, level = 3, fav }: { h: CulturalHeritage; onOpen: () => void; footer?: ReactNode; index?: number; compact?: boolean; level?: 2 | 3; fav?: ReactNode }) {
  const { t, p } = useI18n();
  return (
    <article className={`hcard ${compact ? 'hcard-compact' : ''}`}>
      <div className="hcard-media">
        <img src={h.image.src} alt={p(h.image.alt)} loading="lazy" />
        {index !== undefined && <span className="hcard-index">{index}</span>}
        <span className="hcard-cat">{t(`cat.${h.category}` as const)}</span>
        {fav}
      </div>
      <div className="hcard-body">
        <H level={level} className="hcard-title">
          <button type="button" className="stretch" onClick={onOpen}>
            <ML m={h.name} />
          </button>
        </H>
        <p className="hcard-meta">
          <Icon name="pin" size={14} />
          <ML m={h.address} />
        </p>
        {!compact && <ML m={h.summary} as="p" className="hcard-sum" />}
        {footer && <div className="hcard-foot">{footer}</div>}
      </div>
    </article>
  );
}

// ---------------- Modal ----------------
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const hid = useId();
  const { t } = useI18n();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute('open', '');
      }
    } else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} aria-labelledby={hid} onClose={onClose} onCancel={onClose}>
      {open && (
        <>
          <div className="modal-head">
            <h2 id={hid}>{title}</h2>
            <IconButton icon="close" label={t('close')} onClick={onClose} />
          </div>
          <div className="modal-body">{children}</div>
        </>
      )}
    </dialog>
  );
}

// ---------------- Toast（aria-live） ----------------
const ToastCtx = createContext<(msg: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const timer = useRef<number>();
  const show = useCallback((m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(''), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className={`toast ${msg ? 'is-on' : ''}`} role="status" aria-live="polite">
        {msg}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <Icon name={icon} size={32} />
      <h2 className="h3">{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
