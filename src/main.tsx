import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider, useI18n } from './ui/i18n';
import { ToastProvider } from './ui/components';
import { parseRoute, useRoute } from './ui/router';
import { WebApp } from './web/WebApp';
import { MobileApp } from './app/MobileApp';
import { INTEGRATIONS } from './core/services';
import { Icon } from './ui/Icon';
import type { StrKey } from './core/i18n/strings';
import './styles.css';

function Shell() {
  const route = useRoute();
  const r = parseRoute(route || 'web-home');
  return (
    <>
      <div className="demo-bar" role="navigation" aria-label="Demo">
        <span className="demo-title">文資導覽改版展示</span>
        <div className="demo-seg">
          <a href="#web-home" aria-current={r.platform === 'web' ? 'page' : undefined}>
            Web
          </a>
          <a href="#app-nearby" aria-current={r.platform === 'app' ? 'page' : undefined}>
            App
          </a>
        </div>
        <span className="demo-note">
          <Icon name="info" size={14} /> 標示「模擬」者尚未串接正式 API
        </span>
      </div>
      {r.platform === 'web' ? (
        <I18nProvider storageKey="hg.web.lang" syncDocumentLang key="web">
          <ToastProvider>
            <WebApp page={r.page} param={r.param} />
          </ToastProvider>
        </I18nProvider>
      ) : (
        <I18nProvider storageKey="hg.app.lang" syncDocumentLang key="app">
          <ToastProvider>
            <div className="app-stage">
              <AppGuide />
              <div className="phone">
                <MobileApp page={r.page} param={r.param} />
              </div>
            </div>
          </ToastProvider>
        </I18nProvider>
      )}
    </>
  );
}

/** App 展示頁左側：操作說明與介接狀態 */
function AppGuide() {
  const { t } = useI18n();
  return (
    <aside className="app-guide">
      <p className="wordmark-en">Heritage-Guide</p>
      <h1>{t('shell.app')}</h1>
      <ol className="guide-steps">
        <li>
          <strong>{t('nav.nearby')}</strong>：{t('app.walk')} → {t('app.notifNear')}
        </li>
        <li>
          <strong>{t('app.audio')}</strong>：{t('app.play')} / {t('app.pause')} / {t('app.resume')}・{t('app.transcript')}
        </li>
        <li>
          <strong>{t('nav.scan')}</strong>：{t('imp.fromWeb')}
        </li>
        <li>
          <strong>{t('nav.trip')}</strong>：{t('trip.up')} / {t('trip.down')} / {t('trip.remove')}・{t('trip.share')}
        </li>
      </ol>
      <h2 className="h3">{t('int.title')}</h2>
      <ul className="int-list">
        {INTEGRATIONS.map((i) => (
          <li key={i.key}>
            <span>{t(`int.${i.key}` as StrKey)}</span>
            <span className="tag tag-amber">{t('int.mock')}</span>
          </li>
        ))}
      </ul>
      <p className="muted small">{t('mockNote')}</p>
    </aside>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Shell />
  </StrictMode>
);
