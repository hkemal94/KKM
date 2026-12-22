import { useEffect, useState } from 'react';

/*
 * Açık kalmış sayfa yeni sürümü kendiliğinden almaz: kayıtlar tazelenir, ekranın kendisi eski kalır
 * (Kemal, 22 Aralık: konuşma sırası düzeldiği hâlde eskisi görünüyordu). Yayındaki sayfanın ana dosyasının
 * adı açık olandan farklıysa "Yenile" şeridi çıkar. Sayfa kendiliğinden yenilenmez; yazılan yazı kaybolmasın.
 */

/** index.html içindeki ana dosyanın adı; geliştirme sayfasında ve hata sayfasında null */
export const anaDosya = (html: string): string | null => html.match(/\/?assets\/index-[\w-]+\.js/)?.[0].replace(/^\//, '') ?? null;

/** Yalnız ikisi de biliniyorsa ve farklıysa yeni sürüm vardır */
export const surumFarkli = (acik: string | null, yayinda: string | null) => !!acik && !!yayinda && acik !== yayinda;

const ARALIK = 5 * 60_000;

export function useYeniSurum(): boolean {
  const [var_, setVar] = useState(false);
  useEffect(() => {
    const acik = anaDosya([...document.scripts].map(s => s.getAttribute('src') || '').join(' '));
    if (!acik || var_) return;
    let iptal = false;
    const bak = () => {
      if (document.visibilityState === 'hidden') return;
      fetch('/', { cache: 'no-store' })
        .then(r => (r.ok ? r.text() : ''))
        .then(html => { if (!iptal && surumFarkli(acik, anaDosya(html))) setVar(true); })
        .catch(() => { /* bağlantı yoksa sonraki bakışta */ });
    };
    bak();
    const saat = setInterval(bak, ARALIK);
    document.addEventListener('visibilitychange', bak);
    return () => { iptal = true; clearInterval(saat); document.removeEventListener('visibilitychange', bak); };
  }, [var_]);
  return var_;
}
