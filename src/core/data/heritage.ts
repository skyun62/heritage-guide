// Mock Data：文化資產（展示用）。
// 名稱、座標與介紹為展示資料，正式上線時改由文化資產主檔 API 提供，並由人工核對。
import type { CulturalHeritage, LocalizedText, Multilingual } from '../types';

const orig = (text: string): LocalizedText => ({ text, source: 'original', status: 'approved' });
const ai = (text: string, status: LocalizedText['status'] = 'approved'): LocalizedText => ({ text, source: 'ai', status });

/** 第二層固定文字：繁中原文 + AI 初譯（人工校稿狀態） */
export function ml(zh: string, en?: string, ja?: string, ko?: string, koStatus: LocalizedText['status'] = 'approved'): Multilingual {
  const m: Multilingual = { 'zh-TW': orig(zh) };
  if (en) m.en = ai(en);
  if (ja) m.ja = ai(ja);
  if (ko) m.ko = ai(ko, koStatus);
  return m;
}

const OUTDOOR = ml(
  '戶外空間，全天開放。夜間請留意周邊住宅安寧。',
  'Outdoor space, open all day. Please keep noise down at night.',
  '屋外スペースのため終日見学可能。夜間は周辺住宅へのご配慮をお願いします。',
  '야외 공간으로 하루 종일 개방됩니다. 야간에는 주변 주민을 배려해 주세요.'
);
const ASK = ml(
  '開放時間依管理單位公告，出發前請先確認。部分空間僅外觀參觀。',
  'Opening hours follow the managing agency. Please check before visiting; some areas are exterior-only.',
  '開館時間は管理機関の告知に準じます。事前にご確認ください。一部は外観のみ見学可能です。',
  '개방 시간은 관리 기관 공지를 따릅니다. 방문 전 확인해 주세요. 일부 공간은 외관만 관람 가능합니다.'
);
const TEMPLE = ml(
  '每日開放，參拜時請保持安靜並遵守廟方規範。',
  'Open daily. Please be quiet and follow temple etiquette.',
  '毎日参拝可能。境内では静かにし、寺院の決まりに従ってください。',
  '매일 개방됩니다. 참배 시 정숙하고 사원 규정을 지켜 주세요.'
);

// 照片：Wikimedia Commons 創用 CC 授權實景照片，作者與授權見 photoCredits.ts
const img = (src: string, zh: string, en: string, ja: string, ko: string) => ({
  src: `img/${src}.jpg`,
  alt: ml(zh, en, ja, ko),
  isIllustrative: false,
});

