import { useEffect, useMemo, useState } from 'react';
import type { Item } from '../../types';
import { takipListesi, useAjansta } from '../../lib/ajansta';
import { oebekle, prAdresi, prBirlestiMi } from '../../lib/isler';
import { ajanIzleme } from '../../lib/kimdeNeVar';
import { useIsler } from './useIsler';
import { useYapilacakSatirlari } from './yapilacaklar/useSatirlar';

/** Bir çalışmada en fazla bu kadar PR'a bakılır (GitHub sınırı) */
const PR_SINIRI = 12;

/**
 * Ajanların canlı hâli: iş listesi, Yapılacaklar tablosu ve istekler (22 Aralık). Kimde ne var ile Ajanlar sayfası
 * aynı kartları buradan alır; durumlar ve sayılar iki ekranda hep aynıdır. Yalnız okur.
 */
export function useIzleme(anahtar: string | null, items: Item[], tur: number) {
  const [birlesen, setBirlesen] = useState<Set<string>>(new Set());
  const { dosya, hata, sayac } = useIsler(anahtar, tur);

  // Kanıt PR'larına yalnız açılışta ve Yenile'de bakılır
  const okundu = !!dosya;
  useEffect(() => {
    if (!anahtar || !dosya) return;
    let iptal = false;
    const bakilacak = dosya.isler.filter(i => i.durum !== 'bitti' && prAdresi(i.kanit)).slice(0, PR_SINIRI);
    void Promise.all(bakilacak.map(async i => [i.id, await prBirlestiMi(anahtar, i.kanit!)] as const))
      .then(l => { if (!iptal) setBirlesen(new Set(l.filter(([, b]) => b === true).map(([id]) => id))); });
    return () => { iptal = true; };
  }, [anahtar, okundu, tur]); // eslint-disable-line react-hooks/exhaustive-deps

  const ajansta = useAjansta(anahtar, tur);
  const tablo = useYapilacakSatirlari(sayac > 1 ? sayac : tur);
  const veri = useMemo(() => {
    if (!dosya) return null;
    const o = oebekle(dosya.isler, birlesen);
    return { biten: o.biten, ...ajanIzleme(o.ajansta, o.biten, tablo.satirlar || [], ajansta.veri ? takipListesi(items, ajansta.veri) : []) };
  }, [dosya, birlesen, ajansta.veri, items, tablo.satirlar]);
  return { dosya, hata, tablo, veri, birlesen, istekler: ajansta.veri?.istekler ?? [] };
}
