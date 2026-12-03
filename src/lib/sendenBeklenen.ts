import type { AjansIsi } from './isler';
import type { KemalIstegi } from './kemalIstekleri';
import type { AjanOnerisi } from './ajanOnerileri';
import { kemaldekiIsler } from './ajansBaglantisi';

/**
 * Senden beklenenler (3 Aralık, Kemal: "zaten bitirdiğim işler olabilir").
 *
 * Ajansın iş listesinde (`kkm/isler.json`) Kemal'de duran açık işler. Kemal bir satırda
 * "Bitti" ya da "Artık gerekmiyor"a basınca KKM iş listesine yazmaz (onu yalnız Kems yazar);
 * `kkm/istekler.json`'a `tur: 'kapat'` satırı düşer. Kems o satırı okuyunca işi kapatır.
 * O zamana kadar iş, istekler dosyasındaki kapatma satırıyla listede gizlenir.
 *
 * Saf işler; ağ yok, kayda hiçbir şey yazılmaz.
 */

export type KapatmaSonucu = 'bitti' | 'gereksiz';

export const KAPATMA_ADI: Record<KapatmaSonucu, string> = { bitti: 'Bitti', gereksiz: 'Artık gerekmiyor' };

/** İstekler dosyasında kapatma satırı olan işlerin kimlikleri */
export function kapatilanIsIdleri(istekler: KemalIstegi[]): Set<string> {
  return new Set(istekler.filter(i => i.tur === 'kapat' && typeof i.isId === 'string' && i.isId).map(i => i.isId as string));
}

/**
 * Kemal'deki açık işler (en yeni üstte), kapatma satırı gelmiş olanlar ve `gizli`deki
 * (ekranda az önce kapatılıp henüz yazılmamış) kimlikler çıkar
 */
export function sendenBekleyenler(isler: AjansIsi[], istekler: KemalIstegi[], gizli: Iterable<string> = []): AjansIsi[] {
  const cikar = kapatilanIsIdleri(istekler);
  for (const id of gizli) cikar.add(id);
  return kemaldekiIsler(isler).filter(i => !cikar.has(i.id));
}

/** Kapatma satırının okunur metni: "Kemal: bitti — <iş metni>" */
export function kapatmaMetni(is: Pick<AjansIsi, 'metin'>, sonuc: KapatmaSonucu): string {
  return `Kemal: ${sonuc === 'bitti' ? 'bitti' : 'artık gerekmiyor'} — ${is.metin.trim()}`;
}

/**
 * İşin nereden geldiği, sade adıyla. `kaynak` yoksa konu, o da yoksa "Ajansın iş listesi".
 * Önekler `lib/ajansta.ts`'teki gibi: istek / yapılacak kimliği, `oneri:`, `ajan:`, `is:`, `karar:`;
 * öneksiz başka bir kimlik ajanların işlerinden (Onay bekleyenler) bir satırdır.
 */
export function kaynakAdi(is: Pick<AjansIsi, 'kaynak' | 'konu'>): string {
  const k = (is.kaynak || '').trim();
  if (k) {
    if (k.startsWith('istek-')) return 'Ajan düğmesinden isteğin';
    if (k.startsWith('yapilacak-')) return 'Yapılacak notun';
    if (k.startsWith('kapat-')) return 'Kapattığın bir iş';
    if (k.startsWith('oneri:')) return 'Onay bekleyenler · öneri tepsisi';
    if (k.startsWith('is:')) return 'Onay bekleyenler · tek seferlik iş';
    if (k.startsWith('karar:')) return 'Onay bekleyenler · ajansın kararları';
    return 'Onay bekleyenler · ajanların işleri';
  }
  const konu = (is.konu || '').trim();
  return konu ? `Ajansın iş listesi · ${konu}` : 'Ajansın iş listesi';
}

/**
 * İşe bağlı ajan, yalnız dosyalardaki alanlardan: işin `kaynak`ı bir isteği gösteriyorsa
 * isteğin `ajan`ı, ajanların işlerinden bir satırı gösteriyorsa o satırın `ajan`ı. Yoksa undefined.
 */
export function ilgiliAjan(is: Pick<AjansIsi, 'kaynak'>, istekler: KemalIstegi[], oneriler: Array<Pick<AjanOnerisi, 'id' | 'ajan'>>): string | undefined {
  const k = (is.kaynak || '').trim();
  if (!k) return undefined;
  const istek = istekler.find(i => i.id === k);
  if (istek?.ajan) return istek.ajan;
  const cipla = k.replace(/^(ajan|oneri):/, '');
  const oneri = oneriler.find(o => o.id === cipla);
  return oneri?.ajan && oneri.ajan !== 'Kems' ? oneri.ajan : undefined;
}

/** Tam sayfa için: en uzun bekleyen üstte (tarihi olmayan en altta) */
export function enEskiUstte(isler: AjansIsi[]): AjansIsi[] {
  const t = (i: AjansIsi) => Date.parse(i.tarih || '') || Number.MAX_SAFE_INTEGER;
  return [...isler].sort((a, b) => t(a) - t(b));
}

const GUN = 86_400_000;
/** Yerel takvim günü (saat dilimi kayması olmadan gün farkı için) */
const takvimGunu = (ms: number) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / GUN; };

/** Takvim gününe göre: "bugünden beri", "dünden beri", "12 gündür"; tarih okunamazsa boş */
export function bekleyisSuresi(tarih: string | undefined, simdi: number = Date.now()): string {
  const t = Date.parse(tarih || '');
  if (!t) return '';
  const gun = Math.max(0, Math.round(takvimGunu(simdi) - takvimGunu(t)));
  if (gun === 0) return 'bugünden beri';
  if (gun === 1) return 'dünden beri';
  return `${gun} gündür`;
}
