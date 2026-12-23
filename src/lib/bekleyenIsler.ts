import type { Item } from '../types';
import { boslukDoldurma } from './boslukDoldurma';
import { eskiAlanlar, silinecekler } from './temizlik';
import { mahalleAdDuzeltmeleri } from './vikiTemizligi';
import { gocIsleri } from './galeriGocu';
import { maddeSoruTuruIsVar } from './maddeSoruTuru';
import { derlenecekler, ekDuzeltmeler } from './mahalleDerlemesi';
import { adaMaddesiEksik, cevreYoluVar, mahalleTekrarlari, tasinacaklar } from './yerTurleri';

/** Onay bekleyenler'deki tek seferlik işlerin adları; ad sayıyı taşır (iş değişince satır yeniden görünür) */
export const IS_ADLARI = {
  'mahalle-adlari': (n: number) => `${n} mahalle adındaki parantezi kaldır`,
  'eski-alan': (n: number) => `${n} kayıttaki eski alanları sil`,
  temizlik: (n: number) => `${n} kullanılmayan kaydı sil`,
  bosluk: (n: number) => `${n} maddede boşlukları künyeden doldur`,
  'galeri-disari': (_n: number) => 'Galeri görsellerini kayıtların dışına taşı'
};
/** Onay bekleyenler listesindeki tek seferlik işler (`useBekleyenIsler` bunların düğmesini kurar); onay sayısı bunu sayar */
export function onaydakiIsler(items: Item[]): Array<{ id: keyof typeof IS_ADLARI; ad: string }> {
  const sayilar: Array<[keyof typeof IS_ADLARI, number]> = [
    ['mahalle-adlari', mahalleAdDuzeltmeleri(items).length], ['eski-alan', eskiAlanlar(items).length], ['temizlik', silinecekler(items).length],
    ['bosluk', boslukDoldurma(items).length], ['galeri-disari', gocIsleri(items).length]
  ];
  return sayilar.filter(([, n]) => n > 0).map(([id, n]) => ({ id, ad: IS_ADLARI[id](n) }));
}

/**
 * Neyin Eksik'te basılmayı bekleyen tek seferlik düğmeler (bildirimler).
 * Kartların göründüğü koşulların aynısı; kart yoksa liste boş. Harita
 * düzeni ayrı bir belgede durduğu için dışarıdan verilir.
 *
 * 29 Eylül: işi biten göç kartları (viki sıfırlama, tema, marka yapısı,
 * otel temizliği, ø, boş projeler) silindi; yerine Temizlik kartı geldi.
 * 2 Ekim gece: soru-cevap, W3, W4, W5, kanon kararları, viki düzeni ve
 * koordinat kartları da işini bitirdi, silindi.
 */
export function bekleyenDugmeler(items: Item[]): string[] {
  if (!items.length) return [];
  const is: string[] = [];
  if (mahalleAdDuzeltmeleri(items).length) is.push('mahalle adlarındaki parantez');
  if (silinecekler(items).length) is.push('temizlik');
  if (gocIsleri(items).length) is.push('galeri görselleri kayıtların dışına');
  if (boslukDoldurma(items).length) is.push('boşlukları künyeden doldur');
  return [...is, ...eksiklerDugmeleri(items)];
}

/** Düğmesi yalnız Eksikler'de olanlar (8 Ekim: yer kartları ve mahalle derlemesi); Onay bekleyenler'de satırı yok */
export function eksiklerDugmeleri(items: Item[]): string[] {
  if (!items.length) return [];
  const is: string[] = [];
  if (tasinacaklar(items).length || adaMaddesiEksik(items) || !cevreYoluVar(items)) is.push('yer kartları');
  if (mahalleTekrarlari(items).length) is.push('mahalle derlemesi');
  if (maddeSoruTuruIsVar(items)) is.push('soru turu maddeleri');
  if (derlenecekler(items).length || ekDuzeltmeler(items).length) is.push('mahalle derlemesi (Claude)');
  return is;
}
