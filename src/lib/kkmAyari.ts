import type { Item } from '../types';
import type { EskiIs } from './yapilacaklar';

/**
 * KKM'nin tek ayar kaydı (`kkm_ayar`): onay kararları, vikinin alan şablonu, zaman çizgisinin dönemleri… Her alanı
 * kendi dosyası okur ve yazar. Yol haritası ekranı 23 Aralık'ta kalktı; `hedefler`, `bitenler` ve `isler` alanları
 * kayıtta durur, kendiliğinden silinmez ve yazılmaz.
 */
export const KKM_AYAR_TURU = 'kkm_ayar' as const;

export const kkmKaydi = (items: Item[]) => items.find(i => i.type === KKM_AYAR_TURU) || null;

/** Kemal'in eski Yol haritası ekranından eklediği, "tamam" demediği işler */
export function eskiYolIsleri(items: Item[]): EskiIs[] {
  const m = kkmKaydi(items)?.metadata as { isler?: unknown; bitenler?: unknown } | undefined;
  const bitenler = new Set(Array.isArray(m?.bitenler) ? m.bitenler : []);
  return (Array.isArray(m?.isler) ? m.isler as EskiIs[] : []).filter(i => i && typeof i.id === 'string' && typeof i.ad === 'string' && !bitenler.has(i.id));
}
