import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createItinerary, addStops, moveStop, removeStop, encodeForQR, decodeShared, mergeImport, QR_PREFIX } from '../src/core/itinerary.ts';
import { ProximityMonitor } from '../src/core/proximity.ts';
import { LOCATION_NOTIFICATIONS } from '../src/core/data/tours.ts';
import { HERITAGE_BY_ID } from '../src/core/data/heritage.ts';

test('行程：加入、排序、移除', () => {
  let it = createItinerary('測試');
  it = addStops(it, ['north-gate', 'bopiliao', 'north-gate', 'not-exist']).itinerary;
  assert.deepEqual(it.stops.map((s) => s.heritageId), ['north-gate', 'bopiliao']);
  it = moveStop(it, 'bopiliao', -1);
  assert.deepEqual(it.stops.map((s) => [s.heritageId, s.order]), [['bopiliao', 1], ['north-gate', 2]]);
  it = removeStop(it, 'bopiliao');
  assert.equal(it.stops[0].order, 1);
});

test('QR 編碼與解析往返（含中文名稱）', () => {
  let it = createItinerary('大稻埕散步');
  it = addStops(it, ['dadaocheng-wharf', 'dihua-street-shophouses']).itinerary;
  const code = encodeForQR(it)!;
  assert.ok(code.startsWith(QR_PREFIX));
  const r = decodeShared(code);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.itinerary.name, '大稻埕散步');
    assert.deepEqual(r.valid.map((s) => s.heritageId), ['dadaocheng-wharf', 'dihua-street-shophouses']);
    assert.equal(r.invalidIds.length, 0);
  }
});

test('匯入時無效景點略過，不影響有效景點；依順序排列', () => {
  const raw = JSON.stringify({ v: 1, id: 'x', n: 'n', c: '', u: '', s: [['north-gate', 2, 0, 0], ['ghost-site', 1, 0, 0], ['bopiliao', 1, 0, 0]] });
  const r = decodeShared(raw);
  assert.ok(r.ok);
  if (r.ok) {
    assert.deepEqual(r.valid.map((s) => s.heritageId), ['bopiliao', 'north-gate']);
    assert.deepEqual(r.invalidIds, ['ghost-site']);
    // 座標以本機主檔為準
    assert.equal(r.valid[1].lat, HERITAGE_BY_ID['north-gate'].lat);
  }
});

test('格式錯誤與版本不符', () => {
  assert.deepEqual(decodeShared('hello'), { ok: false, error: 'format' });
  assert.deepEqual(decodeShared(JSON.stringify({ v: 9, id: 'x', s: [['a', 1, 0, 0]] })), { ok: false, error: 'version' });
  assert.deepEqual(decodeShared(JSON.stringify({ v: 1, id: 'x', s: [] })), { ok: false, error: 'empty' });
});

test('匯入：加入或取代', () => {
  let local = addStops(createItinerary('a'), ['north-gate']).itinerary;
  const inc = [{ heritageId: 'bopiliao', order: 1, lat: 0, lng: 0 }, { heritageId: 'north-gate', order: 2, lat: 0, lng: 0 }];
  assert.equal(mergeImport(local, inc, 'append').itinerary.stops.length, 2);
  assert.deepEqual(mergeImport(local, inc, 'replace').itinerary.stops.map((s) => s.heritageId), ['bopiliao', 'north-gate']);
});

test('鄰近提醒：進入半徑觸發一次，冷卻時間內不重複', () => {
  const m = new ProximityMonitor(LOCATION_NOTIFICATIONS, 10 * 60 * 1000);
  const gate = HERITAGE_BY_ID['north-gate'];
  const far = { lat: gate.lat, lng: gate.lng + 0.04 };
  assert.equal(m.update(far, 0).length, 0);
  const h1 = m.update(gate, 1000).filter((h) => h.rule.heritageId === 'north-gate');
  assert.equal(h1.length, 1);
  assert.equal(h1[0].suppressed, false);
  assert.equal(m.update(gate, 2000).filter((h) => h.rule.heritageId === 'north-gate').length, 0, '停留在範圍內不重複');
  m.update(far, 3000);
  const h2 = m.update(gate, 60_000).filter((h) => h.rule.heritageId === 'north-gate');
  assert.equal(h2[0].suppressed, true, '冷卻中');
  m.update(far, 61_000);
  const h3 = m.update(gate, 20 * 60 * 1000).filter((h) => h.rule.heritageId === 'north-gate');
  assert.equal(h3[0].suppressed, false, '超過冷卻時間再次通知');
});

test('分享網址：base32 往返並可由網址解析', async () => {
  const { buildShareUrl, base32Encode, base32Decode } = await import('../src/core/itinerary.ts');
  assert.equal(base32Decode(base32Encode('大稻埕 abc ✓')), '大稻埕 abc ✓');
  let it = createItinerary('城南散步');
  it = addStops(it, ['kishu-an', 'treasure-hill']).itinerary;
  const url = buildShareUrl(it, 'https://example.org/guide/#web-home')!;
  assert.match(url, /^https:\/\/example\.org\/guide\/#web-get-[a-z2-7]+$/);
  const r = decodeShared(url);
  assert.ok(r.ok && r.valid.length === 2 && r.itinerary.name === '城南散步');
});

import { emptyFavorites, toggleFav, isFav, sanitizeFavorites, favCount } from '../src/core/favorites.ts';

test('收藏：切換、計數，景點與遊程分開', () => {
  let f = emptyFavorites();
  f = toggleFav(f, 'sites', 'north-gate');
  f = toggleFav(f, 'tours', 'x-tour');
  f = toggleFav(f, 'sites', 'bopiliao');
  assert.deepEqual(f.sites, ['bopiliao', 'north-gate']);
  assert.ok(isFav(f, 'tours', 'x-tour'));
  assert.ok(!isFav(f, 'sites', 'x-tour'));
  assert.equal(favCount(f), 3);
  f = toggleFav(f, 'sites', 'north-gate');
  assert.deepEqual(f.sites, ['bopiliao']);
});

test('收藏：讀取本機資料時略過無效與重複項目', () => {
  const f = sanitizeFavorites({ sites: ['north-gate', 'ghost', 'north-gate', 3], tours: 'bad' }, { sites: (id) => !!HERITAGE_BY_ID[id], tours: () => true });
  assert.deepEqual(f, { sites: ['north-gate'], tours: [] });
  assert.deepEqual(sanitizeFavorites(null, { sites: () => true, tours: () => true }), { sites: [], tours: [] });
});
