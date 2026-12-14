// 外部服務介接層（規格第 09 節）。前端只依賴這裡的介面；
// 展示版以 Mock 實作，正式上線時替換為 *Live* 實作並設定 API 金鑰即可。
import type { AudioGuide, Lang, LatLng, LiveNotice } from '../types';
import { AUDIO_GUIDES, LIVE_NOTICES, NEWS } from '../data/tours';

export type IntegrationMode = 'mock' | 'live';
export interface IntegrationInfo {
  key: 'translate' | 'tts' | 'map' | 'geolocation' | 'notification' | 'heritage-api' | 'nchdb' | 'moc';
  mode: IntegrationMode;
}

/** 目前各服務的介接狀態。展示版全部為 mock，畫面上會以「模擬」標示 */
export const INTEGRATIONS: IntegrationInfo[] = [
  { key: 'nchdb', mode: 'mock' },
  { key: 'moc', mode: 'mock' },
  { key: 'translate', mode: 'mock' },
  { key: 'tts', mode: 'mock' },
  { key: 'map', mode: 'mock' },
  { key: 'geolocation', mode: 'mock' },
  { key: 'notification', mode: 'mock' },
];

// ---------------- Google Translate（第三層即時翻譯） ----------------
export interface TranslateResult {
  text: string;
  /** false = 翻譯失敗或未翻譯，顯示的是原文 */
  translated: boolean;
}
export interface TranslateService {
  translate(text: string, from: Lang, to: Lang): Promise<TranslateResult>;
}

/** 正式介接：Google Cloud Translation v2。需由後端代理以避免金鑰外洩 */
export class GoogleTranslateLive implements TranslateService {
  constructor(private endpoint: string) {}
  async translate(text: string, from: Lang, to: Lang): Promise<TranslateResult> {
    if (from === to) return { text, translated: false };
    try {
      const r = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: text, source: from, target: to, format: 'text' }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      return { text: j.data.translations[0].translatedText, translated: true };
    } catch {
      return { text, translated: false };
    }
  }
}

/** 模擬翻譯：以預先準備的譯文回應，並可模擬 API 失效 */
const MOCK_MT: Record<string, Partial<Record<Lang, string>>> = {
  n1: {
    en: 'A ceremony will be held on Saturday morning; the route through the main hall will change. Please follow staff directions.',
    ja: '今週土曜日の午前に祭典が行われ、本殿の参拝ルートが変更されます。現場スタッフの指示に従ってください。',
    ko: '이번 주 토요일 오전에 제례가 열려 본전 참배 동선이 변경됩니다. 현장 직원의 안내를 따라 주세요.',
  },
  n2: { en: 'Closed every Monday; open on national holidays.', ja: '毎週月曜休館、祝日は開館します。', ko: '매주 월요일 휴관, 공휴일은 정상 개방합니다.' },
  n3: {
    en: 'Traffic controls on Dihua Street during the New Year market. Taking the MRT is recommended.',
    ja: '年末市の期間中、迪化街で交通規制を実施します。MRTのご利用をおすすめします。',
    ko: '설 시장 기간 디화제에 교통 통제가 시행됩니다. MRT 이용을 권장합니다.',
  },
  n4: {
    en: 'Please lower your voice during the morning and evening chanting. No flash photography.',
    ja: '朝夕の読経の時間は声を控えてください。フラッシュ撮影は禁止です。',
    ko: '아침저녁 독경 시간에는 목소리를 낮춰 주세요. 플래시 촬영은 금지입니다.',
  },
  n5: { en: 'A weekend market will be held at North Gate Plaza; expect crowds.', ja: '週末に北門広場でマーケットが開催され、周辺が混雑します。', ko: '주말에 북문 광장에서 시장이 열려 주변이 붐빕니다.' },
  news1: {
    en: 'Heritage walking season begins: monuments and historic buildings will offer scheduled weekend tours.',
    ja: '文化財まち歩きシーズンが開幕。各地の古跡や歴史建築で週末に定時ガイドが行われます。',
    ko: '문화유산 걷기 시즌이 시작되어 각지 고적과 역사 건축에서 주말 정기 해설이 열립니다.',
  },
  news2: {
    en: 'The National Cultural Heritage Database has updated its historic building records, searchable by city and category.',
    ja: '国家文化資産網の歴史建築登録データが更新され、県市・種別で検索できます。',
    ko: '국가문화자산망의 역사 건축 등록 자료가 갱신되어 시·현과 유형별로 검색할 수 있습니다.',
  },
  news3: {
    en: 'Winter cultural events are now listed. Some sessions require registration and places are limited.',
    ja: '冬の文化イベント情報を公開しました。一部は事前申込制で定員があります。',
    ko: '겨울 문화 행사 정보가 공개되었습니다. 일부 회차는 사전 신청이 필요하며 인원이 제한됩니다.',
  },
  news4: {
    en: 'Some areas are closed during monument restoration. Please check the latest notices before visiting.',
    ja: '古跡の修復期間中は一部が閉鎖されます。見学前に最新のお知らせをご確認ください。',
    ko: '고적 복원 기간에는 일부 공간이 폐쇄됩니다. 방문 전 최신 공지를 확인하세요.',
  },
  n6: { en: 'Residents still live in the settlement. Please do not enter private homes.', ja: '集落には今も住民が暮らしています。私有の住居には立ち入らないでください。' },
};

