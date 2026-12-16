// QR Code 掃描後的落地頁（#web-get-<代碼>）：
// 手機相機掃描分享 QR 後開啟此頁。已安裝 App → 在 App 中匯入；未安裝 → 模擬 App 下載；也可匯入網站或回首頁。
import { useState } from 'react';
import { decodeShared } from '../core/itinerary';
import { HERITAGE_BY_ID } from '../core/data/heritage';
import { Button, ML, MockBadge, useToast } from '../ui/components';
import { Icon } from '../ui/Icon';
import { useI18n } from '../ui/i18n';
import { pendingImport } from '../ui/qr';
import { go } from '../ui/router';
import { stores } from '../ui/store';
import { SHARE_ROUTE } from '../core/itinerary';

export function GetAppPage({ code }: { code: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [storeMsg, setStoreMsg] = useState(false);
  const generic = !code;
  const res = decodeShared(SHARE_ROUTE + code);
  const ok = !generic && res.ok ? res : null;

  return (
    <div className="getapp band band-sage">
      <div className="wrap getapp-in">
        <section className="getapp-main" aria-labelledby="getapp-h">
          <p className="pill-tag dark">{t(generic ? 'get.dlKicker' : 'get.kicker')}</p>
          <h1 id="getapp-h">{t(generic ? 'get.dlTitle' : 'get.title')}</h1>
          <p className="lead">{t('get.text')}</p>

          {ok ? (
            <div className="card pad getapp-trip">
              <p className="share-name">{ok.itinerary.name}</p>
              <p className="muted small">{t('imp.preview', { n: ok.valid.length })}</p>
              <ol className="mini-list">
                {ok.valid.map((s) => (
                  <li key={s.heritageId}>
                    <ML m={HERITAGE_BY_ID[s.heritageId].name} />
                  </li>
                ))}
              </ol>
              {ok.invalidIds.length > 0 && (
                <p className="note note-warn" role="note">
                  {t('imp.invalid', { n: ok.invalidIds.length })} {ok.invalidIds.join('、')}
                </p>
              )}
            </div>
          ) : generic ? null : (
            <p className="note note-error" role="alert">
              {t('get.bad')}
            </p>
          )}

          <div className="store-row">
            <button type="button" className="store-btn" onClick={() => setStoreMsg(true)}>
              <Icon name="upload" size={20} />
              <span>{t('get.ios')}</span>
            </button>
            <button type="button" className="store-btn" onClick={() => setStoreMsg(true)}>
              <Icon name="upload" size={20} />
              <span>{t('get.android')}</span>
            </button>
          </div>
          {storeMsg && (
            <p className="note note-warn" role="status">
              {t('get.storeClicked')}
            </p>
          )}
          <p className="muted small">
            <MockBadge /> {t('get.storeNote')}
          </p>

          <div className="row">
            {ok && ok.valid.length > 0 && (
              <>
                <Button
                  icon="headphones"
                  onClick={() => {
                    pendingImport.code = SHARE_ROUTE + code;
                    go('app-scan');
                  }}
                >
                  {t('get.haveApp')}
                </Button>
                <Button
                  variant="secondary"
                  icon="route"
                  onClick={() => {
                    const n = stores.web.importStops(ok.valid, 'append');
                    toast(t('imp.done', { n }));
                    go('web-trip');
                  }}
                >
                  {t('get.toWeb')}
                </Button>
              </>
            )}
            <Button variant="ghost" icon="home" onClick={() => go('web-home')}>
              {t('get.home')}
            </Button>
          </div>
          <p className="muted small">
            <Icon name="info" size={14} /> {t('get.deeplink')}
          </p>
        </section>

        <div className="getapp-phone" aria-hidden="true">
          <div className="mini-phone">
            <span className="mini-brand">HG</span>
            <strong>heritage-guide</strong>
            <span>{t('brand')}</span>
            <span className="mini-bar" />
            <span className="mini-bar short" />
            <span className="mini-play">
              <Icon name="play" size={22} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