export const HERITAGE: CulturalHeritage[] = [
  {
    id: 'dadaocheng-xiahai-temple', category: 'monument', grade: 'municipal', lat: 25.0558, lng: 121.5101, suggestedMinutes: 30,
    tags: ['大稻埕', '廟宇', '信仰'],
    image: img('dadaocheng-xiahai-temple', '霞海城隍廟夜間點燈的廟埕與立面', 'The lit-up facade of Xiahai City God Temple at night', '夜にライトアップされた霞海城隍廟の正面', '밤에 불을 밝힌 샤하이 성황묘 정면'),
    name: ml('大稻埕霞海城隍廟', 'Taipei Xiahai City God Temple', '台北霞海城隍廟', '타이베이 샤하이 성황묘'),
    address: ml('臺北市大同區迪化街一段61號', 'No. 61, Sec. 1, Dihua St., Datong Dist., Taipei', '台北市大同区迪化街一段61号', '타이베이시 다퉁구 디화제 1단 61호'),
    summary: ml('清代建立的大稻埕信仰中心，以月老祈緣聞名。', 'A Qing-era spiritual centre of Dadaocheng, famous for prayers to the Matchmaker god.', '清代に建立された大稲埕の信仰の中心。縁結びの月下老人で知られる。', '청나라 시대에 세워진 다다오청의 신앙 중심지로, 인연의 신 월하노인으로 유명합니다.'),
    intro: ml(
      '建於清咸豐年間，是同安移民遷居大稻埕後建立的信仰中心。廟體規模小巧，香火卻極為鼎盛，每年農曆五月的城隍遶境是大稻埕重要的民俗活動。',
      'Built in the Xianfeng reign of the Qing dynasty by migrants from Tong\'an who settled in Dadaocheng. The temple is small but very busy, and the City God procession each fifth lunar month is a major local festival.',
      '清の咸豊年間、大稲埕に移り住んだ同安出身の移民によって建てられました。小さな廟ながら参拝者が絶えず、毎年旧暦5月の城隍巡行は大稲埕の重要な民俗行事です。',
      '청나라 함풍 연간에 다다오청으로 이주한 퉁안 출신 이민자들이 세운 신앙의 중심지입니다. 규모는 작지만 참배객이 끊이지 않으며, 매년 음력 5월의 성황 순행은 중요한 민속 행사입니다.'
    ),
    visitInfo: TEMPLE,
  },
  {
    id: 'dihua-street-shophouses', category: 'historic-building', grade: 'registered', lat: 25.0569, lng: 121.5098, suggestedMinutes: 60,
    tags: ['大稻埕', '老街', '街屋'],
    image: img('dihua-street-shophouses', '迪化街兩側的巴洛克式立面街屋', 'Baroque-style shophouse facades along Dihua Street', '迪化街に並ぶバロック様式の町家', '디화제를 따라 늘어선 바로크풍 상가 주택'),
    name: ml('迪化街歷史街屋群', 'Dihua Street Historic Shophouses', '迪化街の歴史的町家群', '디화제 역사 상가 주택군'),
    address: ml('臺北市大同區迪化街一段', 'Sec. 1, Dihua St., Datong Dist., Taipei', '台北市大同区迪化街一段', '타이베이시 다퉁구 디화제 1단'),
    summary: ml('閩南式、洋樓與巴洛克立面並陳的百年商街。', 'A century-old trading street lined with Minnan, Western-style and Baroque facades.', '閩南式、洋館、バロック様式のファサードが並ぶ百年の商店街。', '민난식, 양옥, 바로크 양식 파사드가 늘어선 백 년 상점가입니다.'),
    intro: ml(
      '迪化街是大稻埕最具代表性的商業街，保存清末到日治時期不同風格的街屋立面。至今仍是南北貨、中藥材與布料的集散地，年節前的年貨大街尤其熱鬧。',
      'Dihua Street is Dadaocheng\'s signature market street, preserving shophouse facades from the late Qing to the Japanese era. It is still a hub for dried goods, herbal medicine and fabric, and is busiest before Lunar New Year.',
      '迪化街は大稲埕を代表する商店街で、清末から日本統治時代までの多様な町家の外観が残ります。今も乾物や漢方、布地の集散地で、旧正月前は特ににぎわいます。',
      '디화제는 다다오청을 대표하는 상점가로, 청말부터 일제강점기까지 다양한 양식의 상가 주택 외관이 남아 있습니다. 지금도 건어물, 한약재, 원단의 집산지이며 설 전에 특히 붐빕니다.'
    ),
    visitInfo: OUTDOOR,
  },
  {
    id: 'xin-fang-chun-tea', category: 'monument', grade: 'municipal', lat: 25.0584, lng: 121.5104, suggestedMinutes: 40,
    tags: ['大稻埕', '茶', '產業'],
    image: img('xin-fang-chun-tea', '新芳春茶行的三層樓洋式立面', 'The three-storey Western-style facade of Xin Fang Chun Tea House', '新芳春茶行の3階建て洋風の外観', '신팡춘 차행의 3층 서양식 외관'),
    name: ml('新芳春茶行', 'Sin Hong Choon Tea House', '新芳春茶行', '신팡춘 차행'),
    address: ml('臺北市大同區民生西路309號', 'No. 309, Minsheng W. Rd., Datong Dist., Taipei', '台北市大同区民生西路309号', '타이베이시 다퉁구 민성시루 309호'),
    summary: ml('兼具住宅、製茶與倉儲機能的茶行建築。', 'A tea merchant\'s building combining home, tea processing and warehouse.', '住居・製茶・倉庫の機能を兼ねた茶商の建物。', '주거, 제다, 창고 기능을 겸한 차 상점 건물입니다.'),
    intro: ml(
      '1934 年落成，是大稻埕茶葉外銷全盛時期的見證。建築內保留焙茶間與揀茶空間，可以理解茶葉從加工、包裝到出口的完整流程。',
      'Completed in 1934, it bears witness to the golden age of tea exports from Dadaocheng. Roasting and sorting rooms survive inside, showing the full process from processing and packing to export.',
      '1934年竣工。大稲埕の茶葉輸出が最盛期だった時代を伝える建物です。焙煎室や選別の空間が残り、加工から包装、輸出までの流れを知ることができます。',
      '1934년에 완공되어 다다오청 차 수출 전성기를 보여 줍니다. 내부에 배전실과 선별 공간이 남아 있어 가공부터 포장, 수출까지의 과정을 이해할 수 있습니다.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'li-chunsheng-church', category: 'monument', grade: 'municipal', lat: 25.0577, lng: 121.5116, suggestedMinutes: 20,
    tags: ['大稻埕', '教堂', '紅磚'],
    image: img('li-chunsheng-church', '李春生紀念教堂的紅磚立面與尖塔', 'The red-brick facade and spire of Li Chunsheng Memorial Church', '李春生記念教会の赤レンガの外観と尖塔', '리춘성 기념교회의 붉은 벽돌 외관과 첨탑'),
    name: ml('李春生紀念教堂', 'Li Chun-Sheng Memorial Church', '李春生記念教会', '리춘성 기념교회'),
    address: ml('臺北市大同區貴德街44號', 'No. 44, Guide St., Datong Dist., Taipei', '台北市大同区貴徳街44号', '타이베이시 다퉁구 구이더제 44호'),
    summary: ml('貴德街上的紅磚哥德式禮拜堂。', 'A red-brick Gothic chapel on Guide Street.', '貴徳街に建つ赤レンガのゴシック様式礼拝堂。', '구이더제에 있는 붉은 벽돌 고딕 양식 예배당입니다.'),
    intro: ml(
      '為紀念大稻埕茶商李春生而建的長老教會禮拜堂，尖塔與紅磚立面是貴德街的地標。教堂至今仍有聚會，參觀時請尊重禮拜活動。',
      'A Presbyterian chapel built in memory of Dadaocheng tea merchant Li Chun-sheng. Its spire and red-brick front are landmarks of Guide Street. Services are still held, so please be respectful.',
      '大稲埕の茶商・李春生を記念して建てられた長老教会の礼拝堂で、尖塔と赤レンガの外観が貴徳街の目印です。現在も礼拝が行われているため、見学時はご配慮ください。',
      '다다오청의 차 상인 리춘성을 기념해 지은 장로교 예배당으로, 첨탑과 붉은 벽돌 외관이 구이더제의 랜드마크입니다. 지금도 예배가 열리니 관람 시 배려해 주세요.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'chen-tianlai-residence', category: 'monument', grade: 'municipal', lat: 25.0589, lng: 121.5114, suggestedMinutes: 30,
    tags: ['大稻埕', '洋樓', '茶商'],
    image: img('chen-tianlai-residence', '陳天來故居華麗的洋樓立面', 'The ornate Western-style facade of the Chen Tianlai Residence', '陳天来旧居の装飾豊かな洋館の外観', '천톈라이 고택의 화려한 서양식 외관'),
    name: ml('陳天來故居', 'Chen Tian-Lai Residence', '陳天来旧居', '천톈라이 고택'),
    address: ml('臺北市大同區貴德街73號', 'No. 73, Guide St., Datong Dist., Taipei', '台北市大同区貴徳街73号', '타이베이시 다퉁구 구이더제 73호'),
    summary: ml('茶商陳天來的洋樓宅邸，立面裝飾華麗。', 'The ornate Western-style mansion of tea merchant Chen Tian-lai.', '茶商・陳天来の華麗な洋館。', '차 상인 천톈라이의 화려한 양옥 저택입니다.'),
    intro: ml(
      '貴德街在日治時期被稱為「洋樓茶商」聚集地，陳天來故居是其中最具代表性的一棟。立面融合巴洛克裝飾與在地匠師工藝，反映當時茶商的財力與品味。',
      'In the Japanese era Guide Street was known for tea merchants\' Western-style houses, and this is the finest of them. Its facade blends Baroque ornament with local craftsmanship, reflecting the wealth and taste of the time.',
      '貴徳街は日本統治時代、茶商の洋館が集まる通りとして知られ、陳天来旧居はその代表です。バロック装飾と地元職人の技が融合した外観に、当時の茶商の財力と美意識が表れています。',
      '구이더제는 일제강점기에 차 상인들의 양옥이 모인 거리로 알려졌고, 천톈라이 고택은 그 대표 건물입니다. 바로크 장식과 현지 장인의 솜씨가 어우러진 외관에 당시 차 상인의 재력과 안목이 드러납니다.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'dadaocheng-wharf', category: 'landscape', grade: 'registered', lat: 25.0563, lng: 121.5083, suggestedMinutes: 40,
    tags: ['大稻埕', '河岸', '夕陽'],
    image: img('dadaocheng-wharf', '大稻埕碼頭的水門與河濱', 'The floodgate and riverside at Dadaocheng Wharf', '大稲埕埠頭の水門と河岸', '다다오청 부두의 수문과 강변'),
    name: ml('大稻埕碼頭', 'Dadaocheng Wharf', '大稲埕埠頭', '다다오청 부두'),
    address: ml('臺北市大同區民生西路底（淡水河畔）', 'End of Minsheng W. Rd., by the Tamsui River, Taipei', '台北市大同区民生西路の突き当たり（淡水河沿い）', '타이베이시 다퉁구 민성시루 끝 (단수이강변)'),
    summary: ml('昔日帆船雲集的河港，今日以河岸夕陽聞名。', 'Once a busy river port, now known for riverside sunsets.', 'かつて帆船が集まった河港。今は川辺の夕日で知られる。', '한때 범선이 모이던 강항으로, 지금은 강변 노을로 유명합니다.'),
    intro: ml(
      '淡水河畔的大稻埕碼頭，曾是茶葉與樟腦貿易的重要河港，帶動整個大稻埕的繁榮。今日河岸設有自行車道與市集，傍晚可欣賞淡水河夕陽。',
      'This Tamsui River wharf was once a key port for the tea and camphor trade that made Dadaocheng prosper. Today the riverside has cycle paths and markets, and is a fine place to watch the sunset.',
      '淡水河沿いの大稲埕埠頭は、かつて茶葉と樟脳の交易を支えた重要な河港でした。現在は自転車道や市場があり、夕方には淡水河の夕日を楽しめます。',
      '단수이강변의 다다오청 부두는 차와 장뇌 무역을 이끈 중요한 강항이었습니다. 지금은 자전거 도로와 시장이 있고, 저녁에는 강 위의 노을을 감상할 수 있습니다.'
    ),
    visitInfo: OUTDOOR,
  },
  {
    id: 'north-gate', category: 'monument', grade: 'national', lat: 25.0478, lng: 121.5114, suggestedMinutes: 15,
    tags: ['城門', '清代', '府城'],
    image: img('north-gate', '北門城樓與周邊街景', 'The North Gate tower and surrounding streets', '北門の城楼と周辺の街並み', '북문 성루와 주변 거리'),
    name: ml('臺北府城北門（承恩門）', 'North Gate of Taipei (Cheng\'en Gate)', '台北府城北門（承恩門）', '타이베이 부성 북문 (청은문)'),
    address: ml('臺北市中正區忠孝西路一段與博愛路口', 'Zhongxiao W. Rd. & Bo\'ai Rd., Zhongzheng Dist., Taipei', '台北市中正区忠孝西路一段と博愛路の交差点', '타이베이시 중정구 중샤오시루 1단과 보아이루 교차로'),
    summary: ml('臺北府城唯一保存原貌的城門。', 'The only gate of the Taipei city wall that keeps its original form.', '台北府城で唯一、創建時の姿を残す城門。', '타이베이 부성에서 유일하게 원형을 간직한 성문입니다.'),
    intro: ml(
      '清光緒年間完工的臺北府城城門，正式名稱為「承恩門」。府城其他城門多已改建，北門是唯一保存原貌的一座，周邊廣場整理後成為認識臺北城發展的起點。',
      'Completed in the Guangxu reign of the Qing dynasty, its formal name is Cheng\'en Gate. The other city gates were rebuilt, so this is the only one in original form; the restored plaza is a good starting point for exploring Taipei\'s history.',
      '清の光緒年間に完成した台北府城の城門で、正式名称は「承恩門」です。他の城門は改築され、北門だけが当初の姿を残しています。整備された周辺広場は台北の歴史を知る出発点です。',
      '청나라 광서 연간에 완공된 타이베이 부성의 성문으로 정식 명칭은 청은문입니다. 다른 성문은 개축되어 북문만이 원형을 간직하고 있으며, 정비된 광장은 타이베이 역사 탐방의 출발점입니다.'
    ),
    visitInfo: OUTDOOR,
  },
  {
    id: 'railway-department', category: 'monument', grade: 'national', lat: 25.0491, lng: 121.5127, suggestedMinutes: 90,
    tags: ['日治', '鐵道', '博物館'],
    image: img('railway-department', '鐵道部紅磚建築與前方道路', 'The red-brick Railway Department building and the street in front', '鉄道部の赤レンガ建築と前の通り', '철도부 붉은 벽돌 건물과 앞 도로'),
    name: ml('臺灣總督府交通局鐵道部', 'Railway Department of the Taiwan Governor-General', '台湾総督府交通局鉄道部', '대만총독부 교통국 철도부'),
    address: ml('臺北市大同區延平北路一段2號', 'No. 2, Sec. 1, Yanping N. Rd., Datong Dist., Taipei', '台北市大同区延平北路一段2号', '타이베이시 다퉁구 옌핑베이루 1단 2호'),
    summary: ml('日治時期鐵道管理中樞，今為鐵道博物館園區。', 'Former railway headquarters, now a railway museum park.', '日本統治時代の鉄道管理の中枢。現在は鉄道博物館。', '일제강점기 철도 관리의 중심지로, 지금은 철도 박물관입니다.'),
    intro: ml(
      '日治時期統籌全臺鐵道營運的辦公廳舍，紅磚與木構混合的建築群保存完整。修復後作為鐵道主題博物館，展示臺灣鐵道發展與建築修復過程。',
      'The office that ran Taiwan\'s railways during the Japanese era, a well-preserved complex of red brick and timber. Restored as a railway museum, it presents railway history and the restoration itself.',
      '日本統治時代に台湾全土の鉄道運営を統括した庁舎で、赤レンガと木造の建物群がよく残っています。修復後は鉄道博物館として、鉄道の歴史と修復の過程を紹介しています。',
      '일제강점기에 대만 전역의 철도 운영을 총괄한 청사로, 붉은 벽돌과 목조가 섞인 건물군이 잘 보존되어 있습니다. 복원 후 철도 박물관으로 철도 역사와 복원 과정을 소개합니다.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'mengjia-longshan-temple', category: 'monument', grade: 'national', lat: 25.0372, lng: 121.4999, suggestedMinutes: 45,
    tags: ['艋舺', '廟宇', '工藝'],
    image: img('mengjia-longshan-temple', '龍山寺廟埕與燕尾屋脊', 'The forecourt and swallowtail roof ridges of Longshan Temple', '龍山寺の境内と燕尾形の屋根', '룽산사 앞마당과 제비꼬리 용마루'),
    name: ml('艋舺龍山寺', 'Bangka Lungshan Temple', '艋舺龍山寺', '멍자 룽산쓰'),
    address: ml('臺北市萬華區廣州街211號', 'No. 211, Guangzhou St., Wanhua Dist., Taipei', '台北市万華区広州街211号', '타이베이시 완화구 광저우제 211호'),
    summary: ml('清乾隆年間創建，石雕木雕工藝精湛的信仰中心。', 'Founded in the Qianlong era, famous for stone and wood carving.', '清の乾隆年間創建。石彫・木彫の技が光る信仰の中心。', '청나라 건륭 연간에 창건되었으며 석조와 목조 공예가 뛰어난 신앙 중심지입니다.'),
    intro: ml(
      '清乾隆年間由泉州移民創建，是艋舺地區的信仰與社會中心。歷經多次重修，殿宇的石雕、木雕與藻井展現不同時期匠師的工藝。',
      'Founded by Quanzhou migrants in the Qianlong era, it has long been the spiritual and social heart of Bangka. Rebuilt several times, its stone carving, woodwork and caisson ceilings show the skill of craftsmen across eras.',
      '清の乾隆年間に泉州からの移民が創建し、艋舺の信仰と社会の中心となってきました。何度も改修され、石彫や木彫、藻井に各時代の職人の技が見られます。',
      '청나라 건륭 연간에 취안저우 이민자들이 창건한 멍자 지역의 신앙과 사회 중심지입니다. 여러 차례 중수되어 석조, 목조, 조정에서 시대별 장인의 솜씨를 볼 수 있습니다.'
    ),
    visitInfo: TEMPLE,
  },
  {
    id: 'bopiliao', category: 'historic-building', grade: 'registered', lat: 25.0369, lng: 121.5019, suggestedMinutes: 40,
    tags: ['艋舺', '老街', '常民生活'],
    image: img('bopiliao', '剝皮寮紅磚拱廊街屋', 'Red-brick arcade shophouses at Bopiliao', '剝皮寮の赤レンガのアーケード町家', '보피랴오의 붉은 벽돌 아케이드 상가'),
    name: ml('剝皮寮歷史街區', 'Bopiliao Historic Block', '剝皮寮歴史街区', '보피랴오 역사 거리'),
    address: ml('臺北市萬華區康定路173巷', 'Lane 173, Kangding Rd., Wanhua Dist., Taipei', '台北市万華区康定路173巷', '타이베이시 완화구 캉딩루 173항'),
    summary: ml('保存清代至日治時期街屋紋理的歷史街區。', 'A historic block preserving streetscapes from the Qing to the Japanese era.', '清代から日本統治時代の町並みを残す歴史街区。', '청나라부터 일제강점기까지의 거리 풍경을 간직한 역사 거리입니다.'),
    intro: ml(
      '剝皮寮保存了清代至日治時期的街屋與巷弄紋理，修復後作為展覽與鄉土教育空間，呈現艋舺常民生活的記憶。',
      'Bopiliao preserves shophouses and lanes from the Qing to the Japanese era. After restoration it hosts exhibitions and local-history education, keeping the memory of everyday life in Bangka.',
      '剝皮寮には清代から日本統治時代の町家と路地が残ります。修復後は展示と郷土教育の場となり、艋舺の庶民の暮らしの記憶を伝えています。',
      '보피랴오는 청나라부터 일제강점기까지의 상가와 골목을 간직하고 있습니다. 복원 후 전시와 향토 교육 공간으로 쓰이며 멍자 서민 생활의 기억을 전합니다.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'ximen-red-house', category: 'monument', grade: 'municipal', lat: 25.0421, lng: 121.5068, suggestedMinutes: 40,
    tags: ['西門町', '市場', '文創'],
    image: img('ximen-red-house', '西門紅樓八角樓紅磚立面', 'The octagonal red-brick facade of the Red House', '西門紅楼の八角形の赤レンガ外観', '시먼홍러우의 팔각형 붉은 벽돌 외관'),
    name: ml('西門紅樓', 'The Red House, Ximen', '西門紅楼', '시먼 홍러우'),
    address: ml('臺北市萬華區成都路10號', 'No. 10, Chengdu Rd., Wanhua Dist., Taipei', '台北市万華区成都路10号', '타이베이시 완화구 청두루 10호'),
    summary: ml('八角樓與十字樓組成的百年市場建築。', 'A century-old market hall with an octagonal and a cross-shaped wing.', '八角楼と十字楼からなる百年の市場建築。', '팔각루와 십자루로 이루어진 백 년 된 시장 건물입니다.'),
    intro: ml(
      '1908 年落成的公營市場建築，入口的八角樓與後方的十字樓是其特色。經過多次轉型，現為文創商店與展演空間，是西門町的重要地標。',
      'Opened in 1908 as a public market, it is known for its octagonal entrance hall and cross-shaped building behind. After several reinventions it now houses creative shops and a performance space, a key Ximending landmark.',
      '1908年に公営市場として開業し、入口の八角楼と奥の十字楼が特徴です。幾度かの転換を経て、現在はクリエイティブショップと公演スペースとなり、西門町のランドマークです。',
      '1908년 공영 시장으로 문을 열었으며, 입구의 팔각루와 뒤편의 십자루가 특징입니다. 여러 변화를 거쳐 현재는 창작 상점과 공연 공간으로 쓰이는 시먼딩의 랜드마크입니다.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'national-taiwan-museum', category: 'monument', grade: 'national', lat: 25.0428, lng: 121.5150, suggestedMinutes: 90,
    tags: ['日治', '博物館', '圓頂'],
    image: img('national-taiwan-museum', '國立臺灣博物館的希臘式立柱與圓頂', 'The Greek columns and dome of the National Taiwan Museum', '国立台湾博物館のギリシャ風列柱とドーム', '국립 타이완 박물관의 그리스식 기둥과 돔'),
    name: ml('國立臺灣博物館', 'National Taiwan Museum', '国立台湾博物館', '국립대만박물관'),
    address: ml('臺北市中正區襄陽路2號', 'No. 2, Xiangyang Rd., Zhongzheng Dist., Taipei', '台北市中正区襄陽路2号', '타이베이시 중정구 샹양루 2호'),
    summary: ml('希臘復興式圓頂建築，臺灣歷史悠久的博物館館舍。', 'A Greek Revival domed building, one of Taiwan\'s oldest museum halls.', 'ギリシャ復興様式のドーム建築で、台湾で歴史ある博物館。', '그리스 부흥 양식의 돔 건물로 대만에서 역사가 깊은 박물관입니다.'),
    intro: ml(
      '1915 年落成的博物館館舍，正面的多立克柱廊與中央圓頂是其標誌。館藏涵蓋臺灣自然史與人文史，建築本身即是重要的展品。',
      'Completed in 1915, the museum is known for its Doric portico and central dome. Its collections cover Taiwan\'s natural and human history, and the building itself is a major exhibit.',
      '1915年竣工の博物館で、正面のドーリア式列柱と中央のドームが目印です。台湾の自然史と人文史を収蔵し、建物そのものも重要な展示品です。',
      '1915년에 완공된 박물관으로 정면의 도리아식 열주와 중앙 돔이 상징입니다. 대만의 자연사와 인문사를 소장하며 건물 자체도 중요한 전시물입니다.'
    ),
    visitInfo: ASK,
  },
  {
    id: 'treasure-hill', category: 'settlement', grade: 'registered', lat: 25.0105, lng: 121.5322, suggestedMinutes: 60,
    tags: ['城南', '聚落', '藝術'],
    image: img('treasure-hill', '寶藏巖依山而建的聚落', 'The hillside settlement of Treasure Hill', '斜面に広がる宝蔵巌の集落', '언덕을 따라 지어진 바오짱옌 마을'),
    name: ml('寶藏巖歷史聚落', 'Treasure Hill Historic Settlement', '宝蔵巌歴史集落'),
    address: ml('臺北市中正區汀州路三段230巷', 'Lane 230, Sec. 3, Tingzhou Rd., Zhongzheng Dist., Taipei', '台北市中正区汀州路三段230巷'),
    summary: ml('沿山坡層疊而建的聚落，結合藝術進駐。', 'A hillside settlement of stacked homes, now shared with artists.', '斜面に積み重なるように建つ集落。アーティストが共に暮らす。'),
    intro: ml(
      '寶藏巖沿著山坡層疊而建，保存戰後自力營造的居住紋理。聚落保存後結合藝術進駐與青年會所，成為居民與創作者共生的場域。',
      'Treasure Hill climbs the hillside in layers, preserving homes built by residents themselves after the war. It now combines artist residencies and a youth hostel, a place where residents and creators live side by side.',
      '宝蔵巌は斜面に沿って幾重にも建てられ、戦後に住民が自ら建てた住まいの姿を残しています。現在はアーティスト・イン・レジデンスやユースホステルと共存する場です。'
      // 韓文翻譯尚未完成：展示「未完成翻譯時顯示預設語言」
    ),
    visitInfo: ASK,
  },
  {
    id: 'kishu-an', category: 'monument', grade: 'municipal', lat: 25.0205, lng: 121.5226, suggestedMinutes: 40,
    tags: ['城南', '日式建築', '文學'],
    image: img('kishu-an', '紀州庵木造日式建築與草坪', 'The timber Japanese-style building and lawn of Kishu An', '紀州庵の木造和風建築と芝生', '기슈안의 목조 일본식 건물과 잔디밭'),
    name: ml('紀州庵', 'Kishu An', '紀州庵', '기슈안'),
    address: ml('臺北市中正區同安街107號', 'No. 107, Tong\'an St., Zhongzheng Dist., Taipei', '台北市中正区同安街107号', '타이베이시 중정구 퉁안제 107호'),
    summary: ml('日治時期料亭離屋，城南文學的記憶場所。', 'An annex of a Japanese-era restaurant, now a home of Chengnan literature.', '日本統治時代の料亭の離れ。城南文学の記憶の場。', '일제강점기 요정의 별채로, 청난 문학의 기억이 담긴 곳입니다.'),
    intro: ml(
      '紀州庵原為日治時期料亭的離屋，戰後作為公務員宿舍，作家王文興曾在此居住。修復後成為文學森林，舉辦講座與閱讀活動。',
      'Originally an annex of a Japanese-era restaurant, it later housed civil servants, including the family of novelist Wang Wen-hsing. Restored, it is now a literary centre with talks and reading events.',
      'もとは日本統治時代の料亭の離れで、戦後は公務員宿舎となり、作家・王文興も暮らしました。修復後は文学の拠点として講座や読書会が開かれています。',
      '원래 일제강점기 요정의 별채였고, 전후에는 공무원 숙소로 쓰이며 작가 왕원싱이 살았습니다. 복원 후 문학 공간으로 강연과 독서 행사를 엽니다.',
      'in-review'
    ),
    visitInfo: ASK,
  },
  {
    id: 'yin-haiguang-house', category: 'memorial', grade: 'municipal', lat: 25.0233, lng: 121.5296, suggestedMinutes: 25,
    tags: ['城南', '紀念建築', '思想'],
    image: img('yin-haiguang-house', '殷海光故居的入口與庭院綠意', 'The entrance and garden greenery of the Yin Haiguang Residence', '殷海光旧居の入口と庭の緑', '인하이광 고택 입구와 정원'),
    name: ml('殷海光故居', 'Yin Hai-Kuang Former Residence', '殷海光旧居', '인하이광 고택'),
    address: ml('臺北市大安區溫州街18巷16弄1-1號', 'Lane 18, Wenzhou St., Da\'an Dist., Taipei', '台北市大安区温州街18巷', '타이베이시 다안구 원저우제 18항'),
    summary: ml('思想家殷海光晚年居所，庭園由其親手整理。', 'Home of thinker Yin Hai-kuang, whose garden he tended himself.', '思想家・殷海光の晩年の住まい。庭は自ら手入れした。', '사상가 인하이광이 말년을 보낸 집으로, 정원을 손수 가꾸었습니다.'),
    intro: ml(
      '自由主義思想家殷海光晚年的居所，日式宿舍與親手整理的庭園保存至今，是城南人文記憶的重要場所。',
      'The late-life home of liberal thinker Yin Hai-kuang. The Japanese-style house and the garden he tended survive, an important site of Chengnan\'s intellectual memory.'
      // 日、韓翻譯尚在人工校稿中
    ),
    visitInfo: ASK,
  },
  {
    id: 'zhishanyan-site', category: 'archaeological', grade: 'national', lat: 25.1031, lng: 121.5306, suggestedMinutes: 60,
    tags: ['士林', '史前', '遺址'],
    image: img('zhishanyan-site', '芝山岩隘門石砌門洞與步道', 'The stone gateway and path at Zhishanyan', '芝山岩の石造りの隘門と小道', '즈산옌의 돌로 쌓은 관문과 산책로'),
    name: ml('芝山岩遺址', 'Zhishanyan Archaeological Site', '芝山岩遺跡', '즈산옌 유적'),
    address: ml('臺北市士林區至誠路一段326巷', 'Lane 326, Sec. 1, Zhicheng Rd., Shilin Dist., Taipei', '台北市士林区至誠路一段326巷', '타이베이시 스린구 즈청루 1단 326항'),
    summary: ml('臺北盆地重要的史前遺址，層層堆疊數千年人群活動。', 'A key prehistoric site of the Taipei Basin with layers of human activity.', '台北盆地を代表する先史遺跡。数千年の人々の営みが重なる。', '타이베이 분지의 주요 선사 유적으로 수천 년 인간 활동이 겹겹이 쌓여 있습니다.'),
    intro: ml(
      '芝山岩出土多層文化遺留，從史前時期一直延續到歷史時期，是認識臺北盆地人群活動的重要遺址。園區步道與展示館可自由參觀。',
      'Zhishanyan has yielded layers of cultural remains from prehistory into historic times, making it key to understanding life in the Taipei Basin. Trails and an exhibition hall are open to visitors.',
      '芝山岩からは先史時代から歴史時代に至る多層の遺物が出土し、台北盆地の人々の営みを知る重要な遺跡です。遊歩道と展示館を見学できます。',
      '즈산옌에서는 선사 시대부터 역사 시대까지 여러 층의 유물이 출토되어 타이베이 분지의 인간 활동을 이해하는 중요한 유적입니다. 산책로와 전시관을 관람할 수 있습니다.'
    ),
    visitInfo: ASK,
  },
];

export const HERITAGE_BY_ID: Record<string, CulturalHeritage> = Object.fromEntries(HERITAGE.map((h) => [h.id, h]));
