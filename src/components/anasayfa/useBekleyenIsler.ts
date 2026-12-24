import { useMemo, useState } from 'react';
import type { Item } from '../../types';
import { silinecekler, eskiAlanlar, silmeOzeti } from '../../lib/temizlik';
import { IS_ADLARI } from '../../lib/bekleyenIsler';
import { boslukDoldurma } from '../../lib/boslukDoldurma';
import { gocIsleri, gocOzeti, kbYaz } from '../../lib/galeriGocu';
import { galeriyiTasi, gocRaporuYaz } from '../../lib/galeriGocuCalistir';

/**
 * Bekleyen işler (3 Ekim, Kemal: "hepsi, işte onlara buton ver, aratma
 * bana"). Tek seferlik işler Onay bekleyenler'in listesinde, her biri kendi
 * düğmesiyle. İş kalmayınca satır kaybolur. Kayıt yalnız Kemal düğmeye
 * basınca değişir.
 */

interface Props {
  items: Item[];
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem?: (id: string) => Promise<void>;
  onAlanSil?: (id: string, yollar: string[]) => Promise<void>;
}

export interface Is { id: string; ad: string; aciklama: string; calistir: () => Promise<string> }

/**
 * Bekleyen işlerin listesi ve çalıştırma işi (2 Kasım, 3. adım); Onay bekleyenler kullanır.
 */
export function useBekleyenIsler({ items, onUpdateItem, onDeleteItem, onAlanSil }: Props) {
  const silinecek = useMemo(() => (onDeleteItem ? silinecekler(items) : []), [items, onDeleteItem]);
  const eskiAlan = useMemo(() => (onAlanSil ? eskiAlanlar(items) : []), [items, onAlanSil]);
  const bosluk = useMemo(() => boslukDoldurma(items), [items]);
  const goc = useMemo(() => gocIsleri(items), [items]);

  const [calisan, setCalisan] = useState<string | null>(null);
  const [raporlar, setRaporlar] = useState<Record<string, string>>({});
  /** Bu açılışta bitirilen işler: veri yenilenene kadar yeniden görünmesin */
  const [bitenler, setBitenler] = useState<Set<string>>(new Set());

  const isler: Is[] = [];
  if (eskiAlan.length && onAlanSil) {
    isler.push({
      id: 'eski-alan',
      ad: IS_ADLARI['eski-alan'](eskiAlan.length),
      aciklama: 'Eski metinler, oyun arşivi, eski öneri işaretleri, kitap bölümlerindeki otel simülasyonu günleri. Kayıtlar kalır.',
      calistir: async () => {
        for (const e of eskiAlan) await onAlanSil(e.item.id, e.alanlar.map(a => `metadata.${a}`));
        return `${eskiAlan.length} kayıt temizlendi.`;
      }
    });
  }
  if (silinecek.length && onDeleteItem) {
    isler.push({
      id: 'temizlik',
      ad: IS_ADLARI.temizlik(silinecek.length),
      aciklama: `${silmeOzeti(silinecek)}. Merch arşivi kalır; silinen geri gelmez. Yedek istersen önce Eksikler ve ayarlar → Eksikler → Temizlik.`,
      calistir: async () => {
        for (const s of silinecek) await onDeleteItem(s.item.id);
        return `${silinecek.length} kayıt silindi.`;
      }
    });
  }
  if (bosluk.length) {
    isler.push({
      id: 'bosluk',
      ad: IS_ADLARI.bosluk(bosluk.length),
      aciklama: 'Künyede cevabı yazılı olan boş alanlar dolar; dolu alana ve metne dokunulmaz.',
      calistir: async () => {
        for (const b of bosluk) await onUpdateItem(b.item);
        return `${bosluk.length} madde güncellendi.`;
      }
    });
  }

  if (goc.length) {
    const o = gocOzeti(goc);
    isler.push({
      id: 'galeri-disari',
      ad: IS_ADLARI['galeri-disari'](goc.length),
      aciklama: `${o.gorsel} görsel (${o.kayit} kayıt) ayrı belgelere geçer, kayıtlar yaklaşık ${kbYaz(o.kazanilanBayt)} küçülür. Önce görseller yazılıp doğrulanır, sonra kayıt güncellenir. Önce firestore.rules yayımlanmış olmalı.`,
      calistir: async () => {
        const r = await galeriyiTasi(items, onUpdateItem);
        // Kural ya da bağlantı sorunuysa iş bitmedi: satır kalsın, sebebi görünsün
        if (r.durdu) throw new Error(gocRaporuYaz(r));
        return gocRaporuYaz(r);
      }
    });
  }

  const bekleyen = isler.filter(i => !bitenler.has(i.id));

  const calistir = async (is: Is) => {
    setCalisan(is.id);
    try {
      const r = await is.calistir();
      setRaporlar(x => ({ ...x, [is.id]: r }));
      setBitenler(b => new Set([...b, is.id]));
    } catch (e) {
      setRaporlar(x => ({ ...x, [is.id]: `Olmadı: ${e instanceof Error ? e.message : 'bilinmeyen hata'}. Tekrar basabilirsin.` }));
      throw e;
    } finally {
      setCalisan(null);
    }
  };

  const raporSatirlari = Object.entries(raporlar).filter(([id]) => bitenler.has(id));
  return { bekleyen, calistir, calisan, raporlar, raporSatirlari };
}
