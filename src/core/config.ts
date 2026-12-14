// 部署設定。VITE_PUBLIC_SITE_URL：網站公開網址，QR Code 分享網址會以此為前綴。
// 未設定時使用目前頁面網址（本機開發即為 http://localhost:5173/）。
export function publicSiteUrl(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const fixed = env?.VITE_PUBLIC_SITE_URL;
  if (fixed) return fixed;
  return typeof location !== 'undefined' ? location.href.split('#')[0] : '';
}
