// Mock Data：文化主題遊程、語音導覽、鄰近提醒與即時公告（展示用）
import type { AudioGuide, LiveNotice, LocationNotification, ThematicTour } from '../types';
import { HERITAGE } from './heritage';
import { ml } from './heritage';

export const TOURS: ThematicTour[] = [
  {
    id: 'dadaocheng-tea-street', theme: 'old-street', cover: 'img/dihua-street-shophouses.jpg', durationMin: 180, distanceKm: 1.6,
    name: ml('大稻埕茶香與街屋巡禮', 'Dadaocheng: Tea Merchants and Shophouses', '大稲埕：茶の香りと町家めぐり', '다다오청: 차 향기와 상가 주택 산책'),
    intro: ml(
      '從淡水河畔的碼頭出發，沿著迪化街與貴德街，走過城隍廟、茶行與洋樓，認識大稻埕因茶葉貿易而興盛的百年故事。',
      'Start at the riverside wharf and follow Dihua and Guide streets past the temple, tea houses and merchant mansions to discover how the tea trade built Dadaocheng.',
      '淡水河沿いの埠頭から迪化街と貴徳街を歩き、城隍廟や茶行、洋館をめぐって、茶の交易で栄えた大稲埕の百年の物語に触れます。',
      '단수이강변 부두에서 출발해 디화제와 구이더제를 따라 성황묘, 차 상점, 양옥을 둘러보며 차 무역으로 번성한 다다오청의 백 년 이야기를 만납니다.'
    ),
    stops: ['dadaocheng-wharf', 'dadaocheng-xiahai-temple', 'dihua-street-shophouses', 'xin-fang-chun-tea', 'li-chunsheng-church', 'chen-tianlai-residence'],
  },
  {
    id: 'city-gate-modern', theme: 'monuments', cover: 'img/north-gate.jpg', durationMin: 210, distanceKm: 2.4,
    name: ml('府城城門與近代建築巡禮', 'City Gate and Modern Architecture', '府城の城門と近代建築めぐり', '부성 성문과 근대 건축 순례'),
    intro: ml(
      '以清代臺北府城北門為起點，串聯日治時期的鐵道部、博物館與市場建築，看見臺北從城牆都市走向近代都市的轉變。',
      'Begin at the Qing-era North Gate and link the Japanese-era railway office, museum and market hall to see Taipei change from walled city to modern capital.',
      '清代の北門を起点に、日本統治時代の鉄道部、博物館、市場建築をつなぎ、城壁都市から近代都市へと変わる台北の姿をたどります。',
      '청나라 북문에서 출발해 일제강점기의 철도부, 박물관, 시장 건물을 이어 성곽 도시에서 근대 도시로 변한 타이베이를 봅니다.'
    ),
    stops: ['north-gate', 'railway-department', 'national-taiwan-museum', 'ximen-red-house'],
  },
  {
    id: 'mengjia-memory', theme: 'memory', cover: 'img/bopiliao.jpg', durationMin: 150, distanceKm: 1.5,
    name: ml('艋舺寺廟與生活記憶', 'Bangka: Temples and Everyday Memory', '艋舺：寺廟と暮らしの記憶', '멍자: 사원과 생활의 기억'),
    intro: ml(
      '從龍山寺的香火出發，走進剝皮寮的老街巷弄，最後抵達西門紅樓，感受臺北最早發展的街區裡仍在延續的生活。',
      'From the incense of Lungshan Temple into the old lanes of Bopiliao and on to the Red House, feel the life that continues in Taipei\'s oldest district.',
      '龍山寺の参拝から剝皮寮の路地へ、そして西門紅楼へ。台北で最も古い街区に今も続く暮らしを感じます。',
      '룽산쓰의 향에서 출발해 보피랴오 골목을 지나 시먼 홍러우까지, 타이베이에서 가장 오래된 동네에 이어지는 삶을 느껴 봅니다.'
    ),
    stops: ['mengjia-longshan-temple', 'bopiliao', 'ximen-red-house'],
  },
  {
    id: 'chengnan-architecture', theme: 'architecture', cover: 'img/treasure-hill.jpg', durationMin: 200, distanceKm: 2.8,
    name: ml('城南日式宿舍與聚落之旅', 'Chengnan: Japanese Houses and Hillside Village', '城南：日本家屋と集落の旅', '청난: 일본식 가옥과 마을 여행'),
    intro: ml(
      '漫步城南巷弄，從紀州庵、殷海光故居到寶藏巖，比較日式木造宿舍與戰後自力營造聚落兩種截然不同的居住樣貌。',
      'Wander the lanes of Chengnan from Kishu An and Yin Hai-kuang\'s house to Treasure Hill, comparing Japanese timber houses with a self-built post-war village.',
      '城南の路地を歩き、紀州庵、殷海光旧居から宝蔵巌へ。日本式木造宿舎と戦後の自力建設集落という対照的な住まいを比べます。',
      '청난 골목을 걸으며 기슈안, 인하이광 고택, 바오창옌까지 일본식 목조 숙소와 전후 자력 건설 마을을 비교해 봅니다.'
    ),
    stops: ['kishu-an', 'yin-haiguang-house', 'treasure-hill'],
  },
];
export const TOUR_BY_ID = Object.fromEntries(TOURS.map((t) => [t.id, t]));

