import type { TurAjani } from './geceTuru';
import { aracHakkiSatirlari } from './aracHaklari';

/**
 * Kısa sabah tepsisi (8 Aralık, Kemal soru turu: "Gece turu sabah tepsisi daha kısa olsun";
 * KKM'yi en çok telefondan kullanıyor). İlk bakışta yalnız senden bekleyenlerin sayısı, turun en
 * önemli 3 sonucu ve tek satır uyarı; gerisi "Ayrıntılar"da.
 *
 * Saf işler; ağ yok, kayda hiçbir şey yazılmaz (test `sabahTepsisi.test.ts`).
 */

/** İlk bakışta görünen sonuç sayısı */
export const ONEMLI_SONUC_SAYISI = 3;

/**
 * Önem sırası: 0) onaya düşmüş, Kemal henüz karar vermemiş · 1) onaya düşmüş, karar
 * verilmiş · 2) onaya düşmemiş ürün. Aynı sırada dosyadaki sıra korunur.
 */
const onemSirasi = (a: TurAjani, kararliMi: (oneri: string) => boolean): number => {
  const oneri = typeof a.oneri === 'string' ? a.oneri.trim() : '';
  if (!oneri) return 2;
  return kararliMi(oneri) ? 1 : 0;
};

/**
 * Turun ürettiklerinden en önemli `enCok` tanesi (`one`) ve geri kalanlar (`kalan`).
 * İş bulamayan ya da atlanan ajan sonuç sayılmaz; `kalan`a da girmez.
 * `kararlar`: öneri kimliğine göre Kemal'in kararı (yalnız varlığı okunur).
 */
export function onemliSonuclar(
  ajanlar: TurAjani[],
  kararlar: Record<string, unknown>,
  enCok: number = ONEMLI_SONUC_SAYISI,
): { one: TurAjani[]; kalan: TurAjani[] } {
  const kararliMi = (oneri: string) => Object.prototype.hasOwnProperty.call(kararlar, oneri) && kararlar[oneri] != null;
  const sirali = ajanlar
    .map((a, i) => ({ a, i }))
    .filter(x => x.a && x.a.durum === 'uretti')
    .sort((x, y) => onemSirasi(x.a, kararliMi) - onemSirasi(y.a, kararliMi) || x.i - y.i)
    .map(x => x.a);
  const n = Math.max(0, Math.floor(enCok));
  return { one: sirali.slice(0, n), kalan: sirali.slice(n) };
}

/** Araç hakları uyarısı tek satır: satırlar " · " ile; yoksa boş */
export function tekSatirUyari(aracHaklari: unknown): string {
  return aracHakkiSatirlari(aracHaklari).join(' · ');
}
