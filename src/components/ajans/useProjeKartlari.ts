import { useEffect, useState } from 'react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { durumOzetiniOku, type DurumOzeti } from '../../lib/oyunKimligi';
import { kaydiBul, projeKarti, type ProjeKarti, type ProjeKaydi } from '../../lib/projeDurumu';
import { projeDurumunuOku } from '../../lib/yapilacaklarDeposu';
import { useYapilacakSatirlari } from './yapilacaklar/useSatirlar';

/** Ajansın proje kayıtları; açılışta ve sekmeye her dönüşte okunur (değişmediyse inmez). undefined: okunuyor, null: okunamadı */
function useProjeKayitlari(anahtar: string | null): ProjeKaydi[] | null | undefined {
  const [kayitlar, setKayitlar] = useState<ProjeKaydi[] | null | undefined>(undefined);
  useEffect(() => {
    if (!anahtar) { setKayitlar(null); return; }
    let iptal = false;
    let etag: string | undefined;
    const oku = () => {
      if (document.visibilityState === 'hidden') return;
      projeDurumunuOku(anahtar, etag)
        .then(y => { if (!iptal && y) { etag = y.etag; setKayitlar(y.kayitlar); } })
        .catch(() => { if (!iptal) setKayitlar(o => o ?? null); }); // yenileme tutmazsa son okunan kalır
    };
    oku();
    document.addEventListener('visibilitychange', oku);
    return () => { iptal = true; document.removeEventListener('visibilitychange', oku); };
  }, [anahtar]);
  return kayitlar;
}

/**
 * Oyunun durumu: kart, kart yoksa yerine yazılacak kısa söz. Ana sayfadaki Projeler, Oyunlar listesi ve oyunun
 * Bugün'ü aynı yerden okur (23 Aralık; `lib/projeDurumu.ts`). Yol haritası yalnız kaydı olmayan oyun için okunur.
 */
export function useProjeKartlari(depolar: string[]): (depo: string) => { kart: ProjeKarti | null; yerine: string } {
  const kayitlar = useProjeKayitlari(anahtariOku());
  const { satirlar } = useYapilacakSatirlari();
  const [ozetler, setOzetler] = useState<Record<string, DurumOzeti | null>>({});
  const yedekler = kayitlar ? depolar.filter(d => d && !kaydiBul(kayitlar, d)).join('|') : '';
  useEffect(() => {
    let iptal = false;
    for (const depo of yedekler.split('|').filter(Boolean)) void durumOzetiniOku(depo).then(d => { if (!iptal) setOzetler(x => ({ ...x, [depo]: d })); });
    return () => { iptal = true; };
  }, [yedekler]);
  return depo => {
    const kayit = kayitlar ? kaydiBul(kayitlar, depo) : undefined;
    const kart = kayitlar ? projeKarti(kayit, satirlar, ozetler[depo], new Date()) : null;
    const okunuyor = kayitlar === undefined || (!!kayitlar && !kayit && !(depo in ozetler));
    return { kart, yerine: kart ? '' : okunuyor ? 'Okunuyor…' : kayitlar === null ? 'Durum okunamadı' : 'Durum henüz yazılmadı' };
  };
}
