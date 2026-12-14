// QR Code 行程分享與匯入（規格 06）
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import type { Itinerary } from '../core/types';
import { buildShareUrl, decodeShared, encodeForQR, encodeShareCode, ITINERARY_FORMAT_VERSION, SHARE_ROUTE, toPayload, type DecodeResult } from '../core/itinerary';
import { publicSiteUrl } from '../core/config';
import { go } from './router';
import { HERITAGE_BY_ID } from '../core/data/heritage';
import { Button, ML, useToast } from './components';
import { Icon } from './Icon';
import { useI18n } from './i18n';
import { stores, type TripStore } from './store';

export async function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 2, width: 280, color: { dark: '#172820', light: '#ffffff' } });
}

/** 由 Web 掃描頁帶入 App 匯入畫面的代碼（展示用：模擬「已安裝 App → 在 App 中開啟」） */
export const pendingImport = { code: '' };

export function SharePanel({ trip, previewRoute = true }: { trip: Itinerary; previewRoute?: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const code = encodeForQR(trip);
  const shareUrl = buildShareUrl(trip, publicSiteUrl());
  const [img, setImg] = useState('');
  const [copyFail, setCopyFail] = useState(false);
  useEffect(() => {
    if (shareUrl) qrDataUrl(shareUrl).then(setImg);
  }, [shareUrl]);
  if (trip.stops.length === 0) return <p className="note">{t('trip.needStops')}</p>;
  if (!code || !shareUrl) return <p className="note note-warn">{t('trip.tooMany')}</p>;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(t('trip.copied'));
      setCopyFail(false);
    } catch {
      setCopyFail(true);
    }
  };
  return (
    <div className="share">
      <div className="share-qr">{img && <img src={img} width={240} height={240} alt={`${t('trip.qrTitle')}：${trip.name}`} />}</div>
      <div className="share-info">
        <p className="share-name">{trip.name}</p>
        <p className="muted">{t('stopsN', { n: trip.stops.length })}</p>
        <p>{t('trip.qrHint')}</p>
        <p className="small muted">{t('trip.qrOpens')}</p>
        <div className="row">
          <Button variant="secondary" icon="copy" size="sm" onClick={() => copy(shareUrl)}>
            {t('trip.copyUrl')}
          </Button>
          {previewRoute && (
            <Button variant="secondary" icon="right" size="sm" onClick={() => go(SHARE_ROUTE + encodeShareCode(trip))}>
              {t('trip.previewScan')}
            </Button>
          )}
        </div>
        {copyFail && <p className="note note-warn">{t('trip.copyFail')}</p>}
        <details className="payload">
          <summary>{t('trip.payload', { v: ITINERARY_FORMAT_VERSION })}</summary>
          <label className="small" htmlFor="share-url">
            {t('trip.copyUrl')}
          </label>
          <textarea id="share-url" readOnly value={shareUrl} rows={3} onFocus={(e) => e.currentTarget.select()} />
          <Button variant="ghost" icon="copy" size="sm" onClick={() => copy(code)}>
            {t('trip.copy')}
          </Button>
          <pre>{JSON.stringify(toPayload(trip), null, 1)}</pre>
        </details>
      </div>
    </div>
  );
}

/** 從圖片解析 QR Code */
export async function decodeImage(src: Blob | string): Promise<string | null> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const d = ctx.getImageData(0, 0, c.width, c.height);
    return jsQR(d.data, d.width, d.height)?.data ?? null;
  } catch {
    return null;
  } finally {
    if (typeof src !== 'string') URL.revokeObjectURL(url);
  }
}

