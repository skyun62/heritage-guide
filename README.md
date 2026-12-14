# 文化資產導覽平台｜Web & App 改版展示版

依《Web & App 改版需求規格》與 Figma「文資導覽」設計稿開發的可操作展示版。
一套程式碼同時提供 **Web 網站（行前探索與行程規劃）** 與 **App 行動版（現地導覽）**，
未串接的外部服務皆以 Mock 實作，畫面上以「模擬」標示。

## 執行

```bash
npm install
npm run dev      # 開發伺服器
npm test         # 核心邏輯單元測試（行程交換格式、鄰近提醒）
npm run build    # 產出 dist/（靜態檔，可直接部署）
```

路由使用 hash：`#web-home`、`#web-map`、`#web-site-<id>`、`#web-tours`、`#web-tour-<id>`、`#web-trip`、
`#app-nearby`、`#app-explore`、`#app-site-<id>`、`#app-tour-<id>`、`#app-trip`、`#app-scan`、`#app-settings`。

## 架構

```
src/
  core/                    與畫面無關、Web 與 App 共用
    types.ts               資料模型：CulturalHeritage、Multilingual、AudioGuide、ThematicTour、Itinerary、LocationNotification、LiveNotice
    data/heritage.ts       Mock：16 處臺北文化資產（四語，含翻譯來源與審核狀態）
    data/tours.ts          Mock：主題遊程、語音文字稿、觸發半徑、即時公告
    i18n/strings.ts        介面文字（繁中／英／日／韓）
    itinerary.ts           行程操作、QR 交換格式（編碼／解析／驗證）、本機儲存
    proximity.ts           鄰近提醒（進入判斷、邊界緩衝、冷卻時間）
    geo.ts                 距離、路線插值
    services/index.ts      外部服務介接層（Translate、TTS、Geolocation、Notification）
  ui/                      設計系統與共用元件（Button、Chip、HeritageCard、MapView、QR、Modal、Toast…）
  web/WebApp.tsx           Web 頁面
  app/MobileApp.tsx        App 畫面
tests/core.test.ts         單元測試
```

## 模擬與正式介接

| 服務 | 展示版 | 正式上線替換點 |
| --- | --- | --- |
| 文化資產資料 | `core/data/*` 靜態 Mock | 改由文化資產主檔 API 取得，保留相同資料模型 |
| 國家文化資產網（nchdb.boch.gov.tw） | 文資介紹與即時公告為 Mock，畫面標示「模擬」並連結官網 | 向文化資產局申請開放資料／API，由後端排程同步，人工校稿後發布 |
| 文化部（moc.gov.tw） | 首頁最新消息為 Mock，連結官網 | 介接文化部開放資料或消息 API，經第三層即時翻譯顯示並保留原文 |
| Google Translate（第三層即時資料） | `MockTranslateService`，可模擬 API 失效 | `GoogleTranslateLive`（請經後端代理，勿在前端放金鑰） |
| Text-to-Speech／語音檔（第一層） | `audioUrl: null`，以瀏覽器 Web Speech 朗讀文字稿；無 TTS 時以計時器模擬進度 | 專業翻譯定稿 → TTS 產生四語音檔 → 填入 `audioUrl`，播放器自動改用 `<audio>` |
| Map API | `ui/MapView.tsx` 自繪示意底圖（河川、道路、歷史街區、舊城牆套疊） | 以 Google Maps／Leaflet／既有 GIS 圖台實作相同 props |
| Geolocation | 預設模擬定位與「沿遊程散步」；可切換裝置定位 | 原生 App 使用 Capacitor／React Native 背景定位與系統地理圍欄 |
| Local / Push Notification | 瀏覽器 Notification（若允許），否則 App 內通知橫幅 | 原生本機通知；iOS 地理圍欄上限 20 區，需動態替換最近景點 |

## QR Code 行程交換格式（v1）

QR Code 內放**分享網址** `<網站網址>#web-get-<base32(JSON)>`。手機相機掃描後開啟「在 App 開啟這份行程」頁：
已安裝 App 可直接匯入（正式版以 Universal Links／App Links 直接開 App），未安裝則顯示 App 下載（展示版為模擬），
也可匯入網站行程或回首頁。網站公開網址以環境變數 `VITE_PUBLIC_SITE_URL` 設定。
App 內掃描與「貼上行程代碼」同時接受分享網址、`HG1.` + base64url(JSON) 代碼與原始 JSON。JSON 為：

```json
{ "v": 1, "id": "it-xxxx", "n": "行程名稱", "c": "建立時間 ISO", "u": "更新時間 ISO",
  "s": [["景點ID", 順序, 緯度, 經度], ...] }
```

- 匯入時依順序排序、檢查景點 ID 是否存在；不存在者列出提示並略過，不影響其他景點。
- 座標以本機主檔為準，避免被竄改。
- 直接承載上限 40 處；超過時正式版改用「分享網址 + 識別碼」。
- 也接受未編碼的原始 JSON（方便除錯）。

## 規格限制對照

- 無會員登入、註冊與雲端同步：行程僅存在各自裝置的 localStorage（Web 與 App 各一份）。
- Web 不提供語音播放器，只提示可於 App 收聽。
- 所有未串接的服務在畫面上標示「模擬」，App 設定頁列出各服務介接狀態。

## 無障礙（WCAG 2.1 AA）

設計規則完整列於網站的「無障礙說明」頁（`#web-accessibility`），重點如下：

- **地圖**：每張地圖都有「以清單檢視」文字替代；地圖可聚焦，方向鍵移動、+／− 縮放、0 重設、Esc 取消選取、? 鍵盤說明；標記為可 Tab 的按鈕，點擊範圍 44px；拖曳與縮放都有按鈕替代；選取與縮放以 aria-live 朗讀；選取狀態同時改變顏色、大小與外框。
- **全站**：文字對比 ≥ 4.5:1、跳到主要內容、焦點外框、表單標籤、html lang 隨語言切換、未翻譯段落標示 lang、語音搭配文字稿、減少動態。
- 自動檢測：axe-core（wcag2a/2aa/21a/21aa/best-practice）14 個頁面 0 違規；正式送審仍需人工檢測。

## 圖片

景點照片為各文化資產的實景照片，取自 Wikimedia Commons，依創用 CC 授權使用。作者與授權條款列在 [CREDITS.md](CREDITS.md)，網站的景點詳細頁與「照片來源」頁也有標示。
