import { useEffect, useMemo, useState } from 'react';
import { kararlariOku as oneriKararlariniOku, onerileriOku } from '../../lib/ajanOnerileri';
import { gecerliIslemler, kararlariOku, type KararDosyasi } from '../../lib/ajansKararlari';
import { icerikKayitlari, maddeKayitlari, onayKayitlariniKur, tabloKayitlari, type OnayVerisi } from '../../lib/aramaKayitlari';
import { dizinKur, type AramaTuru, type DizinKaydi } from '../../lib/arama';
import { icerikOku, type IcerikDosyasi } from '../../lib/icerikProfilleri';
import { anahtariOku } from '../../lib/oyunAyarlari';
import type { Item } from '../../types';
import { tablo, useTablo } from '../ajans/yapilacaklar/tablo';

type AjansOnaylari = Pick<OnayVerisi, 'oneriler' | 'kararlar'> & { karar: KararDosyasi | null };
/** Son okunanlar: arama ikinci kez açılınca beklemeden çıkar, tazesi arkadan gelir */
const son: { onay?: AjansOnaylari; icerik?: IcerikDosyasi } = {};
/** Kayıtların dizini, kayıtlar değişmedikçe aramayı kapatıp açınca da durur */
const maddeDizinleri = new WeakMap<Item[], DizinKaydi[]>();
const maddeDizini = (items: Item[]): DizinKaydi[] => {
  let d = maddeDizinleri.get(items);
  if (!d) maddeDizinleri.set(items, d = dizinKur(maddeKayitlari(items)));
  return d;
};
type Okuma = 'okunuyor' | 'tamam' | 'hata';

/** Aramada görünen tek satırlık okuma notu; `tur` ilgili tür */
export interface OkumaNotu { tur: AramaTuru; yazi: string }

/**
 * Aramanın verisi: kayıtlar zaten ekranda; tablo ve ajans dosyaları okunmuşsa o hâli kullanılır, okunmamışsa arama açılınca
 * bir kez okunur (ajans dosyaları `ajansOkuma.ts` önbelleğinden). Yazarken ağa çıkılmaz. Dizin bir kez kurulur.
 */
export function useAramaVerisi(items: Item[]): { dizin: DizinKaydi[]; notlar: OkumaNotu[] } {
  const anahtar = anahtariOku();
  const t = useTablo();
  const [onay, setOnay] = useState<{ veri?: AjansOnaylari; okuma: Okuma }>({ veri: son.onay, okuma: 'okunuyor' });
  const [icerik, setIcerik] = useState<{ veri?: IcerikDosyasi; okuma: Okuma }>({ veri: son.icerik, okuma: 'okunuyor' });
  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    if (!tablo.durum().okundu) void tablo.oku();
    Promise.all([onerileriOku(anahtar), oneriKararlariniOku(anahtar), kararlariOku(anahtar)])
      .then(([oneriler, kararlar, karar]) => { son.onay = { oneriler, kararlar, karar }; if (!iptal) setOnay({ veri: son.onay, okuma: 'tamam' }); })
      .catch(() => { if (!iptal) setOnay(o => ({ ...o, okuma: 'hata' })); });
    icerikOku(anahtar)
      .then(d => { son.icerik = d; if (!iptal) setIcerik({ veri: d, okuma: 'tamam' }); })
      .catch(() => { if (!iptal) setIcerik(i => ({ ...i, okuma: 'hata' })); });
    return () => { iptal = true; };
  }, [anahtar]);

  const maddeler = useMemo(() => maddeDizini(items), [items]);
  const satirlar = anahtar ? t.tablo?.satirlar : undefined;
  const isler = useMemo(() => dizinKur(tabloKayitlari((satirlar || []).filter(s => s && typeof s.code === 'string' && typeof s.title === 'string'))), [satirlar]);
  const onaylar = useMemo(() => {
    const v = anahtar ? onay.veri : undefined, islemler = v?.karar ? gecerliIslemler(items, v.karar.islemler) : [];
    return dizinKur(onayKayitlariniKur(items, { oneriler: v?.oneriler || [], kararlar: v?.kararlar || {}, karar: v?.karar && islemler.length ? { ...v.karar, islemler } : null }));
  }, [items, onay.veri, anahtar]);
  const icerikler = useMemo(() => dizinKur(anahtar && icerik.veri ? icerikKayitlari(icerik.veri) : []), [icerik.veri, anahtar]);
  const dizin = useMemo(() => [...isler, ...onaylar, ...maddeler, ...icerikler], [isler, onaylar, maddeler, icerikler]);

  const notlar = useMemo((): OkumaNotu[] => {
    if (!anahtar) return [{ tur: 'is', yazi: 'İşler okunamadı; bu tarayıcıda Ajans bağlantısı yok.' }, { tur: 'icerik', yazi: 'Stüdyo içerikleri okunamadı; bu tarayıcıda Ajans bağlantısı yok.' }];
    const l: OkumaNotu[] = [];
    if (!satirlar) { if (t.okumaHatasi || t.yok) l.push({ tur: 'is', yazi: 'İşler okunamadı.' }); else l.push({ tur: 'is', yazi: 'İşler okunuyor…' }); }
    else if (t.okumaHatasi) l.push({ tur: 'is', yazi: 'İşlerin yenisi okunamadı; son bilinen hâli aranıyor.' });
    if (onay.okuma === 'hata') l.push({ tur: 'is', yazi: 'Ajanların onayları okunamadı.' });
    else if (onay.okuma === 'okunuyor' && !onay.veri && satirlar) l.push({ tur: 'is', yazi: 'Onaylar okunuyor…' });
    if (icerik.okuma === 'hata') l.push({ tur: 'icerik', yazi: 'Stüdyo içerikleri okunamadı.' });
    else if (icerik.okuma === 'okunuyor' && !icerik.veri) l.push({ tur: 'icerik', yazi: 'Stüdyo içerikleri okunuyor…' });
    return l;
  }, [anahtar, satirlar, t.okumaHatasi, t.yok, onay, icerik]);
  return { dizin, notlar };
}
