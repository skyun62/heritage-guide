// 無障礙說明頁：本平台採用的 WCAG 2.1 AA 設計規則，特別是地圖元件。
// 實際符合等級以正式檢測與審查結果為準。
import { ml } from '../core/data/heritage';
import type { Multilingual } from '../core/types';
import { FallbackNote, ML } from '../ui/components';
import { useI18n } from '../ui/i18n';

interface Rule {
  sc: string;
  title: Multilingual;
  how: Multilingual;
}
const r = (sc: string, zt: string, et: string, zh: string, en: string): Rule => ({ sc, title: ml(zt, et), how: ml(zh, en) });

const MAP_RULES: Rule[] = [
  r('1.1.1', '地圖的文字替代', 'Text alternative for the map',
    '每張地圖都提供「以清單檢視」，以文字列出全部標記（名稱、類別、順序、距離），螢幕閱讀器使用者不需看圖也能取得相同資訊；地圖容器另有摘要說明標記數量與操作方式。',
    'Every map offers a list view that lists all markers as text (name, category, order, distance), and the map container has a summary of marker count and how to operate it.'),
  r('2.1.1', '完整鍵盤操作', 'Full keyboard operation',
    '地圖可聚焦；方向鍵移動、+／− 縮放、0 回到初始範圍、Esc 取消選取、? 開啟鍵盤說明。每個標記都是按鈕，可用 Tab 逐一移動並按 Enter 選取，選取後的景點卡片可繼續以 Tab 操作。',
    'The map is focusable: arrow keys pan, +/− zoom, 0 resets, Esc clears selection and ? opens keyboard help. Each marker is a button reachable with Tab and selected with Enter.'),
  r('2.1.2', '不形成鍵盤陷阱', 'No keyboard trap',
    '地圖只在焦點位於地圖本身時攔截方向鍵；Tab 與 Shift+Tab 永遠可以離開地圖。滑鼠滾輪縮放不會鎖住頁面捲動以外的操作。',
    'Arrow keys are captured only while the map itself has focus; Tab and Shift+Tab always leave the map.'),
  r('2.5.1', '拖曳與手勢的單指替代', 'Single-pointer alternatives to gestures',
    '拖曳移動與雙指縮放都有對應的按鈕（放大、縮小、回到初始範圍），只用單次點擊即可完成所有地圖操作。',
    'Dragging and pinch zoom all have button equivalents (zoom in, zoom out, reset), so every map action works with single taps.'),
  r('1.4.1', '不只用顏色傳達資訊', 'Not colour alone',
    '選取中的標記同時改變顏色、尺寸與外圈並顯示名稱；遊程路線用虛線加上序號；觸發半徑用虛線圓圈。',
    'A selected marker changes colour, size and outline and shows its name; routes use dashed lines with numbers; trigger radii use dashed circles.'),
  r('1.4.11', '非文字對比', 'Non-text contrast',
    '標記為深綠底加白色外框，在淺色底圖與綠地、河川上的對比皆高於 3:1；地圖控制按鈕有清楚邊框與陰影。',
    'Markers are dark green with a white outline, above 3:1 against all base map colours; map controls have visible borders.'),
  r('4.1.3', '狀態訊息朗讀', 'Status messages',
    '選取標記、縮放比例變更、篩選結果數量與鄰近提醒，都透過 aria-live 區域朗讀，不會搶走焦點。',
    'Selecting a marker, zoom changes, result counts and nearby alerts are announced via aria-live regions without moving focus.'),
  r('2.5.5', '觸控目標尺寸', 'Target size',
    '標記與地圖按鈕的可點擊範圍至少 44×44 px，即使視覺圓點較小。',
    'Markers and map controls have hit areas of at least 44×44 px even when the visible dot is smaller.'),
];

