// 鄰近景點提醒（規格 5.2）：判斷進入觸發半徑，並避免短時間重複通知。
import { distanceM } from './geo';
import type { LatLng, LocationNotification } from './types';

export interface ProximityHit {
  rule: LocationNotification;
  distanceM: number;
  /** true：已進入範圍，但仍在冷卻時間內，不發送通知 */
  suppressed: boolean;
}

export class ProximityMonitor {
  private inside = new Set<string>();
  private lastFired = new Map<string, number>();

  constructor(
    private rules: LocationNotification[],
    /** 同一景點再次通知的冷卻時間 */
    public cooldownMs = 30 * 60 * 1000
  ) {}

  /** 傳入最新位置，回傳本次「由外進入」的景點；超過冷卻時間者 suppressed=false，需要發送通知 */
  update(pos: LatLng, now = Date.now()): ProximityHit[] {
    const hits: ProximityHit[] = [];
    for (const rule of this.rules) {
      const d = distanceM(pos, rule);
      const isIn = d <= rule.radiusM;
      const wasIn = this.inside.has(rule.heritageId);
      if (isIn && !wasIn) {
        this.inside.add(rule.heritageId);
        const last = this.lastFired.get(rule.heritageId);
        const fire = last === undefined || now - last >= this.cooldownMs;
        if (fire) this.lastFired.set(rule.heritageId, now);
        hits.push({ rule, distanceM: d, suppressed: !fire });
      } else if (!isIn && wasIn && d > rule.radiusM * 1.2) {
        // 加 20% 緩衝，避免 GPS 飄移在邊界反覆進出
        this.inside.delete(rule.heritageId);
      }
    }
    return hits.sort((a, b) => a.distanceM - b.distanceM);
  }

  reset() {
    this.inside.clear();
    this.lastFired.clear();
  }
}