export class MockTranslateService implements TranslateService {
  /** 設為 true 可模擬 Google Translate API 失效，畫面將改顯示原文 */
  failing = false;
  async translate(text: string, from: Lang, to: Lang): Promise<TranslateResult> {
    await new Promise((r) => setTimeout(r, 350));
    if (from === to) return { text, translated: false };
    if (this.failing) return { text, translated: false };
    const notice = [...LIVE_NOTICES, ...NEWS].find((n) => n.text === text);
    const out = notice && MOCK_MT[notice.id]?.[to];
    return out ? { text: out, translated: true } : { text, translated: false };
  }
}
export const translateService = new MockTranslateService();

/**
 * 國家文化資產網（nchdb.boch.gov.tw）、文化部（moc.gov.tw）介接。
 * 兩站皆以網頁為主，正式版需向主管機關申請開放資料或 API 介接，並由後端排程同步；
 * 展示版回傳 Mock Data，畫面標示「模擬」並連結官網。
 */
export function latestNews(): LiveNotice[] {
  return [...NEWS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export function liveNoticesFor(heritageId: string): LiveNotice[] {
  return LIVE_NOTICES.filter((n) => n.heritageId === heritageId);
}

// ---------------- 語音導覽 / Text-to-Speech ----------------
export function getAudioGuide(heritageId: string, lang: Lang): AudioGuide | null {
  return AUDIO_GUIDES.find((g) => g.heritageId === heritageId && g.lang === lang) ?? null;
}
export function audioLangsFor(heritageId: string): Lang[] {
  return AUDIO_GUIDES.filter((g) => g.heritageId === heritageId).map((g) => g.lang);
}

const VOICE_LANG: Record<Lang, string> = { 'zh-TW': 'zh-TW', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR' };

export type PlayerState = 'idle' | 'playing' | 'paused' | 'ended' | 'error';
export interface GuidePlayer {
  play(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  readonly simulated: boolean;
}

/**
 * 建立播放器：有正式語音檔時以 <audio> 播放；
 * 尚無語音檔時以瀏覽器 Web Speech API 朗讀文字稿模擬 TTS（畫面會標示「模擬」）。
 */
export function createPlayer(
  guide: AudioGuide,
  rate: number,
  on: { state: (s: PlayerState) => void; progress: (charIndex: number, ratio: number) => void }
): GuidePlayer {
  if (guide.audioUrl) {
    const a = new Audio(guide.audioUrl);
    a.playbackRate = rate;
    a.ontimeupdate = () => on.progress(Math.floor((a.currentTime / a.duration) * guide.transcript.length), a.currentTime / a.duration);
    a.onended = () => on.state('ended');
    a.onerror = () => on.state('error');
    return {
      simulated: false,
      play: () => a.play().then(() => on.state('playing')).catch(() => on.state('error')),
      pause: () => (a.pause(), on.state('paused')),
      resume: () => a.play().then(() => on.state('playing')),
      stop: () => (a.pause(), (a.currentTime = 0), on.state('idle')),
    };
  }
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  // 無 TTS 時以計時器模擬進度，確保展示流程仍可操作
  let timer: number | undefined;
  let pos = 0;
  const total = guide.transcript.length;
  const tick = () => {
    pos = Math.min(total, pos + Math.max(1, Math.round(total / (guide.durationSec * 4))) * rate);
    on.progress(pos, pos / total);
    if (pos >= total) {
      window.clearInterval(timer);
      on.state('ended');
    }
  };
  let utter: SpeechSynthesisUtterance | undefined;
  const startSpeech = () => {
    if (!synth) return false;
    try {
      synth.cancel();
      utter = new SpeechSynthesisUtterance(guide.transcript);
      utter.lang = VOICE_LANG[guide.lang];
      utter.rate = rate;
      const v = synth.getVoices().find((x) => x.lang.replace('_', '-').startsWith(VOICE_LANG[guide.lang].slice(0, 2)));
      if (v) utter.voice = v;
      utter.onboundary = (e) => {
        pos = e.charIndex;
        on.progress(pos, pos / total);
      };
      utter.onend = () => {
        window.clearInterval(timer);
        on.progress(total, 1);
        on.state('ended');
      };
      synth.speak(utter);
      return v !== undefined;
    } catch {
      return false;
    }
  };
  let usingSpeech = false;
  return {
    simulated: true,
    play() {
      pos = 0;
      usingSpeech = startSpeech();
      if (!usingSpeech) {
        synth?.cancel();
        timer = window.setInterval(tick, 250);
      }
      on.state('playing');
    },
    pause() {
      if (usingSpeech) synth?.pause();
      else window.clearInterval(timer);
      on.state('paused');
    },
    resume() {
      if (usingSpeech) synth?.resume();
      else timer = window.setInterval(tick, 250);
      on.state('playing');
    },
    stop() {
      synth?.cancel();
      window.clearInterval(timer);
      pos = 0;
      on.progress(0, 0);
      on.state('idle');
    },
  };
}

// ---------------- Geolocation ----------------
export type LocationStatus = 'unknown' | 'granted' | 'denied' | 'unavailable' | 'simulated';
export interface LocationProvider {
  start(onPos: (p: LatLng) => void, onStatus: (s: LocationStatus) => void): () => void;
}
/** 正式：瀏覽器 / 裝置定位。原生 App 改用 Capacitor 或 React Native 背景定位外掛 */
export const browserLocation: LocationProvider = {
  start(onPos, onStatus) {
    if (!('geolocation' in navigator)) {
      onStatus('unavailable');
      return () => {};
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        onStatus('granted');
        onPos({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      (e) => onStatus(e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  },
};

// ---------------- Local Notification ----------------
export type NotifyPermission = 'default' | 'granted' | 'denied' | 'unsupported';
export function systemNotifyPermission(): NotifyPermission {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission as NotifyPermission;
}
export async function requestSystemNotify(): Promise<NotifyPermission> {
  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    return (await Notification.requestPermission()) as NotifyPermission;
  } catch {
    return 'denied';
  }
}
/** 嘗試發送系統通知；失敗時回傳 false，由 App 內通知橫幅代替 */
export function sendSystemNotify(title: string, body: string, onClick: () => void): boolean {
  if (systemNotifyPermission() !== 'granted') return false;
  try {
    const n = new Notification(title, { body, tag: title });
    n.onclick = () => {
      window.focus();
      onClick();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