// ---- 第一層：正式語音導覽（展示版：文字稿為示範，語音檔尚未製作 → audioUrl: null） ----
type Scripts = Partial<Record<'zh-TW' | 'en' | 'ja' | 'ko', string>>;
const SCRIPTS: Record<string, Scripts> = {
  'dadaocheng-xiahai-temple': {
    'zh-TW': '歡迎來到大稻埕霞海城隍廟。這座廟建於清咸豐年間，是同安移民在大稻埕落腳後建立的信仰中心。抬頭看看正殿，空間雖然不大，卻供奉了六百多尊神像，密度之高相當少見。許多人專程來向月老祈求良緣，若您也想參拜，可以向廟方詢問參拜順序。',
    en: 'Welcome to the Xiahai City God Temple. It was built in the Qing dynasty by migrants from Tong\'an who settled in Dadaocheng. Look up at the main hall: although small, it holds hundreds of deity statues, a rare density. Many visitors come to pray to the Matchmaker god; ask the temple staff for the order of worship if you would like to join them.',
    ja: '霞海城隍廟へようこそ。この廟は清代、大稲埕に移り住んだ同安出身の人々によって建てられました。本殿を見上げてください。小さな空間に数百体の神像が祀られています。縁結びの月下老人に参拝する人も多く、参拝の順序は廟の方に尋ねることができます。',
    ko: '샤하이 성황묘에 오신 것을 환영합니다. 이 사원은 청나라 시대 다다오청에 정착한 퉁안 출신 이민자들이 세웠습니다. 본전을 올려다보세요. 작은 공간에 수백 개의 신상이 모셔져 있습니다. 인연의 신 월하노인에게 기도하러 오는 사람도 많으며, 참배 순서는 사원 직원에게 물어볼 수 있습니다.',
  },
  'dihua-street-shophouses': {
    'zh-TW': '您現在走在迪化街上。請留意兩側街屋的立面，從簡樸的閩南式，到有山牆與柱飾的洋樓式，再到裝飾華麗的巴洛克式，記錄了大稻埕從清末到日治時期的商業繁榮。許多街屋前店後宅，縱深很長，中間以天井採光通風。',
    en: 'You are now walking along Dihua Street. Notice the shophouse facades on both sides: simple Minnan style, Western style with gables and pilasters, and ornate Baroque. Together they record Dadaocheng\'s prosperity from the late Qing to the Japanese era. Many have a shop in front and a home behind, with a long plan lit by courtyards.',
    ja: '今歩いているのは迪化街です。両側の町家の外観に注目してください。素朴な閩南式、破風と柱飾りのある洋館式、華やかなバロック式が並び、清末から日本統治時代の大稲埕の繁栄を物語っています。',
  },
  'mengjia-longshan-temple': {
    'zh-TW': '這裡是艋舺龍山寺，清乾隆年間由泉州移民創建。請走到前殿，抬頭欣賞木構藻井，層層斗栱向中心收攏，不用一根鐵釘。龍柱與石雕則是不同時期匠師的作品，細看可以發現風格的差異。',
    en: 'This is Bangka Lungshan Temple, founded by Quanzhou migrants in the Qianlong era. Step into the front hall and look up at the timber caisson ceiling: layers of brackets converge to the centre without a single nail. The dragon columns and stone carvings come from craftsmen of different periods.',
    ja: 'ここは艋舺龍山寺です。清の乾隆年間に泉州からの移民が創建しました。前殿で天井の藻井を見上げてください。斗栱が中心へと重なり、釘を一本も使っていません。',
    ko: '이곳은 멍자 룽산쓰로, 청나라 건륭 연간에 취안저우 이민자들이 창건했습니다. 전전에서 천장의 목조 조정을 올려다보세요. 공포가 중심을 향해 겹겹이 모이며 못을 하나도 쓰지 않았습니다.',
  },
  'north-gate': {
    'zh-TW': '眼前的北門，正式名稱是承恩門，完成於清光緒年間。臺北府城的其他城門後來都經過改建，只有北門保留了原本的樣貌。請留意城樓的石材與碉堡式造型，這是兼具防禦與象徵意義的設計。',
    en: 'In front of you is the North Gate, formally Cheng\'en Gate, completed in the Guangxu reign. The other gates of Taipei were later rebuilt; only this one keeps its original form. Note the stonework and fortress-like tower, designed for both defence and symbolism.',
    ja: '目の前の北門は正式名称を承恩門といい、清の光緒年間に完成しました。台北府城の他の城門は改築され、北門だけが当初の姿を残しています。',
    ko: '눈앞의 북문은 정식 명칭이 청은문으로, 청나라 광서 연간에 완성되었습니다. 타이베이 부성의 다른 성문은 개축되었고 북문만 원형을 간직하고 있습니다.',
  },
  'xin-fang-chun-tea': {
    'zh-TW': '新芳春茶行落成於 1934 年。一樓是辦公與揀茶的空間，後方有焙茶間，樓上則是家族起居的地方。想像一下，當年茶葉在這裡經過揀選、烘焙、裝箱，再從大稻埕碼頭運往世界各地。',
    en: 'Sin Hong Choon Tea House was completed in 1934. The ground floor held offices and tea sorting, with a roasting room behind and the family\'s living quarters upstairs. Imagine tea being sorted, roasted and packed here, then shipped from the wharf to the world.',
  },
};

