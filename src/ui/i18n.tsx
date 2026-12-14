import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, LANGS, type Lang, type LocalizedText, type Multilingual } from '../core/types';
import { STRINGS, type StrKey } from '../core/i18n/strings';

export interface Picked {
  text: string;
  /** 實際顯示的語言 */
  lang: Lang;
  /** 目標語言尚未翻譯，改顯示預設語言 */
  fallback: boolean;
  meta: LocalizedText;
}

/** 依語言取出內容；未完成翻譯時退回繁體中文（規格 03：未完成翻譯時顯示預設語言或原文） */
export function pick(m: Multilingual, lang: Lang): Picked {
  const hit = m[lang];
  if (hit && hit.text) return { text: hit.text, lang, fallback: false, meta: hit };
  const d = m['zh-TW'];
  return { text: d.text, lang: DEFAULT_LANG, fallback: lang !== DEFAULT_LANG, meta: d };
}

export function format(s: string, vars?: Record<string, string | number>) {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : s;
}

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: StrKey, vars?: Record<string, string | number>) => string;
  p: (m: Multilingual) => string;
}
const I18n = createContext<Ctx | null>(null);

function initialLang(storageKey: string): Lang {
  try {
    const s = localStorage.getItem(storageKey) as Lang | null;
    if (s && LANGS.includes(s)) return s;
  } catch {
    /* ignore */
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : '').toLowerCase();
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('en')) return 'en';
  return DEFAULT_LANG;
}

/** 語言設定：Web 與 App 各自保存；切換語言不影響路由與行程狀態 */
export function I18nProvider({ storageKey, children, syncDocumentLang }: { storageKey: string; children: ReactNode; syncDocumentLang?: boolean }) {
  const [lang, setLangState] = useState<Lang>(() => initialLang(storageKey));
  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(storageKey, l);
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    if (syncDocumentLang) document.documentElement.lang = lang;
  }, [lang, syncDocumentLang]);
  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (k, vars) => format(STRINGS[lang][k] ?? STRINGS[DEFAULT_LANG][k] ?? k, vars),
      p: (m) => pick(m, lang).text,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang]
  );
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18n);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}