export function ImportPanel({ store, onDone, allowCamera, fromWeb }: { store: TripStore; onDone: () => void; allowCamera?: boolean; fromWeb?: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const [raw, setRaw] = useState('');
  const [res, setRes] = useState<DecodeResult | null>(null);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [camera, setCamera] = useState<'off' | 'on' | 'blocked'>('off');
  const video = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  useEffect(() => {
    if (pendingImport.code) {
      const c = pendingImport.code;
      pendingImport.code = '';
      handle(c);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handle = (text: string | null) => {
    setErr('');
    if (!text) {
      setRes(null);
      setErr(t('imp.noQR'));
      return;
    }
    setRaw(text);
    const r = decodeShared(text);
    setRes(r);
    if (!r.ok) setErr(t(r.error === 'version' ? 'imp.errVersion' : r.error === 'empty' ? 'imp.errEmpty' : 'imp.errFormat'));
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCamera('off');
  };
  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = s;
      setCamera('on');
      requestAnimationFrame(() => {
        const v = video.current;
        if (!v) return;
        v.srcObject = s;
        v.play();
        const c = document.createElement('canvas');
        const loop = () => {
          if (!streamRef.current || !video.current) return;
          if (v.readyState >= 2) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d')!;
            ctx.drawImage(v, 0, 0);
            const code = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
            if (code) {
              stopCamera();
              handle(code.data);
              return;
            }
          }
          requestAnimationFrame(loop);
        };
        loop();
      });
    } catch {
      setCamera('blocked');
    }
  };

  const scanWebQR = async () => {
    const webTrip = stores.web.get();
    const code = buildShareUrl(webTrip, publicSiteUrl());
    if (!code || webTrip.stops.length === 0) {
      setErr(t('imp.fromWebNone'));
      setRes(null);
      return;
    }
    // 實際產生 QR 圖片再解碼，完整模擬「另一平台掃描」流程
    const url = await qrDataUrl(code);
    handle(await decodeImage(url));
  };

  const ok = res && res.ok ? res : null;
  return (
    <div className="import">
      <p>{t('imp.hint')}</p>
      <div className="import-actions">
        {allowCamera && (
          <Button variant="primary" icon="camera" onClick={camera === 'on' ? stopCamera : startCamera}>
            {camera === 'on' ? t('close') : t('imp.camera')}
          </Button>
        )}
        <label className="btn btn-secondary btn-md file-btn">
          <Icon name="upload" size={18} />
          <span>{t('imp.upload')}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) handle(await decodeImage(f));
              e.target.value = '';
            }}
          />
        </label>
        {fromWeb && (
          <Button variant="secondary" icon="qr" onClick={scanWebQR}>
            {t('imp.fromWeb')}
          </Button>
        )}
      </div>
      {camera === 'on' && <video ref={video} className="scan-video" muted playsInline aria-label={t('imp.camera')} />}
      {camera === 'blocked' && <p className="note note-warn">{t('imp.cameraBlocked')}</p>}
      <form
        className="paste"
        onSubmit={(e) => {
          e.preventDefault();
          handle(raw.trim() || null);
        }}
      >
        <label htmlFor="paste-code">{t('imp.paste')}</label>
        <div className="paste-row">
          <input id="paste-code" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="HG1.eyJ2Ijox…" autoComplete="off" spellCheck={false} />
          <Button type="submit" variant="secondary">
            {t('imp.parse')}
          </Button>
        </div>
      </form>
      {err && (
        <p className="note note-error" role="alert">
          {err}
        </p>
      )}
      {ok && (
        <div className="import-preview" aria-live="polite">
          <p className="muted">{t('imp.from', { name: ok.itinerary.name })}</p>
          <h3>{t('imp.preview', { n: ok.valid.length })}</h3>
          <ol className="mini-list">
            {ok.valid.map((s) => (
              <li key={s.heritageId}>
                <ML m={HERITAGE_BY_ID[s.heritageId].name} />
              </li>
            ))}
          </ol>
          {ok.invalidIds.length > 0 && (
            <div className="note note-warn" role="note">
              <p>{t('imp.invalid', { n: ok.invalidIds.length })}</p>
              <ul>
                {ok.invalidIds.map((id) => (
                  <li key={id}>
                    <code>{id}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ok.valid.length > 0 && (
            <>
              <fieldset className="radio-row">
                <legend className="sr-only">{t('imp.confirm')}</legend>
                <label className="check">
                  <input type="radio" name="imp-mode" checked={mode === 'append'} onChange={() => setMode('append')} />
                  <span>{t('imp.append')}</span>
                </label>
                <label className="check">
                  <input type="radio" name="imp-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                  <span>{t('imp.replace')}</span>
                </label>
              </fieldset>
              <Button
                icon="check"
                onClick={() => {
                  const n = store.importStops(ok.valid, mode);
                  toast(t('imp.done', { n }));
                  onDone();
                }}
              >
                {t('imp.confirm')}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