const DURATION: Record<string, number> = { 'zh-TW': 55, en: 60, ja: 50, ko: 55 };

export const AUDIO_GUIDES: AudioGuide[] = Object.entries(SCRIPTS).flatMap(([heritageId, s]) =>
  (Object.keys(s) as (keyof Scripts)[]).map((lang) => ({
    heritageId,
    lang,
    title: HERITAGE.find((h) => h.id === heritageId)!.name[lang]?.text ?? HERITAGE.find((h) => h.id === heritageId)!.name['zh-TW'].text,
    transcript: s[lang]!,
    audioUrl: null,
    durationSec: DURATION[lang],
    translation: { source: 'agency' as const, status: 'approved' as const },
  }))
);

// ---- 鄰近景點提醒設定：每個文化資產的觸發半徑 ----
export const LOCATION_NOTIFICATIONS: LocationNotification[] = HERITAGE.map((h) => ({
  heritageId: h.id,
  lat: h.lat,
  lng: h.lng,
  radiusM: h.category === 'landscape' || h.category === 'settlement' ? 120 : 70,
  title: h.name,
  body: h.summary,
}));

// ---- 第三層：即時介接資料（模擬外部系統公告，原文為繁中） ----
export const LIVE_NOTICES: LiveNotice[] = [
  { id: 'n1', heritageId: 'dadaocheng-xiahai-temple', publishedAt: '2026-12-13T09:00:00+08:00', originalLang: 'zh-TW', source: 'site', text: '本週六上午將舉行祭典，正殿參拜動線調整，請依現場人員指示。' },
  { id: 'n2', heritageId: 'railway-department', publishedAt: '2026-12-12T10:00:00+08:00', originalLang: 'zh-TW', source: 'nchdb', text: '每週一休館，國定假日照常開放。' },
  { id: 'n3', heritageId: 'dihua-street-shophouses', publishedAt: '2026-12-10T08:00:00+08:00', originalLang: 'zh-TW', source: 'moc', text: '年貨大街期間迪化街實施交通管制，建議搭乘捷運前往。' },
  { id: 'n4', heritageId: 'mengjia-longshan-temple', publishedAt: '2026-12-11T07:30:00+08:00', originalLang: 'zh-TW', source: 'site', text: '每日早晚誦經時段請降低音量，禁止使用閃光燈拍照。' },
  { id: 'n5', heritageId: 'north-gate', publishedAt: '2026-12-09T12:00:00+08:00', originalLang: 'zh-TW', source: 'nchdb', text: '北門廣場週末將舉辦市集，周邊人潮較多。' },
  { id: 'n6', heritageId: 'treasure-hill', publishedAt: '2026-12-08T15:00:00+08:00', originalLang: 'zh-TW', source: 'site', text: '聚落內仍有居民生活，請勿進入私人住宅區域。' },
];

// ---- 全站最新消息（模擬介接：文化部、國家文化資產網） ----
export const NEWS: LiveNotice[] = [
  { id: 'news1', publishedAt: '2026-12-12T10:00:00+08:00', originalLang: 'zh-TW', source: 'moc', text: '文化資產走讀季開跑，各地古蹟與歷史建築將於週末推出定時導覽。' },
  { id: 'news2', publishedAt: '2026-12-10T09:00:00+08:00', originalLang: 'zh-TW', source: 'nchdb', text: '國家文化資產網更新歷史建築登錄資料，可依縣市與類別查詢。' },
  { id: 'news3', publishedAt: '2026-12-08T14:00:00+08:00', originalLang: 'zh-TW', source: 'moc', text: '冬季文化活動資訊上線，部分場次需事先報名，名額有限。' },
  { id: 'news4', publishedAt: '2026-12-05T11:00:00+08:00', originalLang: 'zh-TW', source: 'nchdb', text: '古蹟修復期間部分空間暫停開放，參觀前請先確認最新公告。' },
];