const GENERAL_RULES: Rule[] = [
  r('1.4.3', '文字對比', 'Text contrast',
    '內文 #1b1c1a、次要文字 #59605f 於米白底 #fbf9f5 對比皆高於 4.5:1；白字配深綠 #172820 約 15:1。琥珀色 #d97706 只用於圖形與大字，搭配文字時改用 #8a4b00。',
    'Body text and secondary text exceed 4.5:1 on the cream background; white on forest green is about 15:1. Amber is used for graphics; amber text uses the darker #8a4b00.'),
  r('1.1.1', '圖片替代文字', 'Image alternatives',
    '景點照片皆有四語替代文字，並標示攝影者與授權；裝飾性圖片與圖示使用空 alt 或 aria-hidden。',
    'Site photos have alt text in four languages; decorative images and icons are hidden from assistive technology.'),
  r('1.3.1 / 2.4.6', '標題與資訊層級', 'Headings and structure',
    '每頁一個 h1，依序使用 h2、h3；使用 header、nav、main、footer 地標與麵包屑。',
    'One h1 per page with ordered h2/h3, plus header, nav, main and footer landmarks and breadcrumbs.'),
  r('2.4.1 / 2.4.7', '略過導覽與焦點辨識', 'Skip link and visible focus',
    '提供「跳到主要內容」連結；所有可操作元件有 2px 白框加 2px 琥珀色外框的焦點樣式。',
    'A skip link is provided and every control shows a white-and-amber focus ring.'),
  r('3.3.2', '表單標籤', 'Form labels',
    '搜尋、行程名稱、貼上代碼、語速等欄位都有對應 label；錯誤訊息以 role="alert" 朗讀。',
    'Every field has a label; errors are announced with role="alert".'),
  r('3.1.1 / 3.1.2', '語言標示', 'Language of page and parts',
    '切換語言時同步更新 html lang；尚未翻譯而顯示繁中的段落會標上 lang="zh-TW" 並加註提示。',
    'Switching language updates html lang; untranslated passages shown in Chinese carry lang="zh-TW" and a notice.'),
  r('1.2.1', '語音內容搭配文字稿', 'Transcripts for audio',
    'App 語音導覽同步顯示文字稿並標示已播放段落，可調整語速、暫停與繼續。',
    'App audio guides show a synchronised transcript with adjustable speed, pause and resume.'),
  r('2.3.3', '減少動態', 'Reduced motion',
    '使用者開啟「減少動態效果」時，關閉定位脈衝與所有轉場動畫。',
    'Pulses and transitions are turned off when the user prefers reduced motion.'),
  r('1.4.10 / 1.4.4', '重排與縮放', 'Reflow and resize',
    '版面在 320px 寬與 200% 文字放大下不需水平捲動；地圖在窄螢幕改為上下排列。',
    'Layouts reflow at 320px width and 200% text size without horizontal scrolling.'),
];

const KEYS: [string, Multilingual][] = [
  ['← ↑ → ↓', ml('移動地圖', 'Move the map')],
  ['+ / −', ml('放大／縮小', 'Zoom in / out')],
  ['0', ml('回到初始範圍', 'Reset view')],
  ['Tab / Enter', ml('移到標記並選取', 'Move to a marker and select it')],
  ['Esc', ml('取消選取', 'Clear selection')],
  ['?', ml('開關鍵盤說明', 'Toggle keyboard help')],
];

const INTRO = ml(
  '本平台依 WCAG 2.1 AA 進行設計與開發，以下列出已落實於介面與元件的規則。完成開發後將進行自動化與人工檢測，實際符合等級及認證結果以正式審查為準。',
  'This platform is designed and built against WCAG 2.1 AA. The rules below are implemented in the interface and components. Automated and manual testing will follow; the actual conformance level depends on the formal review.'
);

function RuleList({ rules }: { rules: Rule[] }) {
  return (
    <ul className="rules">
      {rules.map((x) => (
        <li key={x.sc + x.title['zh-TW'].text} className="rule">
          <span className="rule-sc">SC {x.sc}</span>
          <ML m={x.title} as="h3" />
          <ML m={x.how} as="p" />
        </li>
      ))}
    </ul>
  );
}

export function A11yPage() {
  const { t, lang } = useI18n();
  const h = (zh: string, en: string) => (lang === 'zh-TW' ? zh : en);
  return (
    <>
      <div className="band band-sage">
        <div className="wrap detail-head">
          <nav aria-label="Breadcrumb" className="crumbs">
            <a href="#web-home">{t('nav.home')}</a> <span aria-hidden="true">/</span> <span aria-current="page">{t('nav.a11y')}</span>
          </nav>
          <p className="pill-tag dark">WCAG 2.1 AA</p>
          <h1>{t('nav.a11y')}</h1>
          <FallbackNote m={INTRO} />
          <ML m={INTRO} as="p" className="lead" />
        </div>
      </div>
      <div className="wrap section a11y-grid">
        <section aria-labelledby="a11y-map">
          <h2 id="a11y-map">{h('地圖的無障礙設計', 'Accessible map design')}</h2>
          <RuleList rules={MAP_RULES} />
        </section>
        <aside aria-labelledby="a11y-keys" className="card pad a11y-keys">
          <h2 id="a11y-keys" className="h3">
            {t('map.keys')}
          </h2>
          <table className="keys">
            <tbody>
              {KEYS.map(([k, d]) => (
                <tr key={k}>
                  <th scope="row">
                    <kbd>{k}</kbd>
                  </th>
                  <td>
                    <ML m={d} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </aside>
        <section aria-labelledby="a11y-general" className="a11y-wide">
          <h2 id="a11y-general">{h('全站設計規則', 'Site-wide rules')}</h2>
          <RuleList rules={GENERAL_RULES} />
        </section>
      </div>
    </>
  );
}
