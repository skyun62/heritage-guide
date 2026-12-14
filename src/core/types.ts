// 核心資料模型（規格第 09 節）。Web 與 App 共用。

export type Lang = 'zh-TW' | 'en' | 'ja' | 'ko';
export const LANGS: Lang[] = ['zh-TW', 'en', 'ja', 'ko'];
export const DEFAULT_LANG: Lang = 'zh-TW';

/** 文化資產法定類別 */
export type HeritageCategory =
  | 'monument' // 古蹟
  | 'historic-building' // 歷史建築
  | 'memorial' // 紀念建築
  | 'settlement' // 聚落建築群
  | 'archaeological' // 考古遺址
  | 'historic-site' // 史蹟
  | 'landscape'; // 文化景觀

/** 翻譯來源：第一層由翻譯公司、第二層 AI 初譯 + 人工校稿、第三層 Google Translate 即時翻譯 */
export type TranslationSource = 'original' | 'agency' | 'ai' | 'machine-realtime';
export type ReviewStatus = 'approved' | 'in-review' | 'draft' | 'unreviewed';

/** Multilingual Content：單一欄位在某語言下的翻譯與審核狀態 */
export interface LocalizedText {
  text: string;
  source: TranslationSource;
  status: ReviewStatus;
}
/** 依語言存放的翻譯；缺少的語言代表尚未完成翻譯 */
export type Multilingual = Partial<Record<Lang, LocalizedText>> & { 'zh-TW': LocalizedText };

/** Cultural Heritage：文化資產基本資料、座標及圖片 */
export interface CulturalHeritage {
  id: string;
  category: HeritageCategory;
  grade: 'national' | 'municipal' | 'registered';
  lat: number;
  lng: number;
  image: { src: string; alt: Multilingual; isIllustrative: boolean };
  name: Multilingual;
  address: Multilingual;
  summary: Multilingual;
  intro: Multilingual;
  visitInfo: Multilingual;
  suggestedMinutes: number;
  tags: string[];
}

/** Audio Guide：景點 ID、語言、文字稿及語音檔案 */
export interface AudioGuide {
  heritageId: string;
  lang: Lang;
  title: string;
  transcript: string;
  /** 正式語音檔 URL。null 代表尚未取得，展示版改以瀏覽器 TTS 模擬 */
  audioUrl: string | null;
  durationSec: number;
  translation: { source: 'agency'; status: ReviewStatus };
}

/** Thematic Tour：主題名稱、介紹及景點清單 */
export interface ThematicTour {
  id: string;
  theme: 'monuments' | 'old-street' | 'architecture' | 'memory';
  cover: string;
  name: Multilingual;
  intro: Multilingual;
  stops: string[];
  durationMin: number;
  distanceKm: number;
}

/** Itinerary：行程 ID、名稱、景點及參觀順序 */
export interface ItineraryStop {
  heritageId: string;
  order: number;
  lat: number;
  lng: number;
}
export interface Itinerary {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  formatVersion: number;
  stops: ItineraryStop[];
}

/** Location Notification：景點座標、觸發半徑及通知內容 */
export interface LocationNotification {
  heritageId: string;
  lat: number;
  lng: number;
  radiusM: number;
  title: Multilingual;
  body: Multilingual;
}

/** 第三層：即時介接資料（外部公告） */
/** 外部資料來源：國家文化資產網、文化部 */
export type DataSource = 'nchdb' | 'moc' | 'site';
export const SOURCE_URLS: Record<Exclude<DataSource, 'site'>, string> = {
  nchdb: 'https://nchdb.boch.gov.tw/',
  moc: 'https://www.moc.gov.tw/Default.aspx',
};

export interface LiveNotice {
  id: string;
  /** 對應的文化資產；全站最新消息則省略 */
  heritageId?: string;
  publishedAt: string;
  originalLang: Lang;
  text: string;
  source: DataSource;
}

export interface LatLng {
  lat: number;
  lng: number;
}
